import { ledger, reconcile } from '../../lib/staging/fulfillment.mjs';

export const config = { schedule: '*/5 * * * *' };

export default async function reconcileShipments() {
  if (process.env.SITE_ID !== '455a5933-dbc3-4a2a-8162-084611ef1f7f' || !process.env.MUVE_DELHIVERY_STAGE) return;
  const store = ledger();
  const { blobs } = await store.list({ prefix: 'pending/' });
  // Keep network concurrency bounded and leave temporary failures for the next run.
  for (let i = 0; i < blobs.length; i += 3) {
    const results = await Promise.allSettled(blobs.slice(i, i + 3).map(({ key }) => reconcile(store, key.slice(8))));
    if (results.some(result => result.status === 'rejected')) console.warn('Staging shipment check deferred');
  }
}
