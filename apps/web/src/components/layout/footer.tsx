import Link from 'next/link';
import { Logo } from './logo';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { INSTAGRAM_URL, NAV, WHATSAPP_COMMUNITY_URL, YOUTUBE_URL, whatsappLink } from '@/lib/brand';

const link = 'text-ink-800 hover:text-maroon-600 hover:underline';

export function Footer() {
  return (
    <footer className="mt-24 bg-ivory-200 text-base text-ink-800">
      <div className="container grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.4fr]">
        <div>
          <Logo variant="full" />
          <p className="mt-5 max-w-xs">Ethnic wear for women, with free shipping across India.</p>
        </div>
        <div>
          <h2 className="mb-4 font-display text-xl text-maroon-600">Shop</h2>
          <ul className="space-y-2">
            {NAV.map((n) => <li key={n.href}><Link href={n.href} className={link}>{n.label}</Link></li>)}
            <li><Link href="/blog" className={link}>Journal</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-xl text-maroon-600">Help</h2>
          <ul className="space-y-2">
            <li>
              <a href={whatsappLink('Hi PYAR, I have a question.')} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-2`}>
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> Chat on WhatsApp
              </a>
            </li>
            {WHATSAPP_COMMUNITY_URL && (
              <li>
                <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-2`}>
                  <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> Join our community
                </a>
              </li>
            )}
            <li><Link href="/account/orders" className={link}>Track your order</Link></li>
            <li><Link href="/feedback" className={link}>Share feedback</Link></li>
            <li><Link href="/giveaway" className={link}>#WearPyar giveaway</Link></li>
            <li><Link href="/account" className={link}>Your account</Link></li>
            <li><a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className={link}>PYAR on YouTube</a></li>
            <li><a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={link}>PYAR on Instagram</a></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-xl text-maroon-600">Policies</h2>
          <ul className="space-y-2">
            <li><Link href="/contact" className={link}>Contact us</Link></li>
            <li><Link href="/shipping-policy" className={link}>Shipping &amp; delivery</Link></li>
            <li><Link href="/refund-policy" className={link}>Refund &amp; cancellation</Link></li>
            <li><Link href="/terms" className={link}>Terms &amp; conditions</Link></li>
            <li><Link href="/privacy" className={link}>Privacy policy</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-display text-xl text-maroon-600">New pieces, first</h2>
          <p>Get an email when a new collection goes live.</p>
          <form action="/api/newsletter" method="post" className="mt-4 flex">
            <input type="email" name="email" required aria-label="Email address" placeholder="Email address" className="min-w-0 flex-1 border border-ivory-400 bg-white px-4 py-3" />
            <button className="bg-maroon-600 px-5 text-ivory-100 hover:bg-maroon-700">Sign up</button>
          </form>
        </div>
      </div>
      <p className="container border-t border-ivory-400 py-5 text-sm">© {new Date().getFullYear()} PYAR The Ethnic Label</p>
    </footer>
  );
}
