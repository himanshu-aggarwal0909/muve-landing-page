import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { carrierName, stagingCarrier } from './delhivery.mjs';

export const siteOrigin = 'https://lighthearted-pie-5fc91c.netlify.app';
const paymentsOrigin = 'https://muve-checkout-staging-5fc91c.netlify.app';
const paidStates = new Set(['preparing_shipment', 'shipment_created', 'shipment_review']);
const timeout = 24 * 60 * 60 * 1000;

export function paymentConfig() {
  const secret = process.env.MUVE_STAGE_PROXY_SECRET;
  if (process.env.MUVE_STAGE_BACKEND_ORIGIN !== paymentsOrigin || !/^[a-z0-9_-]{32,128}$/i.test(secret ?? '')) {
    throw new Error('Test payments are not configured');
  }
  return { secret, origin: paymentsOrigin };
}

// Isolate new checkouts from simulator receipts even if an old checkout ID is replayed.
export function paymentId(id) {
  const bytes = createHmac('sha256', paymentConfig().secret).update('delhivery-stage/v1/' + id).digest();
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return bytes.subarray(0,16).toString('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}

export function ledger() {
  return getStore({ name: 'muve-delhivery-stage-v1', consistency: 'strong' });
}

function key() {
  return hkdfSync('sha256', paymentConfig().secret, '', 'muve/stage/delivery/v1', 32);
}

// Keep test delivery details only while waiting for a payment. Bind ciphertext to the order.
function seal(id, payload) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(id));
  const data = Buffer.concat([cipher.update(JSON.stringify(payload)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

function open(id, value) {
  const data = Buffer.from(value, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', key(), data.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(data.subarray(12, 28));
  return JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString());
}

export async function register(store, id, recipient, receiptToken) {
  const pending = { created: Date.now(), sealed: seal(id, { recipient, receiptToken }) };
  const saved = await store.setJSON('pending/' + id, pending, { onlyIfNew: true });
  if (!saved.modified) {
    const current = await store.get('pending/' + id, { type: 'json' });
    if (!current || open(id, current.sealed).receiptToken !== receiptToken) throw new Error('Order conflict');
  }
}

function receipt(status, fields = {}) {
  return { status, carrier: carrierName, test_mode: true, ...fields };
}

export async function fulfill(store, carrier, id, payment) {
  // Trust only the authenticated Razorpay service's payment decision. Never use its demo AWB or scans.
  if (payment?.test_mode !== true) throw new Error('Expected test payment');
  if (payment.status === 'awaiting_payment') return receipt('awaiting_payment');
  if (!paidStates.has(payment.status)) throw new Error('Unexpected payment state');
  const ref = 'MUVE-STG-' + id.replaceAll('-', '');
  const pendingKey = 'pending/' + id;
  const shipmentKey = 'shipment/' + id;
  const saved = await store.get(shipmentKey, { type: 'json' });
  if (saved?.waybill) {
    const current = await carrier.track(ref, saved.waybill).catch(() => null);
    return receipt('shipment_created', current || { waybill: saved.waybill, tracking_status: 'unavailable' });
  }
  if (saved) {
    // An interrupted POST might already have created a parcel. Only look it up, never POST twice.
    const recovered = await carrier.track(ref).catch(() => null);
    if (recovered) {
      await store.setJSON(shipmentKey, { waybill: recovered.waybill });
      await store.delete(pendingKey);
      return receipt('shipment_created', recovered);
    }
    return receipt(Date.now() - saved.claimed < 60000 ? 'preparing_shipment' : 'shipment_review');
  }

  const pending = await store.get(pendingKey, { type: 'json' });
  if (!pending || Date.now() - pending.created > timeout) return receipt('shipment_review');
  const { recipient } = open(id, pending.sealed);
  // A failed PIN probe is safe to retry. It has no shipment side effect.
  if (!await carrier.prepaid(recipient.postal_code).catch(() => false)) {
    return receipt('preparing_shipment', { tracking_status: 'carrier_pending' });
  }
  const claim = await store.setJSON(shipmentKey, { claimed: Date.now() }, { onlyIfNew: true });
  if (!claim.modified) return receipt('preparing_shipment');
  try {
    const waybill = await carrier.manifest(ref, recipient);
    await store.setJSON(shipmentKey, { waybill });
    await store.delete(pendingKey);
    return receipt('shipment_created', { waybill, tracking_status: 'manifested' });
  } catch {
    return receipt('preparing_shipment');
  }
}

// If the shopper closes Razorpay, a webhook can confirm payment before the browser returns.
export async function reconcile(store, id) {
  const pending = await store.get('pending/' + id, { type: 'json' });
  if (!pending) return;
  if (Date.now() - pending.created > timeout || await store.get('shipment/' + id, { type: 'json' }).then(x => x?.waybill)) {
    await store.delete('pending/' + id);
    return;
  }
  const { origin, secret } = paymentConfig();
  const { receiptToken } = open(id, pending.sealed);
  const response = await fetch(origin + '/store/sensor/razorpay/status', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(7000),
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ order_id: id, receipt_token: receiptToken }),
  });
  if (response.ok) await fulfill(store, stagingCarrier(), id, await response.json());
}
