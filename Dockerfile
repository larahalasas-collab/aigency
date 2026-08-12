# ── builder stage ─────────────────────────────────────────────
FROM factory-nextjs-base:next15-react19-v2 AS builder
WORKDIR /app

# Disable Next.js telemetry — see deploy-manager.ts comment.
ENV NEXT_TELEMETRY_DISABLED=1

# OpenSSL already installed in the factory base image — skipping apt-get.

COPY package*.json ./
# Per-project deps. Base image already contains the factory-standard
# stack in /app/node_modules; `--prefer-offline` makes npm reuse those
# cached packages and only fetch PROJECT-SPECIFIC extras (typically a
# handful of packages totalling <10 MB instead of the full 150-250 MB).
# --ignore-scripts: skips any postinstall hooks (prisma generate, etc.)
# until prisma/ is copied below; we run prisma generate explicitly afterwards.
# --no-audit --no-fund: skips two network calls to the npm registry that
# don't help a build container (saves 5-30s on slow links).
# Cache mount on /root/.npm: BuildKit-only — persists the tarball cache
# across docker builds so re-deploys skip the download phase entirely.
# Recovery: if npm ci fails (lockfile drift — agent modified package.json
# without regenerating package-lock.json), drop the stale lockfile and
# run npm install on a clean slate.
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    set -e; \
    if [ -f package-lock.json ] && npm ci --prefer-offline --include=optional --ignore-scripts --no-audit --no-fund 2>&1; then \
      echo "✓ deps installed from package-lock.json (npm ci)"; \
    else \
      [ -f package-lock.json ] && echo "▶ npm ci failed (lockfile drift) — regenerating via npm install..." || echo "▶ no package-lock.json (normal for a generated project) — installing with npm install..."; \
      rm -f package-lock.json npm-shrinkwrap.json; \
      if ! npm install --prefer-offline --include=optional --ignore-scripts --no-audit --no-fund 2>&1; then \
        echo ""; \
        echo "▶ npm install also failed (likely peer-dep conflict — e.g. an older React-component library that hasn't published a React 19-compatible major). Retrying with --legacy-peer-deps as last resort..."; \
        echo "▶ If this works, look at the warnings above to identify the conflicting package and have the build agent pin a newer version next iteration."; \
        echo ""; \
        npm install --prefer-offline --include=optional --ignore-scripts --no-audit --no-fund --legacy-peer-deps \
          || { echo ""; echo "▶ Offline install STILL failed. This is often a STALE npm METADATA CACHE, not a real bad version: a package version published AFTER this cache mount warmed reads as ETARGET ('No matching version found') even though it now exists. Forcing a fresh registry fetch with --prefer-online..."; echo ""; npm install --prefer-online --include=optional --ignore-scripts --no-audit --no-fund --legacy-peer-deps; }; \
      fi; \
    fi; \
    test -d node_modules/next || (echo "FATAL: node_modules/next missing after install" && exit 1)

# Copy Prisma schema + generate client (same pattern as single-stage).
COPY prisma ./prisma/
RUN test -f prisma/schema.prisma && npx prisma generate || echo "(no prisma schema — skipping)"

COPY . .
RUN rm -rf .next node_modules/.cache 2>/dev/null || true

# Ensure public/ exists so the runner-stage COPY always succeeds.
# Projects without public assets shouldn't fail the build at COPY time.
RUN mkdir -p public

# Build Next.js. Produces .next/standalone + .next/static + the rest.
# Same failure-loud assertions as single-stage so we don't ship a
# broken build silently.
RUN set -e; \
    npm run build 2>&1 | tee /tmp/build.log; \
    test -f .next/BUILD_ID || (echo "FACTORY ERROR: next build did not produce .next/BUILD_ID — container would crash on start." && exit 1); \
    test -f .next/server/app-paths-manifest.json || (echo "FACTORY ERROR: next build produced an INCOMPLETE .next/ — server/app-paths-manifest.json missing. Build was interrupted (likely OOM or SIGTERM)." && exit 1); \
    test -d .next/standalone || (echo "FACTORY ERROR: next build did not produce .next/standalone — but the workspace's next.config.* declared output: 'standalone'. The build must have run in a Next.js version that doesn't support it (need >=12) or hasNextStandaloneOutput() detection was wrong. Aborting." && exit 1); \
    test -f .next/prerender-manifest.json || node -e "const c=require('crypto');const r=()=>c.randomBytes(16).toString('hex');require('fs').writeFileSync('.next/prerender-manifest.json',JSON.stringify({version:4,routes:{},dynamicRoutes:{},notFoundRoutes:[],preview:{previewModeId:r(),previewModeSigningKey:r(),previewModeEncryptionKey:r()}}))"

