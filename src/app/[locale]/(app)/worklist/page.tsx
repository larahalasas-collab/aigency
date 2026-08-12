/**
 * Manual publish worklist, the never-stall safety net. When the mirror can't
 * publish (failed after maxAttempts, or no online agent by scheduledAt+15min) the
 * job flips to method="manual" and surfaces here: one card per due job with the
 * ready media, caption, hashtags and a no-AI-mark checklist for a human to post.
 */
import { prisma } from '@/lib/db';
import { orgScope } from '@/lib/tenancy';
import { loadAppContext } from '../_lib/context';
import { WorklistView, type WorklistRow } from './_components/WorklistView';

export const dynamic = 'force-dynamic';

const WORKLIST_ROLES = new Set(['owner', 'admin', 'manager', 'content']);

function parseMedia(json: string | null): string[] {
  if (!json) return [];
  try {
    const p = JSON.parse(json);
    if (Array.isArray(p)) {
      return p
        .map((x) => (typeof x === 'string' ? x : x && typeof x === 'object' ? x.url ?? x.path ?? '' : ''))
        .filter((s): s is string => Boolean(s));
    }
  } catch {
    /* ignore malformed json */
  }
  return [];
}

function parseHashtags(json: string | null): string[] {
  if (!json) return [];
  try {
    const p = JSON.parse(json);
    if (Array.isArray(p)) return p.filter((s): s is string => typeof s === 'string');
  } catch {
    /* ignore */
  }
  return [];
}

export default async function WorklistPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);
  const canManage = WORKLIST_ROLES.has(ctx.session.role);

  const jobs = await prisma.publishJob.findMany({
    where: orgScope(ctx.session, {
      method: 'manual',
      status: { in: ['queued', 'failed', 'claimed', 'running'] },
    }),
    orderBy: { scheduledAt: 'asc' },
    take: 100,
    include: {
      publication: {
        select: {
          caption: true,
          hashtagsJson: true,
          content: { select: { title: true, readyMediaJson: true } },
        },
      },
    },
  });

  const rows: WorklistRow[] = jobs.map((j) => ({
    id: j.id,
    platform: j.platform,
    status: j.status,
    scheduledAt: j.scheduledAt.toISOString(),
    lastError: j.lastError,
    title: j.publication?.content?.title ?? '',
    caption: j.publication?.caption ?? '',
    hashtags: parseHashtags(j.publication?.hashtagsJson ?? null),
    media: parseMedia(j.publication?.content?.readyMediaJson ?? null),
  }));

  return <WorklistView rows={rows} locale={locale} canManage={canManage} />;
}
