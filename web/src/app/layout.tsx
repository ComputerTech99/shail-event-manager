import type { Metadata } from 'next';
import { JetBrains_Mono, Noto_Sans_Devanagari, Red_Hat_Display } from 'next/font/google';
import Script from 'next/script';
import { BRAND } from '@/config/brand';
import './globals.css';

const display = Red_Hat_Display({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-display' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-jetbrains' });
const deva = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '500'], variable: '--font-deva' });

export const metadata: Metadata = {
  title: { default: `${BRAND.productName}: ${BRAND.tagline}`, template: `%s · ${BRAND.productName}` },
  description: `${BRAND.agentName} phones every registrant, confirms who's coming, collects food and T-shirt sizes, and refills freed seats from the waitlist.`,
};

/** Sets the saved theme before paint so there's no flash. */
const themeScript = `try{var t=localStorage.getItem('shail-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${deva.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        {children}
      </body>
    </html>
  );
}
