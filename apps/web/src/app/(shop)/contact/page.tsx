import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import {
  MERCHANT_DESCRIPTION,
  MERCHANT_ADDRESS,
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_TEL,
} from '@/lib/legal';

export const metadata: Metadata = buildMetadata({
  title: 'Contact Us',
  description: 'Get in touch with PYAR The Ethnic Label for help with your order, returns or any questions.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <LegalPage
      title="Contact Us"
      intro="We’re here to help with orders, sizing, returns and anything else. Reach us on any of the channels below and we’ll respond as quickly as we can."
    >
      <LegalSection heading="Customer support">
        <p>
          Email:{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </p>
        <p>
          Phone / WhatsApp:{' '}
          <a className="text-maroon-600 hover:underline" href={`tel:${SUPPORT_PHONE_TEL}`}>
            {SUPPORT_PHONE_DISPLAY}
          </a>
        </p>
        <p>Support hours: Monday to Saturday, 10:00 AM – 6:00 PM IST.</p>
      </LegalSection>

      <LegalSection heading="Business address">
        <address className="not-italic leading-relaxed">
          {MERCHANT_DESCRIPTION}
          <br />
          {MERCHANT_ADDRESS.line1}
          <br />
          {MERCHANT_ADDRESS.line2}
          <br />
          {MERCHANT_ADDRESS.city} {MERCHANT_ADDRESS.pincode}, {MERCHANT_ADDRESS.state}
          <br />
          {MERCHANT_ADDRESS.country}
        </address>
      </LegalSection>
    </LegalPage>
  );
}
