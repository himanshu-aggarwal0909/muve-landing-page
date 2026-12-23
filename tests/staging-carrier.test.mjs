import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import proxy from '../netlify/functions/checkout-proxy.mjs';
import { stagingCarrier } from '../lib/staging/delhivery.mjs';
import { register, fulfill, paymentId, siteOrigin } from '../lib/staging/fulfillment.mjs';

const testOrigin = 'https://staging-express.delhivery.com';
const id = randomUUID();
const token = randomBytes(32).toString('hex');
const recipient = { postal_code: '560001', name: 'Test Recipient', address: 'Sample Address',
  city: 'Bengaluru', state: 'Karnataka', phone: '9000000000' };
const paid = { test_mode: true, status: 'shipment_created', waybill: 'simulator-value', tracking_status: 'simulated' };
const awb = '1234567890123';
const realFetch = globalThis.fetch;
function memoryStore() {
  const map = new Map();
  return {
    async setJSON(k, v, opts) {
      if (opts?.onlyIfNew && map.has(k)) return { modified: false };
      map.set(k, v);
      return { modified: true };
    },
    async get(k) { return map.get(k); },
    async delete(k) { map.delete(k); },
  };
}

beforeEach(() => {
  process.env.MUVE_STAGE_PROXY_SECRET = randomBytes(32).toString('hex');
  process.env.MUVE_STAGE_BACKEND_ORIGIN = 'https://muve-checkout-staging-5fc91c.netlify.app';
  process.env.MUVE_DELHIVERY_STAGE = JSON.stringify({
    token: randomBytes(20).toString('hex'), client: 'DEMO', warehouse: 'DEMO-PICKUP',
  });
  globalThis.fetch = async () => { throw new Error('Network disabled'); };
});
afterEach(() => { globalThis.fetch = realFetch; });

