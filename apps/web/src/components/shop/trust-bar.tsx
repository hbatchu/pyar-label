import { Truck, CreditCard, MessageCircle } from 'lucide-react';
import { WHATSAPP_DISPLAY } from '@/lib/brand';
import { Stagger, StaggerItem } from '@/components/motion/reveal';

const ITEMS = [
  { icon: Truck, title: 'Free shipping', body: 'Across India, on every order' },
  { icon: CreditCard, title: 'Pay your way', body: 'UPI, cards, netbanking or wallets' },
  { icon: MessageCircle, title: 'Talk to us', body: `WhatsApp ${WHATSAPP_DISPLAY}` },
];

export function TrustBar() {
  return (
    <section aria-label="Shopping with PYAR" className="bg-maroon-600 text-ivory-100">
      <Stagger className="container grid gap-5 py-8 md:grid-cols-3">
        {ITEMS.map(({ icon: Icon, title, body }) => (
          <StaggerItem key={title} className="flex items-center gap-4 md:justify-center">
            <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border border-gold-300/40 bg-maroon-700/40">
              <Icon className="h-7 w-7 text-gold-200" strokeWidth={1.5} />
            </span>
            <div><p className="text-lg font-medium">{title}</p><p className="text-ivory-300">{body}</p></div>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
