import type { Metadata } from 'next';
import { buildMetadata, SITE_NAME } from '@/lib/seo';
import { LegalPage, LegalSection } from '@/components/legal/legal-page';
import { MERCHANT_DESCRIPTION, MERCHANT_ADDRESS_LINE, SUPPORT_EMAIL } from '@/lib/legal';

export const metadata: Metadata = buildMetadata({
  title: 'Privacy Policy',
  description: 'How PYAR The Ethnic Label collects, uses and protects your personal information.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`${MERCHANT_DESCRIPTION} ("we", "us"), located at ${MERCHANT_ADDRESS_LINE}, operates ${SITE_NAME}. This policy explains what personal information we collect, why we collect it, and how we keep it safe.`}
    >
      <LegalSection heading="Information we collect">
        <p>We collect the information you provide and that is needed to fulfil your order, including:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Name, email address and phone number;</li>
          <li>Shipping and billing address;</li>
          <li>Order and transaction history;</li>
          <li>Communications you send us (e.g. support messages).</li>
        </ul>
        <p>
          Payment details (card or banking information) are collected and processed directly by our payment
          gateway partner. We never see or store your full card details.
        </p>
      </LegalSection>

      <LegalSection heading="How we use your information">
        <ul className="list-disc space-y-1 pl-6">
          <li>To process, fulfil and deliver your orders;</li>
          <li>To send order confirmations, shipping updates and support responses;</li>
          <li>To handle returns, cancellations and refunds;</li>
          <li>To send marketing updates where you have opted in (you can unsubscribe anytime);</li>
          <li>To detect and prevent fraud, and to comply with legal obligations.</li>
        </ul>
      </LegalSection>

      <LegalSection heading="Sharing your information">
        <p>
          We share your information only with the service providers that help us run the store — for example,
          our payment gateway, shipping/courier partners and email service — and only to the extent needed to
          provide those services. We do not sell your personal information. We may disclose information where
          required by law.
        </p>
      </LegalSection>

      <LegalSection heading="Cookies">
        <p>
          We use cookies and similar technologies to keep your cart and session working, remember preferences,
          and understand how the site is used. You can control cookies through your browser settings; disabling
          them may affect site functionality.
        </p>
      </LegalSection>

      <LegalSection heading="Data retention and security">
        <p>
          We retain personal information for as long as needed to fulfil orders and meet legal, accounting and
          tax requirements. We use reasonable technical and organisational measures to protect your data, but no
          method of transmission over the internet is completely secure.
        </p>
      </LegalSection>

      <LegalSection heading="Your rights">
        <p>
          You may request access to, correction of, or deletion of your personal information, and you may opt
          out of marketing communications at any time. To exercise these rights, email us at{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Contact">
        <p>
          For any privacy-related questions, write to us at{' '}
          <a className="text-maroon-600 hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>{' '}
          or at our address above.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