function post(path, input, context = { user: { id: 'member' } }) {
  return proxy(new Request(siteOrigin + '/store/sensor/' + path, {
    method: 'POST', headers: { Origin: siteOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }), context);
}

test('PIN must be prepaid and unblocked. Only fee is a constant', async () => {
  const data = { postal_code: '560001', quantity: 1 };
  assert.equal((await post('shipping-quote', data, {})).status, 403);
  const postal = { pin: 560001, pre_paid: 'Y', country_code: 'IN', remarks: '' };
  globalThis.fetch = async (url, options) => {
    assert.equal(url, testOrigin + '/c/api/pin-codes/json/?filter_codes=560001');
    assert.match(options.headers.Authorization, /^Token [a-f0-9]{40}$/);
    assert.equal(options.redirect, 'error');
    return Response.json({ delivery_codes: [{ postal_code: postal }] });
  };
  assert.deepEqual(await (await post('shipping-quote', data)).json(), {
    serviceable: true, amount: 8500, currency: 'inr', carrier: 'delhivery-staging', test_mode: true,
  });
  postal.remarks = 'Embargo';
  assert.equal((await (await post('shipping-quote', data)).json()).amount, null);
  postal.remarks = '';
  postal.pre_paid = 'N';
  assert.equal((await (await post('shipping-quote', data)).json()).serviceable, false);
  postal.pin = 110001;
  assert.equal((await post('shipping-quote', data)).status, 503);
});

test('no fake rate or payment during outages or when credentials are missing', async () => {
  let calls = 0;
  globalThis.fetch = async url => {
    assert.ok(url.startsWith(testOrigin));
    calls++;
    return new Response('Bad gateway', { status: 502 });
  };
  const order = { checkout_id: id, receipt_token: token, quantity: 1, expected_shipping_amount: 8500, recipient };
  assert.equal((await post('shipping-quote', { quantity: 1, postal_code: '560001' })).status, 503);
  assert.equal((await post('razorpay/order', order)).status, 503);
  delete process.env.MUVE_DELHIVERY_STAGE;
  assert.equal((await post('razorpay/order', order)).status, 503);
  assert.equal(calls, 2);
});

test('concurrent payment callbacks create a single manifest and only return real carrier data', async () => {
  const store = memoryStore();
  const reference = 'MUVE-STG-' + id.replaceAll('-', '');
  assert.notEqual(paymentId(id), id);
  assert.equal(paymentId(id), paymentId(id));
  await register(store, id, recipient, token);
  assert.ok(!JSON.stringify(await store.get('pending/' + id)).includes(recipient.address));
  const carrier = stagingCarrier();
  let created = 0;
  globalThis.fetch = async (url, options) => {
    assert.ok(url.startsWith(testOrigin + '/'));
    if (url.includes('pin-codes')) return Response.json({ delivery_codes: [
      { postal_code: { pin: '560001', country_code: 'IN', pre_paid: 'Y', remarks: '' } },
    ] });
    if (url.endsWith('/api/cmu/create.json')) {
      created++;
      const data = JSON.parse(options.body.get('data'));
      assert.equal(data.pickup_location.name, 'DEMO-PICKUP');
      assert.equal(data.shipments[0].order, reference);
      assert.equal(data.shipments[0].payment_mode, 'Prepaid');
      assert.equal(data.shipments[0].total_amount, '4084.00');
      return Response.json({ success: true, packages: [{ status: 'Success', refnum: reference, waybill: awb }] });
    }
    assert.equal(new URL(url).searchParams.get('waybill'), awb);
    return Response.json({ ShipmentData: [{ Shipment: {
      ReferenceNo: reference, AWB: awb, Status: { Status: 'In Transit' },
    } }] });
  };
  await assert.rejects(fulfill(store, carrier, id, { ...paid, test_mode: false }));
  const waiting = await fulfill(store, carrier, id, { ...paid, status: 'awaiting_payment' });
  assert.equal(waiting.waybill, undefined);
  assert.equal(created, 0);
  const results = await Promise.all(Array.from({ length: 6 }, () => fulfill(store, carrier, id, paid)));
  assert.ok(results.some(r => r.waybill === awb));
  assert.ok(!results.some(r => r.waybill === paid.waybill));
  assert.equal(await store.get('pending/' + id), undefined);
  const receipt = await fulfill(store, carrier, id, paid);
  assert.equal(receipt.tracking_status, 'in_transit');
  assert.equal(receipt.waybill, awb);
  assert.equal(created, 1);
});

test('ambiguous POST reconciles by reference without a second shipment', async () => {
  const store = memoryStore();
  let attempts = 0;
  await register(store, id, recipient, token);
  const carrier = {
    async prepaid() { return true; },
    async manifest() { attempts++; throw Error('Timeout'); },
    async track(ref, waybill) {
      assert.equal(waybill, undefined);
      assert.equal(ref, 'MUVE-STG-' + id.replaceAll('-', ''));
      return { waybill: awb, tracking_status: 'pending' };
    },
  };
  const first = await fulfill(store, carrier, id, paid);
  assert.equal(first.status, 'preparing_shipment');
  assert.equal((await fulfill(store, carrier, id, paid)).waybill, awb);
  assert.equal(attempts, 1);
});

test('incorrect fees and live payment credentials cannot open a Razorpay order', async () => {
  const input = { checkout_id: id, receipt_token: token, recipient, quantity: 1, expected_shipping_amount: 0 };
  assert.equal((await post('razorpay/order', input)).status, 409);
  globalThis.fetch = async (url, options) => {
    if (url.startsWith(testOrigin)) return Response.json({ delivery_codes: [
      { postal_code: { pin: '560001', country_code: 'IN', pre_paid: 'Y', remarks: '' } },
    ] });
    return Response.json({ key_id: 'rzp_live_invalidexample', razorpay_order_id: 'order_12345678',
      order_id: JSON.parse(options.body).checkout_id, amount: 408400, currency: 'INR', test_mode: true });
  };
  assert.equal((await post('razorpay/order', { ...input, expected_shipping_amount: 8500 })).status, 503);
});

test('webhook-only confirmation reconciles and retains no pending shipping data', async () => {
  const { reconcile } = await import('../lib/staging/fulfillment.mjs');
  const store = memoryStore();
  await register(store, id, recipient, token);
  let manifests = 0;
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/razorpay/status')) {
      assert.deepEqual(JSON.parse(options.body), { order_id: id, receipt_token: token });
      return Response.json(paid);
    }
    if (url.includes('pin-codes')) return Response.json({ delivery_codes: [
      { postal_code: { pin: '560001', country_code: 'IN', pre_paid: 'Y', remarks: '' } },
    ] });
    assert.equal(url, testOrigin + '/api/cmu/create.json');
    manifests++;
    const refnum = JSON.parse(options.body.get('data')).shipments[0].order;
    return Response.json({ success: true, packages: [{ status: 'Success', refnum, waybill: awb }] });
  };
  await reconcile(store, id);
  await reconcile(store, id);
  assert.equal(manifests, 1);
  assert.deepEqual(await store.get('shipment/' + id), { waybill: awb });
  assert.equal(await store.get('pending/' + id), undefined);
});
