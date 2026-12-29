/**
 * Legal / merchant identity — the single source of truth for the business
 * details shown on policy pages (Terms, Privacy, Refund, Shipping, Contact).
 *
 * These details are published so customers and payment partners (e.g. Cashfree)
 * can verify who operates the store, as required for payment-gateway onboarding.
 * Keep them in step with the KYC submitted to the payment provider.
 */

/** Proprietor / legal name as registered for KYC. */
export const MERCHANT_LEGAL_NAME = 'Anusha Ganthagoru';

/** Trading name shown to customers. */
export const MERCHANT_TRADE_NAME = 'PYAR The Ethnic Label';

/** Sole proprietorship: the proprietor trading as the brand. */
export const MERCHANT_DESCRIPTION = `${MERCHANT_LEGAL_NAME}, sole proprietor, trading as ${MERCHANT_TRADE_NAME}`;

export const MERCHANT_ADDRESS = {
  line1: 'SRW04, Railway Colony',
  line2: 'Satyanarayana Puram',
  city: 'Vijayawada',
  state: 'Andhra Pradesh',
  pincode: '520011',
  country: 'India',
} as const;

/** One-line, comma-separated address for inline use. */
export const MERCHANT_ADDRESS_LINE = [
  MERCHANT_ADDRESS.line1,
  MERCHANT_ADDRESS.line2,
  `${MERCHANT_ADDRESS.city} ${MERCHANT_ADDRESS.pincode}`,
  MERCHANT_ADDRESS.state,
  MERCHANT_ADDRESS.country,
].join(', ');

export const SUPPORT_EMAIL = 'support@pyar.co.in';
export const SUPPORT_PHONE_DISPLAY = '+91 86392 27298';
export const SUPPORT_PHONE_TEL = '+918639227298';

/** Policy windows, in days. */
export const RETURN_WINDOW_DAYS = 7;
export const REFUND_PROCESSING_DAYS = '5–7 business days';
export const DISPATCH_DAYS = '2–5 business days';
export const DELIVERY_DAYS = '5–10 business days';

/** The date policies were last reviewed, shown on each page. */
export const POLICY_LAST_UPDATED = '29 December 2026';
