import type { Metadata } from 'next';
import Link from 'next/link';
import { buildMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import {
  MERCHANT_DESCRIPTION,
  MERCHANT_LEGAL_NAME,
  MERCHANT_ADDRESS_LINE,
  SUPPORT_EMAIL,
} from '@/lib/legal';

export const metadata: Metadata = buildMetadata({
  title: 'Terms & Conditions',
  description: 'The terms and conditions governing your use of PYAR The Ethnic Label and purchases made on it.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      intro={`This website, ${SITE_NAME} (${SITE_URL}), is operated by ${MERCHANT_DESCRIPTION}, located at ${MERCHANT_ADDRESS_LINE}. By accessing or placing an order on this website, you agree to the terms set out below. In these terms, “we”, “us” and “our” refer to the business operating this store, and “you” refers to the visitor or customer.`}
    >
      <LegalSection heading="1. Products and pricing">
        <p>
          All products are subject to availability. We make every effort to display colours, fabrics and
          details as accurately as possible; however, actual appearance may vary slightly due to screen
          settings and the handcrafted nature of ethnic wear. Prices are listed in Indian Rupees (INR) and are
          inclusive of applicable taxes (GST) unless stated otherwise. We reserve the right to correct pricing
          errors and to change prices at any time without prior notice.
        </p>
      </LegalSection>

      <LegalSection heading="2. Orders and acceptance">
        <p>
          Placing an order constitutes an offer to purchase. An order is confirmed only after successful
          payment and our acceptance, which is communicated by an order confirmation email. We reserve the
          right to refuse or cancel any order — for example, in cases of suspected fraud, pricing errors, or
          stock unavailability — and will refund any amount already paid for such orders.
        </p>
      </LegalSection>

      <LegalSection heading="3. Payments">
        <p>
          Payments are processed securely through our payment gateway partner. We do not store your card or
          banking details on our servers. By making a payment, you confirm that the payment instrument used is
          lawfully yours.
        </p>
      </LegalSection>

      <LegalSection heading="4. Shipping, returns and refunds">
        <p>
          Delivery, returns, cancellations and refunds are governed by our{' '}
          <Link className="text-maroon-600 hover:underline" href="/shipping-policy">
            Shipping &amp; Delivery Policy
          </Link>{' '}
          and{' '}
          <Link className="text-maroon-600 hover:underline" href="/refund-policy">
            Refund &amp; Cancellation Policy
          </Link>
          , which form part of these terms.
        </p>
      </LegalSection>

      <LegalSection heading="5. Intellectual property">
        <p>
          All content on this website — including product images, designs, text, logos and the “{SITE_NAME}”
          name — is the property of {MERCHANT_LEGAL_NAME} and is protected by applicable laws. You may not copy,
          reproduce or use any content without our prior written permission.
        </p>
      </LegalSection>

      <LegalSection heading="6. Limitation of liability">
        <p>
          To the fullest extent permitted by law, we are not liable for any indirect or consequential loss
          arising from the use of this website or our products. Our total liability for any order is limited to
          the amount paid for that order.
        </p>
      </LegalSection>

      <LegalSection heading="7. Governing law">
        <p>
          These terms are governed by the laws of India. Any disputes are subject to the exclusive jurisdiction
          of the courts at Vijayawada, Andhra Pradesh.
        </p>
      </LegalSection>

      <LegalSection heading="8. Contact">
        <p>
          For any questions about these terms, contact us at{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
