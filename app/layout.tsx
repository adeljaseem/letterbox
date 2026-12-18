import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './scene.css';
import './vintage.css';
import './study.css';
import './room.css';

const fell = localFont({
  src: [
    { path: './fonts/IMFellEnglish.woff2', style: 'normal', weight: '400' },
    { path: './fonts/IMFellEnglish-Italic.woff2', style: 'italic', weight: '400' },
  ],
  variable: '--font-fell',
  display: 'swap',
});
const pinyon = localFont({ src: './fonts/PinyonScript.woff2', weight: '400', variable: '--font-pinyon', display: 'swap' });
const cormorant = localFont({
  src: [
    { path: './fonts/CormorantGaramond.woff2', style: 'normal' },
    { path: './fonts/CormorantGaramond-Italic.woff2', style: 'italic' },
  ],
  weight: '300 700',
  variable: '--font-cormorant',
  display: 'swap',
});
const elite = localFont({ src: './fonts/SpecialElite.woff2', weight: '400', variable: '--font-elite', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'You’ve got mail! · The Beautiful Chaos Letterbox', template: '%s · Beautiful Chaos Letterbox' },
  description: 'Someone has mail. A tiny letterbox on a sunny wall, waiting for a pen pal.',
  icons: { icon: '/favicon.svg' },
  openGraph: { title: 'Well, well, well… someone has mail!', description: 'A tiny letterbox on a sunny wall, waiting for a pen pal.', type: 'website' },
};
export const viewport: Viewport = { themeColor: '#2e2326' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fell.variable} ${pinyon.variable} ${cormorant.variable} ${elite.variable}`}>
      <body className="min-h-dvh overflow-x-clip">
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
