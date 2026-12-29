import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  RETURN_WINDOW_DAYS,
  REFUND_PROCESSING_DAYS,
} from '@/lib/legal';

export const metadata: Metadata = buildMetadata({
  title: 'Refund & Cancellation Policy',
  description: 'Our policy on returns, exchanges, order cancellations and refunds.',
  path: '/refund-policy',
});

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund & Cancellation Policy"
      intro="We want you to love what you wear. If something isn’t right, here’s how returns, cancellations and refunds work."
    >
      <LegalSection heading="Cancellations">
        <p>
          You may cancel an order before it has been dispatched by contacting us at{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>{' '}
          or {SUPPORT_PHONE_DISPLAY}. Once an order has been dispatched, it cannot be cancelled, but you may
          return it under the terms below. Any amount paid for a cancelled order is refunded in full.
        </p>
      </LegalSection>

      <LegalSection heading="Returns and exchanges">
        <p>
          We accept returns and exchanges within <strong>{RETURN_WINDOW_DAYS} days</strong> of delivery,
          provided the item is:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>unused, unwashed and undamaged;</li>
          <li>in its original condition with all tags attached;</li>
          <li>accompanied by the order details or invoice.</li>
        </ul>
        <p>
          For hygiene reasons, certain items may be non-returnable where indicated on the product page.
          Items bought on final-sale or clearance are not eligible for return unless they arrive damaged or
          defective. To start a return, email {SUPPORT_EMAIL} with your order number and the reason.
        </p>
      </LegalSection>

      <LegalSection heading="Damaged or wrong items">
        <p>
          If you receive a damaged, defective or incorrect item, contact us within 48 hours of delivery with
          photographs. We will arrange a replacement or a full refund, including any return shipping cost, at
          no charge to you.
        </p>
      </LegalSection>

      <LegalSection heading="Refunds">
        <p>
          Once we receive and inspect your returned item, we will notify you of approval. Approved refunds are
          processed to your original payment method within <strong>{REFUND_PROCESSING_DAYS}</strong>. The time
          for the amount to reflect in your account depends on your bank or card issuer. Shipping charges, if
          any, are non-refundable except where the return is due to our error.
        </p>
      </LegalSection>

      <LegalSection heading="Need help?">
        <p>
          For any questions about returns or refunds, reach us at{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>{' '}
          or {SUPPORT_PHONE_DISPLAY}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
