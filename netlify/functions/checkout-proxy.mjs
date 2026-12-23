import { carrierName, CarrierError, sampleFee, stagingCarrier, total } from '../../lib/staging/delhivery.mjs';
import { fulfill, ledger, paymentConfig, paymentId, register, siteOrigin } from '../../lib/staging/fulfillment.mjs';

export const config = {
  path: [
    '/store/sensor/offer',
    '/store/sensor/shipping-quote',
    '/store/sensor/razorpay/order',
    '/store/sensor/razorpay/verify',
    '/store/sensor/razorpay/status',
  ],
};

const offerPath = '/store/sensor/offer';
const orderPath = '/store/sensor/razorpay/order';
const quotePath = '/store/sensor/shipping-quote';
const offerFields = [
  'enabled', 'checkout_enabled', 'in_stock', 'unit_amount', 'currency', 'test_mode',
  'shipping_quote_enabled', 'razorpay_test_enabled',
];
const recoverableCodes = new Set(['CHECKOUT_CONFLICT', 'SHIPPING_QUOTE_CHANGED', 'SENSOR_SHIPPING_QUANTITY_UNAVAILABLE']);
const jsonType = /^application\/json(?:\s*;|$)/i;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(status, payload) {
  return Response.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function error(status, code = 'CHECKOUT_REQUEST_FAILED') {
  return json(status, { error: { code } });
}

async function run(path, input) {
  const read = path === offerPath;
  const { origin, secret } = paymentConfig();
  if (path === quotePath) {
    if (input.quantity !== 1) return error(422, 'SENSOR_SHIPPING_QUANTITY_UNAVAILABLE');
    const serviceable = await stagingCarrier().prepaid(input.postal_code);
    return json(200, { test_mode: true, currency: 'inr', carrier: carrierName,
      serviceable, amount: serviceable ? sampleFee : null });
  }

  let id, carrier;
  const create = path === orderPath;
  const headers = { Accept: 'application/json', Authorization: 'Bearer ' + secret };
  if (!read) {
    const clientId = create ? input.checkout_id : input.order_id;
    if (!uuid.test(clientId ?? '') || !/^[0-9a-f]{64}$/.test(input.receipt_token ?? '')) return error(400);
    id = paymentId(clientId);
    carrier = stagingCarrier();
    if (create) {
      if (input.quantity !== 1 || input.expected_shipping_amount !== sampleFee) {
        return error(409, 'SHIPPING_QUOTE_CHANGED');
      }
      if (!await carrier.prepaid(input.recipient?.postal_code)) return error(422, 'PIN_UNSERVICEABLE');
    }
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(origin + path, {
    method: read ? 'GET' : 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(9000),
    body: read ? undefined : JSON.stringify({ ...input, [create ? 'checkout_id' : 'order_id']: id }),
  });
  if (!jsonType.test(response.headers.get('content-type') ?? '')) return error(502);
  const data = await response.json();
  if (!data || typeof data !== 'object' || Array.isArray(data)) return error(502);
  if (!response.ok) {
    const code = data.error?.code;
    return error(response.status, recoverableCodes.has(code) ? code : undefined);
  }
  if (data.test_mode !== true) return error(503);
  if (read) {
    if (data.enabled !== false) return error(503);
    return json(200, Object.fromEntries(offerFields.filter(key =>
      ['string', 'number', 'boolean'].includes(typeof data[key])).map(key => [key, data[key]])));
  }
  if (create) {
    if (data.order_id !== id || data.currency !== 'INR' || data.amount !== total ||
        !/^order_[A-Za-z0-9]{8,64}$/.test(data.razorpay_order_id ?? '') ||
        !/^rzp_test_[A-Za-z0-9]{8,80}$/.test(data.key_id ?? '')) return error(503);
    await register(ledger(), id, input.recipient, input.receipt_token);
    return json(200, { test_mode: true, order_id: input.checkout_id, key_id: data.key_id,
      amount: total, currency: 'INR', razorpay_order_id: data.razorpay_order_id });
  }
  return json(200, await fulfill(ledger(), carrier, id, data));
}

export default async function checkoutProxy(request, context) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!config.path.includes(path) || url.search) return error(404);
  if (url.origin !== siteOrigin || !context?.user?.id) return error(403);
  const read = path === offerPath;
  if (request.method !== (read ? 'GET' : 'POST')) return error(405);
  if (!read && request.headers.get('Origin') !== siteOrigin) return error(403);
  let input;
  if (!read) {
    if (!jsonType.test(request.headers.get('content-type') ?? '')) return error(415);
    try {
      const body = await request.text();
      if (Buffer.byteLength(body) > 4096) return error(413);
      input = JSON.parse(body);
      if (!input || typeof input !== 'object' || Array.isArray(input)) return error(400);
    } catch { return error(400); }
  }
  try {
    return await run(path, input);
  } catch (cause) {
    if (cause instanceof CarrierError) return error(cause.code === 'INVALID_PIN' ? 422 : 503, cause.code);
    return error(502);
  }
}
