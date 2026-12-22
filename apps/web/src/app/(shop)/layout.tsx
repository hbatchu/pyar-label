import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { PromoBanner } from '@/components/layout/promo-banner';
import { PageTransition } from '@/components/layout/page-transition';
import { WhatsAppFab } from '@/components/layout/whatsapp-fab';
import { SHOW_SAMPLES } from '@/lib/catalog';
import { getCart } from '@/lib/cart';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  const cart = await getCart(session?.user?.id);
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);

  return (
    <>
      {SHOW_SAMPLES && (
        <p className="bg-ink-900 px-4 py-2 text-center text-sm text-ivory-100">
          Design preview: reviews and sales counts are sample data. They never appear on the live site.
        </p>
      )}
      <PromoBanner />
      <Header cartCount={count} />
      <main>
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
      <WhatsAppFab />
    </>
  );
}
