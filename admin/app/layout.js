import { Inter, IBM_Plex_Mono } from 'next/font/google';
import "./globals.css";
import Providers from '../src/lib/providers';
import { THEME_BOOT_SCRIPT } from '../src/lib/theme';

/*
 * The console rendered in `Arial, Helvetica, sans-serif` — a `body` rule in
 * globals.css that overrode everything. That one line was most of why the app
 * looked like an unstyled template regardless of what else was done to it.
 *
 * `variable` (rather than `className`) so the font feeds `--font-sans` in the
 * @theme block, which is what makes every Tailwind text utility inherit it.
 *
 * Note for offline builds: next/font/google self-hosts at build time by
 * fetching the font files, so a build machine with no network fails here. If
 * that becomes a constraint, swap to next/font/local with the woff2 committed
 * under public/ — the rest of this file is unchanged either way.
 */
const sans = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-app',
});

/*
 * A monospace for identifiers and timestamps. In a triage table the eye is
 * matching shapes down a column, not reading words, and proportional glyphs
 * make that measurably harder.
 */
const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-app-mono',
});

export const metadata = {
  title: "Civic Seva Admin",
  description: "Civic Seva admin console",
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: the boot script sets data-theme before React hydrates.
    <html lang="en" className={`h-full ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the stored theme (light unless the reader chose dark) before the first paint, so dark mode never flashes white. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="h-full bg-canvas text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
