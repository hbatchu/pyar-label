import { Truck, CreditCard, MessageCircle } from 'lucide-react';
import { WHATSAPP_DISPLAY } from '@/lib/brand';

const ITEMS = [
  { icon: Truck, title: 'Free shipping', body: 'Across India, on every order' },
  { icon: CreditCard, title: 'Pay your way', body: 'UPI, cards, wallets or cash on delivery' },
  { icon: MessageCircle, title: 'Talk to us', body: `WhatsApp ${WHATSAPP_DISPLAY}` },
];

export function TrustBar() {
  return (
    <section aria-label="Shopping with PYAR" className="bg-maroon-600 text-ivory-100">
      <ul className="container grid gap-5 py-7 md:grid-cols-3">
        {ITEMS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex items-center gap-4 md:justify-center">
            <Icon className="h-8 w-8 flex-shrink-0 text-gold-200" strokeWidth={1.5} />
            <div><p className="text-lg">{title}</p><p className="text-ivory-300">{body}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
