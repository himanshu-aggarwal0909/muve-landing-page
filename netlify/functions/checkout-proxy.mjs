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
const receiptFields = ['status', 'waybill', 'tracking_status', 'test_mode'];
const responseFields = {
  [offerPath]: [
    'enabled', 'checkout_enabled', 'in_stock', 'unit_amount', 'currency', 'test_mode',
    'shipping_quote_enabled', 'razorpay_test_enabled',
  ],
  '/store/sensor/shipping-quote': ['serviceable', 'amount', 'currency', 'test_mode'],
  [orderPath]: ['order_id', 'razorpay_order_id', 'key_id', 'amount', 'currency', 'test_mode'],
  '/store/sensor/razorpay/verify': receiptFields,
  '/store/sensor/razorpay/status': receiptFields,
};
const recoverableCodes = new Set(['CHECKOUT_CONFLICT', 'SHIPPING_QUOTE_CHANGED', 'SENSOR_SHIPPING_QUANTITY_UNAVAILABLE']);
const jsonType = /^application\/json(?:\s*;|$)/i;

function json(status, payload) {
  return Response.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function error(status, code = 'CHECKOUT_REQUEST_FAILED') {
  return json(status, { error: { code } });
}

export default async function checkoutProxy(request, context) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!config.path.includes(path) || url.search) return error(404);
  if (url.origin !== 'https://lighthearted-pie-5fc91c.netlify.app' || !context?.user?.id) return error(403);

  const read = path === offerPath;
  if (request.method !== (read ? 'GET' : 'POST')) return error(405);
  if (!read && request.headers.get('Origin') !== url.origin) return error(403);

  const backend = process.env.MUVE_STAGE_BACKEND_ORIGIN;
  const secret = process.env.MUVE_STAGE_PROXY_SECRET;
  if (backend !== 'https://muve-checkout-staging-5fc91c.netlify.app' ||
      !/^[A-Za-z0-9_-]{32,128}$/.test(secret ?? '')) return error(503);

  const headers = { Accept: 'application/json', Authorization: `Bearer ${secret}` };
  let body;
  if (!read) {
    if (!jsonType.test(request.headers.get('content-type') ?? '')) return error(415);
    try {
      body = await request.text();
      if (Buffer.byteLength(body) > 4096) return error(413);
      const payload = JSON.parse(body);
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return error(400);
    } catch {
      return error(400);
    }
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(backend + path, {
      method: request.method,
      headers,
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(9000),
    });
    if (!jsonType.test(response.headers.get('content-type') ?? '')) return error(502);
    const data = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return error(502);
    if (!response.ok) {
      const code = data.error?.code;
      return error(response.status, recoverableCodes.has(code) ? code : undefined);
    }
    if (data.test_mode !== true || (read && data.enabled !== false) ||
        (path === orderPath && !/^rzp_test_[A-Za-z0-9]{8,80}$/.test(data.key_id ?? ''))) return error(503);

    const payload = Object.fromEntries(responseFields[path].filter((key) => {
      const value = data[key];
      return value === null || ['string', 'number', 'boolean'].includes(typeof value);
    }).map((key) => [key, data[key]]));
    return json(200, payload);
  } catch {
    return error(502);
  }
}
