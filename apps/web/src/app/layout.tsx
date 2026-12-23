import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, Jost } from 'next/font/google';
import Script from 'next/script';
import { buildMetadata, orgSchema, websiteSchema } from '@/lib/seo';
import { Providers } from '@/components/providers';
import { WebVitals } from '@/components/web-vitals';
import '@/styles/globals.css';

const bodoni = Bodoni_Moda({
  subsets: ['latin', 'latin-ext'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});
const jost = Jost({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  ...buildMetadata({
    title: 'PYAR The Ethnic Label | Kurta Sets, Dresses & Anarkalis for Women',
    keywords: ['kurta sets', 'women ethnic wear', 'mul chanderi kurta set', 'co-ord sets', 'anarkali', 'cotton frock', 'PYAR'],
  }),
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: '#FBF4E6',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bodoni.variable} ${jost.variable}`}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <Script
          id="org-ld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema()) }}
        />
        <Script
          id="site-ld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema()) }}
        />
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
                gtag('js',new Date());
                gtag('config','${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}',{anonymize_ip:true});`}
            </Script>
          </>
        ) : null}
      </head>
      <body className="min-h-screen bg-ivory-100 text-ink-900 antialiased">
        <WebVitals />
        <Providers>{children}</Providers>
        <noscript>
          <div style={{ padding: 16, background: '#F5EBD6', color: '#6B0F1A', textAlign: 'center' }}>
            Please enable JavaScript to use pyarethniclabel.in
          </div>
        </noscript>
      </body>
    </html>
  );
}
