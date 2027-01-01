import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { PromoBanner, PromoBarFallback } from '@/components/layout/promo-banner';
import { PageTransition } from '@/components/layout/page-transition';
import { WhatsAppFab } from '@/components/layout/whatsapp-fab';
import { BackToTop } from '@/components/layout/back-to-top';
import { SHOW_SAMPLES } from '@/lib/catalog';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {SHOW_SAMPLES && (
        <p className="bg-ink-900 px-4 py-2 text-center text-sm text-ivory-100">
          Design preview: reviews and sales counts are sample data. They never appear on the live site.
        </p>
      )}
      {/* PromoBanner hits the DB; stream it so the shell appears instantly on a
          cold start. This layout must not read cookies or the session: that would
          make every shop page render per request and wake the database for each
          visitor. The header fetches the bag count in the browser instead. */}
      <Suspense fallback={<PromoBarFallback />}>
        <PromoBanner />
      </Suspense>
      <Header />
      <main>
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
      <BackToTop />
      <WhatsAppFab />
    </>
  );
}
