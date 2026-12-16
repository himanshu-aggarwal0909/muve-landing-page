(() => {
  const namespace = '/store/sensor';
  const previewSuffixes = ['.vercel.app', '.tmp.now', '.netlify.app'];
  const hostedPreview = location.protocol === 'https:' && previewSuffixes.some((suffix) => location.hostname.endsWith(suffix));
  const loopbackPreview = ['localhost', '127.0.0.1'].includes(location.hostname);
  const previewHost = hostedPreview || loopbackPreview;
  const realFetch = window.fetch.bind(window);
  const unitAmount = 399900;
  const sampleShipping = 6505;
  const recordPrefix = 'muve.checkout-preview.order.';
  const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const tokenPattern = /^[0-9a-f]{64}$/;
  const pinPattern = /^[1-9][0-9]{5}$/;
  const simulationKey = 'rzp_test_MuveSimulation';
  const demoSignature = 'a'.repeat(64);
  const price = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

  function json(status, data) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  function error(status, code) {
    return json(status, { error: { code } });
  }

  function identifiers(id) {
    const reference = id.replace(/-/g, '').slice(0, 16);
    return {
      gatewayOrder: 'order_MuveSim' + reference,
      payment: 'pay_MuveSim' + reference,
      waybill: 'SIM-' + reference.toUpperCase(),
    };
  }

  function readOrder(id) {
    return JSON.parse(localStorage.getItem(recordPrefix + id));
  }

  function saveOrder(id, order) {
    localStorage.setItem(recordPrefix + id, JSON.stringify(order));
  }

  function validQuantity(quantity) {
    return Number.isInteger(quantity) && quantity >= 1 && quantity <= 10;
  }

  function validRecipient(recipient) {
    return recipient && pinPattern.test(recipient.postal_code ?? '') &&
      /^(?:\+91|91|0)?[6-9][0-9]{9}$/.test(recipient.phone ?? '') &&
      ['name', 'address', 'city', 'state'].every((key) =>
        typeof recipient[key] === 'string' && recipient[key].trim().length > 0);
  }

  function respond(path, method, body) {
    if (path === '/offer' && method === 'GET') {
      return json(200, {
        checkout_enabled: true,
        in_stock: true,
        enabled: false,
        currency: 'inr',
        unit_amount: unitAmount,
        test_mode: true,
        shipping_quote_enabled: true,
        razorpay_test_enabled: true,
      });
    }
    if (method !== 'POST') return error(405, 'SIMULATION_METHOD_UNAVAILABLE');

    if (path === '/shipping-quote') {
      if (!pinPattern.test(body.postal_code ?? '') || !validQuantity(body.quantity)) {
        return error(422, 'SIMULATION_INVALID_QUOTE');
      }
      const serviceable = body.postal_code !== '999999';
      return json(200, { serviceable, amount: serviceable ? sampleShipping : null, currency: 'inr', test_mode: true });
    }

    if (path === '/razorpay/order') {
      const id = body.checkout_id;
      if (!uuidPattern.test(id ?? '') || !tokenPattern.test(body.receipt_token ?? '') ||
          !validQuantity(body.quantity) || !validRecipient(body.recipient)) {
        return error(422, 'SIMULATION_INVALID_ORDER');
      }
      if (body.expected_shipping_amount !== sampleShipping || body.recipient.postal_code === '999999') {
        return error(409, 'SHIPPING_QUOTE_CHANGED');
      }
      const existing = readOrder(id);
      if (existing && (existing.token !== body.receipt_token || existing.quantity !== body.quantity)) {
        return error(409, 'CHECKOUT_CONFLICT');
      }
      if (!existing) saveOrder(id, { token: body.receipt_token, quantity: body.quantity, verifiedAt: null });
      return json(200, {
        order_id: id,
        razorpay_order_id: identifiers(id).gatewayOrder,
        key_id: simulationKey,
        amount: unitAmount * body.quantity + sampleShipping,
        currency: 'INR',
        test_mode: true,
      });
    }

    if (path === '/razorpay/verify' || path === '/razorpay/status') {
      const id = body.order_id;
      if (!uuidPattern.test(id ?? '') || !tokenPattern.test(body.receipt_token ?? '')) {
        return error(422, 'SIMULATION_INVALID_RECEIPT');
      }
      const order = readOrder(id);
      if (!order || order.token !== body.receipt_token) return error(404, 'SIMULATION_ORDER_UNAVAILABLE');
      const ids = identifiers(id);
      if (path === '/razorpay/verify') {
        if (body.razorpay_order_id !== ids.gatewayOrder || body.razorpay_payment_id !== ids.payment ||
            body.razorpay_signature !== demoSignature) return error(422, 'SIMULATION_INVALID_PAYMENT');
        if (order.verifiedAt === null) {
          order.verifiedAt = Date.now();
          saveOrder(id, order);
        }
      }
      const manifested = order.verifiedAt !== null && Date.now() - order.verifiedAt >= 1000;
      return json(200, {
        status: manifested ? 'shipment_created' : order.verifiedAt === null ? 'awaiting_payment' : 'preparing_shipment',
        waybill: manifested ? ids.waybill : null,
        tracking_status: manifested ? 'manifested' : null,
        test_mode: true,
      });
    }

    return error(503, 'SIMULATION_ROUTE_UNAVAILABLE');
  }

  window.fetch = async (input, init) => {
    const destination = new URL(input instanceof Request ? input.url : input, location.href);
    if (destination.pathname !== namespace && !destination.pathname.startsWith(namespace + '/')) {
      return realFetch(input, init);
    }
    if (!previewHost || destination.origin !== location.origin) return error(403, 'SIMULATION_HOST_UNAVAILABLE');
    try {
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      const raw = method === 'POST' && input instanceof Request && init?.body == null
        ? await input.clone().text() : init?.body;
      if (typeof raw === 'string' && raw.length > 4096) return error(422, 'SIMULATION_INVALID_BODY');
      const body = JSON.parse(raw ?? '{}');
      return respond(destination.pathname.slice(namespace.length), method, body);
    } catch {
      return error(422, 'SIMULATION_REQUEST_UNAVAILABLE');
    }
  };

  if (!previewHost) return;

  const meta = document.createElement('meta');
  meta.name = 'muve-store-api-origin';
  meta.content = location.origin;
  document.head.prepend(meta);

  window.Razorpay = class SimulatedRazorpay {
    constructor(options) {
      if (options.key !== simulationKey) throw new Error('Unexpected simulation key.');
      this.options = options;
    }

    on() {}

    open() {
      const { amount, order_id: gatewayOrder } = this.options;
      const dialog = document.createElement('dialog');
      dialog.style.cssText = 'padding:1.5rem;max-width:min(30rem,calc(100% - 2rem));border:1px solid #ccc;border-radius:1rem;line-height:1.5;';
      dialog.setAttribute('aria-labelledby', 'simulated-payment-title');
      dialog.innerHTML = '<h2 id="simulated-payment-title">Simulated test payment</h2><p data-preview-amount></p><div style="display:flex;flex-wrap:wrap;gap:.5rem"><button class="button" type="button" data-demo-pay>Simulate payment</button><button class="button button-secondary" type="button" data-demo-close>Cancel</button></div>';
      dialog.querySelector('[data-preview-amount]').textContent = 'Test total ' + price.format(amount / 100);
      const dismiss = () => {
        dialog.remove();
        this.options.modal.ondismiss();
      };
      dialog.addEventListener('cancel', (event) => { event.preventDefault(); dismiss(); }, { once: true });
      dialog.querySelector('[data-demo-close]').addEventListener('click', dismiss, { once: true });
      dialog.querySelector('[data-demo-pay]').addEventListener('click', () => {
        dialog.remove();
        this.options.handler({
          razorpay_order_id: gatewayOrder,
          razorpay_payment_id: gatewayOrder.replace('order_', 'pay_'),
          razorpay_signature: demoSignature,
        });
      }, { once: true });
      document.body.append(dialog);
      dialog.showModal();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const notice = document.createElement('p');
    notice.textContent = 'Checkout simulation · Use sample delivery details.';
    notice.style.cssText = 'margin:0;padding:.65rem 1rem;background:#252327;color:#fff;text-align:center;font-size:.925rem;';
    document.body.prepend(notice);
  }, { once: true });
})();
