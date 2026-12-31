import { Suspense } from 'react';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { PromoBanner, PromoBarFallback } from '@/components/layout/promo-banner';
import { PageTransition } from '@/components/layout/page-transition';
import { WhatsAppFab } from '@/components/layout/whatsapp-fab';
import { BackToTop } from '@/components/layout/back-to-top';
import { SHOW_SAMPLES } from '@/lib/catalog';
import { getCart } from '@/lib/cart';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {SHOW_SAMPLES && (
        <p className="bg-ink-900 px-4 py-2 text-center text-sm text-ivory-100">
          Design preview: reviews and sales counts are sample data. They never appear on the live site.
        </p>
      )}
      {/* PromoBanner and the header's cart count both hit the DB; stream them so
          the shell and the page's loading state appear instantly on a cold start. */}
      <Suspense fallback={<PromoBarFallback />}>
        <PromoBanner />
      </Suspense>
      <Suspense fallback={<Header cartCount={0} />}>
        <CartHeader />
      </Suspense>
      <main>
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
      <BackToTop />
      <WhatsAppFab />
    </>
  );
}

async function CartHeader() {
  const session = await getServerSession(authOptions);
  const cart = await getCart(session?.user?.id);
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);
  return <Header cartCount={count} />;
}
