// Read-only deployment check. The configured origin and secret stay inside the proxy.
import proxy from '../netlify/functions/checkout-proxy.mjs';

const origin = 'https://lighthearted-pie-5fc91c.netlify.app';
async function check(path, payload) {
  const request = new Request(origin + '/store/sensor/' + path, payload ? {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  } : {});
  const response = await proxy(request, { user: { id: 'build-check' } });
  if (!response.ok) throw new Error('Staging check failed for ' + path + ' (' + response.status + ')');
  return response.json();
}

const offer = await check('offer');
if (offer.enabled !== false || offer.test_mode !== true || offer.razorpay_test_enabled !== true ||
    offer.checkout_enabled !== true || offer.shipping_quote_enabled !== true ||
    offer.currency !== 'inr' || offer.unit_amount !== 399900 || offer.in_stock !== true) {
  throw new Error('Expected the in-stock INR 3999 test offer with live payments disabled.');
}
// A temporary carrier outage must not prevent the site from showing recovery instructions.
// The quote and order handlers require a successful staging PIN check at request time.
console.log('MUVE Razorpay test offer verified. Live checkout is off.');
