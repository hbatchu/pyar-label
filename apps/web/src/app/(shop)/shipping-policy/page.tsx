import type { Metadata } from 'next';
import Link from 'next/link';
import { buildMetadata } from '@/lib/seo';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import { SUPPORT_EMAIL, DISPATCH_DAYS, DELIVERY_DAYS } from '@/lib/legal';

export const metadata: Metadata = buildMetadata({
  title: 'Shipping & Delivery Policy',
  description: 'How and when we ship your PYAR order across India.',
  path: '/shipping-policy',
});

export default function ShippingPolicyPage() {
  return (
    <LegalPage
      title="Shipping & Delivery Policy"
      intro="We ship across India with free standard shipping on every order. Here’s what to expect."
    >
      <LegalSection heading="Shipping charges">
        <p>Standard shipping is free on all orders within India. We currently do not ship internationally.</p>
      </LegalSection>

      <LegalSection heading="Dispatch and delivery timelines">
        <ul className="list-disc space-y-1 pl-6">
          <li>Orders are processed and dispatched within <strong>{DISPATCH_DAYS}</strong> of confirmation.</li>
          <li>
            Delivery typically takes <strong>{DELIVERY_DAYS}</strong> from dispatch, depending on your location
            and courier conditions.
          </li>
        </ul>
        <p>
          Timelines are estimates and may be affected by public holidays, weather, or courier delays beyond our
          control. Orders placed on weekends or holidays are processed on the next business day.
        </p>
      </LegalSection>

      <LegalSection heading="Order tracking">
        <p>
          Once your order is dispatched, we share the tracking details and courier partner by email, and they
          are also shown on your order page. You can view your orders anytime under{' '}
          <Link className="text-maroon-600 hover:underline" href="/account/orders">
            your account
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Delivery issues">
        <p>
          Please ensure your shipping address and phone number are accurate at checkout. If a shipment is
          returned to us due to an incorrect address or repeated failed delivery attempts, we will contact you
          to arrange re-delivery. If a package appears lost or significantly delayed, email us at{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>{' '}
          and we’ll help resolve it.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
