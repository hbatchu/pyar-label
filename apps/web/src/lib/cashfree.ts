import crypto from 'node:crypto';

/**
 * Cashfree Payment Gateway — Orders API v3 wrapper.
 * Docs: https://docs.cashfree.com/reference/pg-new-apis-endpoint
 *
 * Flow:
 *  1. createOrder()        → server-to-server, returns payment_session_id
 *  2. Client renders Cashfree Drop-in / SDK with that payment_session_id
 *  3. Cashfree redirects back to our return_url
 *  4. verifyWebhook() + fetchOrder() → authoritative source of truth
 */

const BASE_URL =
  process.env.CASHFREE_ENV === 'PROD'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';

const API_VERSION = '2023-08-01';

function headers(): HeadersInit {
  const appId = process.env.CASHFREE_APP_ID;
  const secret = process.env.CASHFREE_SECRET_KEY;
  if (!appId || !secret) throw new Error('Cashfree credentials not configured');
  return {
    'x-api-version': API_VERSION,
    'x-client-id': appId,
    'x-client-secret': secret,
    'content-type': 'application/json',
  };
}

export interface CashfreeOrderInput {
  orderId: string;              // our internal orderNumber
  orderAmount: number;          // in INR (will be formatted)
  customerId: string;
  customerEmail: string;
  customerPhone: string;        // 10-digit, no country code
  customerName?: string;
  returnUrl: string;            // {order_id} placeholder optional
  notifyUrl?: string;           // webhook endpoint
  note?: string;
}

export interface CashfreeOrderResponse {
  cf_order_id: string;
  order_id: string;
  order_status: string;
  payment_session_id: string;
  order_amount: number;
  order_currency: string;
  order_expiry_time: string;
  order_meta: Record<string, unknown>;
}

export async function createCashfreeOrder(
  input: CashfreeOrderInput,
): Promise<CashfreeOrderResponse> {
  const body = {
    order_id: input.orderId,
    order_amount: Number(input.orderAmount.toFixed(2)),
    order_currency: 'INR',
    customer_details: {
      customer_id: input.customerId,
      customer_email: input.customerEmail,
      customer_phone: input.customerPhone,
      customer_name: input.customerName,
    },
    order_meta: {
      return_url: input.returnUrl,
      notify_url: input.notifyUrl,
    },
    order_note: input.note,
  };

  const res = await fetch(`${BASE_URL}/orders`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Cashfree createOrder failed: ${res.status} ${text}`);
  }
  return (await res.json()) as CashfreeOrderResponse;
}

export interface CashfreePayment {
  cf_payment_id: string;
  order_id: string;
  payment_status: 'SUCCESS' | 'FAILED' | 'PENDING' | 'USER_DROPPED' | 'CANCELLED';
  payment_amount: number;
  payment_currency: string;
  payment_method: Record<string, unknown>;
  payment_group: string;
  payment_time: string;
  bank_reference?: string;
  auth_id?: string;
  error_details?: { error_code?: string; error_description?: string };
}

export async function fetchCashfreeOrder(
  orderId: string,
): Promise<CashfreeOrderResponse & { payments?: CashfreePayment[] }> {
  const res = await fetch(`${BASE_URL}/orders/${orderId}`, { headers: headers() });
  if (!res.ok) throw new Error(`Cashfree fetchOrder failed: ${res.status}`);
  const order = (await res.json()) as CashfreeOrderResponse;

  const pRes = await fetch(`${BASE_URL}/orders/${orderId}/payments`, { headers: headers() });
  const payments = pRes.ok ? ((await pRes.json()) as CashfreePayment[]) : [];
  return { ...order, payments };
}

export interface CashfreeRefundInput {
  orderId: string;
  refundId: string;
  refundAmount: number;
  refundNote?: string;
}

export async function refundCashfree(input: CashfreeRefundInput): Promise<unknown> {
  const res = await fetch(`${BASE_URL}/orders/${input.orderId}/refunds`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      refund_id: input.refundId,
      refund_amount: Number(input.refundAmount.toFixed(2)),
      refund_note: input.refundNote,
    }),
  });
  if (!res.ok) throw new Error(`Cashfree refund failed: ${res.status} ${await res.text()}`);
  return res.json();
}

/**
 * Verify webhook signature per Cashfree spec:
 *   signature = base64(HMAC_SHA256(secret, timestamp + rawBody))
 * Pass the raw body string, not a parsed object.
 */
export function verifyCashfreeWebhook(
  rawBody: string,
  signature: string,
  timestamp: string,
): boolean {
  const secret = process.env.CASHFREE_WEBHOOK_SECRET;
  if (!secret) throw new Error('CASHFREE_WEBHOOK_SECRET not configured');
  const computed = crypto
    .createHmac('sha256', secret)
    .update(timestamp + rawBody)
    .digest('base64');
  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(signature));
  } catch {
    return false;
  }
}

/** Map Cashfree status → our PaymentStatus */
export const mapCashfreeStatus = (s: string) => {
  switch (s) {
    case 'SUCCESS':
      return 'SUCCESS' as const;
    case 'FAILED':
    case 'USER_DROPPED':
    case 'CANCELLED':
      return 'FAILED' as const;
    case 'PENDING':
    default:
      return 'PENDING' as const;
  }
};

/** Map Cashfree payment_group → our PaymentMethod */
export const mapCashfreeMethod = (group?: string) => {
  switch (group) {
    case 'upi':
      return 'UPI' as const;
    case 'credit_card':
    case 'debit_card':
    case 'card':
      return 'CARD' as const;
    case 'net_banking':
      return 'NETBANKING' as const;
    case 'wallet':
      return 'WALLET' as const;
    case 'emi':
    case 'cardless_emi':
      return 'EMI' as const;
    default:
      return 'OTHER' as const;
  }
};
