import type { ReactNode } from 'react';
import './globals.css';

/**
 * Root layout, factory app-shell bundle (localized).
 *
 * Renders the REAL <html>/<body> shell. This is REQUIRED so Next.js standalone
 * output can statically prerender /404 and /500, those routes live OUTSIDE the
 * [locale] segment, so if this root layout were a pass-through they'd have NO html
 * shell and the standalone build FAILS trying to prerender /404 through the Pages
 * router (a Next 15.5 regression that loops the build agent).
 *
 * The per-locale lang + dir (Arabic → rtl) are set on THIS <html> by the locale
 * layout's synchronous inline script + HtmlLangSync, NOT by a second <html> in
 * [locale]/layout.tsx. A dynamic <html> inside [locale] is exactly what breaks the
 * static /404 generation, so the locale layout must NOT own <html>.
 */
export const metadata = { title: 'AI Gency' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body>{children}</body>
    </html>
  );
}
