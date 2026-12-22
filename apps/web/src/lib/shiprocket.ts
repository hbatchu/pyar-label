/**
 * ShipRocket API wrapper.
 * Docs: https://apidocs.shiprocket.in/
 *
 * Token caching: ShipRocket tokens live 10 days; we cache them (Redis when
 * REDIS_URL is set, otherwise a per-instance in-memory cache).
 */
import { cacheGet, cacheSet } from './redis';

const BASE_URL = 'https://apiv2.shiprocket.in/v1/external';
const TOKEN_KEY = 'shiprocket:token:v1';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 9; // refresh a day before 10-day expiry

async function getToken(): Promise<string> {
  const cached = await cacheGet(TOKEN_KEY);
  if (cached) return cached;

  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) throw new Error('ShipRocket credentials not configured');

  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`ShipRocket login failed: ${res.status}`);
  const data = (await res.json()) as { token: string };
  await cacheSet(TOKEN_KEY, data.token, TOKEN_TTL_SECONDS);
  return data.token;
}

async function sr<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ShipRocket ${path} failed: ${res.status} ${text}`);
  }
  return (await res.json()) as T;
}

export interface ServiceabilityInput {
  pickupPincode: string;
  deliveryPincode: string;
  weightKg: number;
  cod?: boolean;
  declaredValue?: number;
}

export async function checkServiceability(input: ServiceabilityInput) {
  const params = new URLSearchParams({
    pickup_postcode: input.pickupPincode,
    delivery_postcode: input.deliveryPincode,
    weight: String(input.weightKg),
    cod: input.cod ? '1' : '0',
    declared_value: String(input.declaredValue ?? 0),
  });
  return sr<{
    data: {
      available_courier_companies: Array<{
        courier_company_id: number;
        courier_name: string;
        freight_charge: number;
        estimated_delivery_days: string;
        rating: number;
        cod_charges: number;
        min_weight: number;
      }>;
      recommended_courier_company_id: number;
    };
  }>(`/courier/serviceability/?${params}`);
}

export interface CreateShiprocketOrderInput {
  orderNumber: string;
  placedAt: Date;
  billingName: string;
  billingAddress: string;
  billingCity: string;
  billingState: string;
  billingPincode: string;
  billingCountry: string;
  billingEmail: string;
  billingPhone: string;
  shippingIsBilling: boolean;
  items: Array<{ name: string; sku: string; units: number; sellingPrice: number; hsn?: string }>;
  paymentMethod: 'Prepaid' | 'COD';
  subTotal: number;
  weightKg: number;
  lengthCm?: number;
  breadthCm?: number;
  heightCm?: number;
}

export async function createShiprocketOrder(input: CreateShiprocketOrderInput) {
  const body = {
    order_id: input.orderNumber,
    order_date: input.placedAt.toISOString().slice(0, 19).replace('T', ' '),
    pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION ?? 'Primary',
    channel_id: process.env.SHIPROCKET_CHANNEL_ID,
    billing_customer_name: input.billingName.split(' ')[0] ?? input.billingName,
    billing_last_name: input.billingName.split(' ').slice(1).join(' ') || '',
    billing_address: input.billingAddress,
    billing_city: input.billingCity,
    billing_state: input.billingState,
    billing_pincode: input.billingPincode,
    billing_country: input.billingCountry,
    billing_email: input.billingEmail,
    billing_phone: input.billingPhone,
    shipping_is_billing: input.shippingIsBilling,
    order_items: input.items.map((i) => ({
      name: i.name,
      sku: i.sku,
      units: i.units,
      selling_price: i.sellingPrice,
      hsn: i.hsn,
    })),
    payment_method: input.paymentMethod,
    sub_total: input.subTotal,
    length: input.lengthCm ?? 30,
    breadth: input.breadthCm ?? 25,
    height: input.heightCm ?? 10,
    weight: input.weightKg,
  };

  return sr<{
    order_id: number;
    shipment_id: number;
    status: string;
    status_code: number;
  }>('/orders/create/adhoc', { method: 'POST', body: JSON.stringify(body) });
}

export async function assignAwb(shipmentId: number, courierId?: number) {
  return sr<{
    awb_assign_status: number;
    response: { data: { awb_code: string; courier_name: string; courier_company_id: number } };
  }>('/courier/assign/awb', {
    method: 'POST',
    body: JSON.stringify({ shipment_id: shipmentId, courier_id: courierId }),
  });
}

export async function generatePickup(shipmentIds: number[]) {
  return sr<{ pickup_status: number; response: { pickup_scheduled_date: string; pickup_token_number: string } }>(
    '/courier/generate/pickup',
    { method: 'POST', body: JSON.stringify({ shipment_id: shipmentIds }) },
  );
}

export async function generateLabel(shipmentIds: number[]) {
  return sr<{ label_url: string }>('/courier/generate/label', {
    method: 'POST',
    body: JSON.stringify({ shipment_id: shipmentIds }),
  });
}

export async function generateInvoice(orderIds: number[]) {
  return sr<{ invoice_url: string }>('/orders/print/invoice', {
    method: 'POST',
    body: JSON.stringify({ ids: orderIds }),
  });
}

export async function trackByAwb(awb: string) {
  return sr<{ tracking_data: { track_status: number; shipment_status: string; shipment_track_activities: Array<unknown> } }>(
    `/courier/track/awb/${awb}`,
  );
}

export async function cancelShipment(awbs: string[]) {
  return sr<{ message: string }>('/orders/cancel/shipment/awbs', {
    method: 'POST',
    body: JSON.stringify({ awbs }),
  });
}

/** Map ShipRocket shipment_status → our ShipmentStatus enum */
export const mapShiprocketStatus = (s: string) => {
  const key = s.toUpperCase().replace(/\s+/g, '_');
  switch (key) {
    case 'DELIVERED':
      return 'DELIVERED' as const;
    case 'IN_TRANSIT':
    case 'SHIPPED':
      return 'IN_TRANSIT' as const;
    case 'OUT_FOR_DELIVERY':
      return 'OUT_FOR_DELIVERY' as const;
    case 'PICKED_UP':
      return 'PICKED_UP' as const;
    case 'RTO_INITIATED':
      return 'RTO_INITIATED' as const;
    case 'RTO_DELIVERED':
      return 'RTO_DELIVERED' as const;
    case 'CANCELED':
    case 'CANCELLED':
      return 'CANCELLED' as const;
    case 'LOST':
      return 'LOST' as const;
    default:
      return 'PENDING' as const;
  }
};