# Compile prisma/seed.ts → prisma/seed.cjs in the BUILDER stage so the
# runner doesn't need tsx/esbuild at runtime.
#
# History (operator-reported on tikflow 2026-05-18): the runner used
# to call `npx tsx prisma/seed.ts` on first boot, but tsx is a
# devDependency that wasn't shipped in the standalone runner slice.
# Result: "Unknown file extension '.ts'" error, container started
# with an empty DB, every API call returned 500 (P2021 table not
# found — db push had failed earlier for an unrelated WASM symlink
# issue).
#
# Shipping tsx in the runner was rejected because tsx isn't always
# a project dep (only present when the build agent generates a .ts
# seed file), making the COPY conditional. Pre-compiling here is
# strictly better: builder ALWAYS has whatever the project depends
# on, runner stays small + tsx-free.
RUN set -e; \
    if [ -f prisma/seed.ts ]; then \
      echo "[builder] compiling prisma/seed.ts → prisma/seed.cjs"; \
      if [ -x ./node_modules/.bin/tsx ]; then \
        ./node_modules/.bin/tsx --tsconfig-paths=false prisma/seed.ts --help >/dev/null 2>&1 || true; \
        ./node_modules/.bin/esbuild prisma/seed.ts --bundle --platform=node --target=node20 --packages=external --outfile=prisma/seed.cjs 2>&1 | tail -5; \
      elif [ -x ./node_modules/.bin/esbuild ]; then \
        ./node_modules/.bin/esbuild prisma/seed.ts --bundle --platform=node --target=node20 --packages=external --outfile=prisma/seed.cjs 2>&1 | tail -5; \
      else \
        echo "[builder] WARN: no tsx/esbuild in project — seed.ts will be silently skipped at runtime"; \
      fi; \
      test -f prisma/seed.cjs && echo "[builder] seed.cjs produced ($(wc -c < prisma/seed.cjs) bytes)" || echo "[builder] WARN: seed.cjs not produced — runtime will skip seed step"; \
    fi

# ── runner stage ──────────────────────────────────────────────
# Use node:20-slim (not the factory base) so we don't inherit the
# base's ~2 GB of pre-installed node_modules. The standalone server
# carries its own minimal node_modules slice; we add ONLY Prisma CLI
# bits needed by the entrypoint's db-push step.
FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV NEXT_TELEMETRY_DISABLED=1
# 2026-05-11 — RAM cap (Phase B) applies to standalone runner too.
ENV NODE_OPTIONS="--max-old-space-size=512"

# Prisma needs OpenSSL at runtime (libssl). Minimal install.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*


# Standalone server expects: server.js at WORKDIR + .next/static
# + public/. The standalone build embeds a minimal node_modules
# slice in /app/.next/standalone/node_modules — we DON'T need to
# ship the workspace's full node_modules tree.
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
# Public dir: the builder stage runs `mkdir -p public` before the
# RUN that creates this image's source, so the COPY always succeeds
# even when the project has no public/ assets.
COPY --from=builder /app/public ./public/

# Prisma runtime — ship the COMPLETE node_modules from the builder.
#
# History (2026-05-18, three rounds of breakage on the halasai.com
# server, ALL from the same root cause: shipping a hand-curated
# subset of node_modules to save image size):
#
#   Round 1: prisma/seed.ts failed because tsx wasn't shipped.
#            Added tsx + esbuild + @esbuild + get-tsconfig +
#            resolve-pkg-maps. Build failed: get-tsconfig and
#            resolve-pkg-maps don't exist in modern tsx (4.22+
#            bundles them inline).
#
#   Round 2: switched approach — pre-compile seed.ts to seed.cjs in
#            the builder. Runner no longer needs tsx. Build succeeded
#            but the entrypoint's `prisma db push` failed with
#            "Cannot find module 'effect'" — @prisma/config v6+ has
#            a transitive dependency on `effect` that wasn't in
#            our hand-curated COPY list.
#
#   Round 3 (this): stop the whack-a-mole. Copy the entire builder
#            node_modules. Image goes from ~80 MB to ~500-700 MB —
#            an acceptable trade for not breaking every time Prisma
#            (or any other dep) adds a transitive package.
#
# What we lose: ~500 MB per container image. With ~10-20 deployed
# projects on a 225 GB box, that's still well under 10% of disk.
# What we gain: every Prisma transitive (effect, @effect/*, etc.)
# is automatically present, every node CLI tool in .bin works
# without per-tool symlink fixups, and future dep changes don't
# break the runner.
#
# The .bin/prisma symlink (for the WASM lookup) is still required
# — Docker's COPY --from dereferences symlinks, so we recreate it
# explicitly after the bulk copy.
COPY --from=builder /app/node_modules ./node_modules/
COPY --from=builder /app/prisma ./prisma/

# Recreate the .bin/prisma symlink (Docker dereferences it during
# COPY, leaving a flat 2.8 MB file at .bin/prisma — then the Prisma
# 6.x CLI's bundled WASM lookup `./prisma_schema_build_bg.wasm`
# resolves to .bin/ where the WASM doesn't exist, and `prisma db
# push` aborts with ENOENT. Symlink lets the CLI's relative WASM
# resolve to /app/node_modules/prisma/build/ where the WASM lives.)
RUN rm -f ./node_modules/.bin/prisma && \
    ln -sf ../prisma/build/index.js ./node_modules/.bin/prisma

RUN mkdir -p /data
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 3000

# Standalone server is run via `node server.js`, not `npm start`.
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["node", "server.js"]