// Fixed sandbox origin. Never send these credentials or test addresses to a live carrier.
const origin = 'https://staging-express.delhivery.com';
export const carrierName = 'delhivery-staging';
export const sampleFee = 8500;
export const total = 399900 + sampleFee;
const awb = /^[0-9]{8,24}$/;
const states = new Map(Object.entries({
  manifested: 'manifested', pending: 'pending', scheduled: 'pending', 'in transit': 'in_transit',
  dispatched: 'out_for_delivery', 'out for delivery': 'out_for_delivery', delivered: 'delivered',
  'rto in transit': 'returning', rto: 'returned', dto: 'returned', returned: 'returned',
  cancelled: 'cancelled', canceled: 'cancelled', lost: 'exception', damaged: 'exception',
}));

export class CarrierError extends Error {
  constructor(code = 'CARRIER_UNAVAILABLE') {
    super(code);
    this.code = code;
  }
}

export function stagingCarrier() {
  let config;
  try { config = JSON.parse(process.env.MUVE_DELHIVERY_STAGE); }
  catch { throw new CarrierError('CARRIER_NOT_CONFIGURED'); }
  const { token, client, warehouse } = config;
  if (!/^[a-f0-9]{40}$/i.test(token ?? '') || !client?.trim() || !warehouse?.trim()) {
    throw new CarrierError('CARRIER_NOT_CONFIGURED');
  }

  async function call(path, body) {
    try {
      const response = await fetch(origin + path, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: 'Token ' + token, Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
        body, redirect: 'error', signal: AbortSignal.timeout(body ? 7000 : 4500),
      });
      if (response.status === 401 || response.status === 403) throw new CarrierError('CARRIER_AUTH_FAILED');
      if (!response.ok) throw new CarrierError();
      return await response.json();
    } catch (error) {
      if (error instanceof CarrierError) throw error;
      throw new CarrierError();
    }
  }

  return {
    async prepaid(pin) {
      if (typeof pin !== 'string' || !/^[1-9]\d{5}$/.test(pin)) throw new CarrierError('INVALID_PIN');
      const response = await call('/c/api/pin-codes/json/?filter_codes=' + pin);
      const rows = response?.delivery_codes;
      if (!Array.isArray(rows)) throw new CarrierError();
      if (!rows.length) return false;
      const postal = rows.find(row => String(row?.postal_code?.pin) === pin)?.postal_code;
      if (postal?.country_code !== 'IN' || !['Y', 'N'].includes(postal.pre_paid) ||
          typeof postal.remarks !== 'string') throw new CarrierError();
      return postal.pre_paid === 'Y' && !postal.remarks.trim();
    },

    async manifest(reference, recipient) {
      const shipment = {
        name: recipient.name, phone: recipient.phone, add: recipient.address, pin: recipient.postal_code,
        city: recipient.city, state: recipient.state, country: 'India',
        order: reference, client, payment_mode: 'Prepaid', cod_amount: 0, waybill: '',
        quantity: 1, total_amount: (total / 100).toFixed(2), products_desc: 'MUVE Smart Workout Sensor',
        // One-sensor test fixture. These are not production package measurements.
        weight: 465, shipment_length: 22, shipment_width: 15, shipment_height: 8, shipping_mode: 'Surface',
      };
      const result = await call('/api/cmu/create.json', new URLSearchParams({
        format: 'json', data: JSON.stringify({ shipments: [shipment], pickup_location: { name: warehouse } }),
      }));
      const pkg = result?.packages?.[0];
      if (result?.success !== true || result.packages?.length !== 1 || pkg?.status !== 'Success' ||
          pkg.refnum !== reference || !awb.test(pkg.waybill)) throw new CarrierError('MANIFEST_UNCONFIRMED');
      return String(pkg.waybill);
    },

    async track(reference, waybill = '') {
      if (waybill && !awb.test(waybill)) throw new CarrierError();
      const params = new URLSearchParams({ waybill, ref_ids: waybill ? '' : reference });
      const response = await call('/api/v1/packages/json/?' + params);
      const rows = response?.ShipmentData;
      if (Array.isArray(rows) && !rows.length) return null;
      const item = rows?.[0]?.Shipment;
      if (!Array.isArray(rows) || rows.length !== 1 || item?.ReferenceNo !== reference ||
          !awb.test(item.AWB) || (waybill && String(item.AWB) !== waybill)) throw new CarrierError();
      const status = item.Status?.Status;
      return { waybill: String(item.AWB), tracking_status: states.get(status?.trim().toLowerCase()) || 'unknown' };
    },
  };
}
