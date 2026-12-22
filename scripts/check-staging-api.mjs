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
const quote = await check('shipping-quote', { postal_code: '560001', quantity: 1 });
if (quote.test_mode !== true || quote.serviceable !== true || quote.currency !== 'inr' ||
    !Number.isSafeInteger(quote.amount) || quote.amount < 0) {
  throw new Error('The simulated shipping check failed.');
}
console.log('MUVE test offer OK. Live checkout off. Sample shipping INR ' + quote.amount / 100);
