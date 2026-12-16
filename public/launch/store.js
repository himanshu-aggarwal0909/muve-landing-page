(() => {
  const expectedAmount = 399900;
  const maxQuantity = 10;
  const cartKey = 'muve.sensor.cart';
  const testOrderKey = 'muve.sensor.test-order';
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const tokenPattern = /^[0-9a-f]{64}$/;
  const testKeyPattern = /^rzp_test_[A-Za-z0-9]{8,80}$/;
  const razorpayOrderPattern = /^order_[A-Za-z0-9]{8,64}$/;
  const testStatuses = {
    awaiting_payment: { payment: 'Awaiting test payment', shipment: 'Awaiting payment' },
    preparing_shipment: { payment: 'Test payment confirmed', shipment: 'Preparing test shipment' },
    shipment_created: { payment: 'Test payment confirmed', shipment: 'Test shipment created' },
    shipment_review: { payment: 'Test payment confirmed', shipment: 'Test shipment needs review' },
  };
  const trackingStatuses = {
    manifested: 'Shipment created', pending: 'Waiting for pickup', in_transit: 'In transit',
    out_for_delivery: 'Out for delivery', delivered: 'Delivered', returning: 'Returning',
    returned: 'Returned', cancelled: 'Cancelled', exception: 'Shipment issue', unknown: 'Status unavailable',
  };
  const checkoutApi = storeApiOrigin() + '/store/sensor';
  const priceFormat = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
  });
  const formatPrice = (minorUnits) => priceFormat.format(minorUnits / 100);
  const select = (selector) => document.querySelector(selector);
  const all = (selector) => document.querySelectorAll(selector);
  const cartPage = select('[data-cart-page]');
  const checkoutButton = select('[data-cart-checkout]');
  const checkStatusButton = select('[data-cart-check-status]');
  const shippingForm = select('[data-shipping-quote]');
  const shippingPin = select('[data-shipping-pin]');
  const shippingSubmit = select('[data-shipping-submit]');
  const shippingMessage = select('[data-shipping-message]');
  const shippingEstimate = select('[data-shipping-estimate]');
  const totalEstimate = select('[data-total-estimate]');
  const testAddress = select('[data-test-address]');
  const testAddressFields = select('[data-test-address-fields]');
  const testPay = select('[data-test-pay]');
  const testPaymentPanel = select('[data-test-payment]');
  const testReceipt = select('[data-test-receipt]');
  const testStatusButton = select('[data-test-status]');
  const testResumeButton = select('[data-test-resume]');
  const testNewButton = select('[data-test-new]');
  const params = new URLSearchParams(location.search);
  const sessionId = params.get('session_id');
  const returnedCheckoutId = params.get('checkout_id');
  let checkoutEnabled = false;
  let shippingQuoteEnabled = false;
  let razorpayTestEnabled = false;
  let shippingQuote = null;
  let testOrder = testReceipt ? readTestOrder() : null;
  let testOrderStatus = null;
  let razorpayLoader;
  let featureEnabled = false;
  let inStock = false;
  let busy = false;
  let paymentStatus = sessionId ? 'unknown' : null;
  let completedPurchase = false;

  function storeApiOrigin() {
    const configured = document.querySelector('meta[name="muve-store-api-origin"]')?.content;
    if (configured) {
      try {
        const url = new URL(configured);
        if (url.protocol === 'https:' && url.origin === configured) return url.origin;
      } catch { /* An absent or invalid override uses the default API origin. */ }
    }
    return ['localhost', '127.0.0.1'].includes(location.hostname) ? location.origin : 'https://api.onehealthbalance.com';
  }

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }

  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function readCart() {
    const saved = read(cartKey);
    if (!Number.isInteger(saved?.quantity) || saved.quantity < 1 || saved.quantity > maxQuantity) {
      return { quantity: 0, checkoutId: null };
    }
    return {
      quantity: saved.quantity,
      checkoutId: saved.checkoutId ?? null,
      testCheckoutId: saved.testCheckoutId ?? null,
    };
  }

  function readTestOrder() {
    const order = read(testOrderKey);
    if (!uuid.test(order?.checkoutId ?? '') || !tokenPattern.test(order?.receiptToken ?? '')) return null;
    if (!order.orderId) return { checkoutId: order.checkoutId, receiptToken: order.receiptToken };
    if (!uuid.test(order.orderId) || !razorpayOrderPattern.test(order.razorpayOrderId ?? '') ||
      !testKeyPattern.test(order.key ?? '') || !Number.isSafeInteger(order.amount) || order.amount < expectedAmount) {
      return null;
    }
    return order;
  }

  function showMessage(text) {
    const message = select('[data-cart-message]') || select('[data-sensor-message]');
    if (message) {
      message.hidden = !text;
      message.textContent = text;
    }
  }

  function showShippingMessage(message, state = '') {
    shippingMessage.textContent = message;
    shippingMessage.dataset.state = state;
  }

  function resetShippingQuote() {
    shippingQuote = null;
    shippingPin.removeAttribute('aria-invalid');
    showShippingMessage('');
  }

  function renderShippingQuote(quantity) {
    if (!shippingForm) return;
    if (shippingQuote && (!shippingQuoteEnabled || !inStock ||
      shippingQuote.quantity !== quantity || shippingQuote.postalCode !== shippingPin.value.trim())) {
      resetShippingQuote();
    }
    const locked = Boolean(testOrder?.orderId);
    shippingForm.hidden = !shippingQuoteEnabled || locked;
    shippingSubmit.disabled = !inStock || quantity === 0 || busy || locked || shippingQuote?.pending === true;
    select('[data-stripe-shipping-note]').hidden = shippingQuoteEnabled;
    select('[data-shipping-checkout-note]').hidden = !shippingQuoteEnabled || razorpayTestEnabled || locked;
    if (shippingEstimate && totalEstimate) {
      const quote = shippingQuote?.estimate;
      shippingEstimate.parentElement.hidden = !quote;
      totalEstimate.parentElement.hidden = !quote;
      const label = select('[data-shipping-estimate-label]');
      if (label) label.textContent = shippingQuote?.testMode ? 'Sample shipping' : 'Estimated shipping';
      shippingEstimate.textContent = quote ? quote.shipping : '';
      totalEstimate.textContent = quote ? quote.total : '';
    }
  }

  function renderTestCheckout(quantity) {
    if (!testAddress || !testReceipt) return;
    const orderStarted = Boolean(testOrder?.orderId);
    const canEnterAddress = razorpayTestEnabled && !orderStarted && !sessionId;
    testAddress.hidden = !canEnterAddress;
    testPaymentPanel.hidden = !canEnterAddress;
    testAddressFields.disabled = busy || !inStock;
    testPay.disabled = !canEnterAddress || !inStock || !quantity || busy ||
      !shippingQuote?.estimate || shippingQuote.testMode !== true;
    testReceipt.hidden = !orderStarted;
    if (!orderStarted) return;

    const status = testOrderStatus && testStatuses[testOrderStatus.status];
    select('[data-test-reference]').textContent = testOrder.orderId;
    select('[data-test-total]').textContent = formatPrice(testOrder.amount);
    select('[data-test-payment-status]').textContent = status?.payment ?? 'Checking test payment';
    select('[data-test-shipment-status]').textContent = trackingStatuses[testOrderStatus?.tracking_status] ??
      status?.shipment ?? 'Awaiting status';
    const waybill = select('[data-test-waybill]');
    waybill.textContent = testOrderStatus?.waybill ?? '';
    waybill.parentElement.hidden = !waybill.textContent;
    testStatusButton.disabled = busy;
    testResumeButton.hidden = !razorpayTestEnabled || !inStock || testOrder.submitted ||
      testOrderStatus?.status !== 'awaiting_payment';
    testResumeButton.disabled = busy;
    if (testNewButton) {
      testNewButton.hidden = !razorpayTestEnabled || !inStock ||
        !['shipment_created', 'shipment_review'].includes(testOrderStatus?.status);
      testNewButton.disabled = busy;
    }
  }

  function render() {
    const { quantity } = readCart();
    for (const count of all('[data-cart-count]')) {
      count.textContent = String(quantity);
      count.hidden = quantity === 0;
    }
    for (const control of all('[data-commerce-feature]')) control.hidden = !featureEnabled;
    for (const price of all('[data-sensor-price]')) price.textContent = formatPrice(expectedAmount);
    for (const stock of all('[data-sensor-stock]')) {
      stock.textContent = inStock ? 'In stock' : 'Out of stock';
      stock.dataset.inStock = String(inStock);
    }
    for (const button of all('[data-add-sensor]')) button.disabled = !featureEnabled || !inStock;
    if (!cartPage) return;

    const orderStarted = Boolean(testOrder?.orderId);
    const mutable = !busy && !orderStarted;
    select('[data-cart-empty]').hidden = !featureEnabled || quantity > 0 || completedPurchase || orderStarted;
    select('[data-cart-filled]').hidden = !featureEnabled || quantity === 0 || orderStarted;
    select('[data-cart-quantity]').textContent = String(quantity);
    select('[data-cart-subtotal]').textContent = formatPrice(expectedAmount * quantity);
    select('[data-cart-minus]').disabled = quantity <= 1 || !mutable;
    select('[data-cart-plus]').disabled = !inStock || quantity >= maxQuantity || !mutable;
    select('[data-cart-remove]').disabled = !mutable;
    checkoutButton.hidden = shippingQuoteEnabled;
    checkoutButton.disabled = !checkoutEnabled || quantity === 0 || !mutable || Boolean(paymentStatus);
    renderShippingQuote(quantity);
    renderTestCheckout(quantity);
    checkStatusButton.hidden = !sessionId || paymentStatus === null || paymentStatus === 'paid';
    checkStatusButton.disabled = busy;
  }

  function setQuantity(quantity) {
    const next = Math.max(0, Math.min(maxQuantity, quantity));
    try {
      if (next !== readCart().quantity) save(cartKey, { quantity: next, checkoutId: null });
      render();
      return true;
    } catch {
      showMessage('Allow site storage in your browser to save your cart.');
      return false;
    }
  }

  async function request(path, body) {
    const response = await fetch(checkoutApi + path, {
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(10000),
      ...(body ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      } : {}),
    });
    if (!response.ok) {
      const error = new Error('The store service could not complete the request.');
      error.status = response.status;
      if (response.status === 409 || response.status === 422) {
        const payload = await response.json().catch(() => null);
        error.code = payload?.error?.code;
      }
      throw error;
    }
    return response.json();
  }

  for (const button of all('[data-add-sensor]')) {
    button.addEventListener('click', () => {
      if (featureEnabled && inStock && setQuantity(readCart().quantity + 1)) location.assign('/cart/');
    });
  }

  async function checkShipping(event) {
    event.preventDefault();
    if (!shippingQuoteEnabled || !inStock || shippingSubmit.disabled) return;
    const { quantity } = readCart();
    const postalCode = shippingPin.value.trim();
    if (!quantity) return;
    if (!/^[1-9][0-9]{5}$/.test(postalCode)) {
      resetShippingQuote();
      renderShippingQuote(quantity);
      shippingPin.setAttribute('aria-invalid', 'true');
      showShippingMessage('Enter a valid 6-digit India PIN code.', 'error');
      shippingPin.focus();
      return;
    }

    shippingPin.removeAttribute('aria-invalid');
    const quote = { quantity, postalCode, pending: true };
    shippingQuote = quote;
    const isCurrent = () => shippingQuote === quote && shippingQuoteEnabled && inStock &&
      readCart().quantity === quantity && shippingPin.value.trim() === postalCode;
    showShippingMessage('Checking shipping…');
    render();
    try {
      const result = await request('/shipping-quote', { postal_code: postalCode, quantity });
      if (!isCurrent()) return;
      if (result?.currency !== 'inr' || typeof result.serviceable !== 'boolean' ||
        (result.amount !== null && (!Number.isSafeInteger(result.amount) || result.amount < 0))) {
        throw new Error('Unexpected shipping estimate.');
      }
      if (!result.serviceable) {
        showShippingMessage('Delivery is unavailable for this PIN code.', 'error');
      } else if (result.amount === null) {
        showShippingMessage('Delivery is available. A shipping estimate is currently unavailable.');
      } else {
        const total = expectedAmount * quantity + result.amount;
        if (!Number.isSafeInteger(total)) throw new Error('Unexpected estimated total.');
        quote.testMode = result.test_mode === true;
        quote.shippingAmount = result.amount;
        quote.amount = total;
        quote.estimate = { shipping: formatPrice(result.amount), total: formatPrice(total) };
        showShippingMessage(
          'Estimated shipping is ' + quote.estimate.shipping + '. Estimated total is ' + quote.estimate.total + '.',
          shippingEstimate && totalEstimate ? 'announced' : '',
        );
      }
    } catch (error) {
      if (!isCurrent()) return;
      let message = 'Could not check shipping. Please try again.';
      if (error.code === 'SENSOR_SHIPPING_QUANTITY_UNAVAILABLE') {
        message = 'Shipping rates are unavailable for this quantity.';
      } else if (error.status === 503) {
        message = 'Shipping estimates are temporarily unavailable. Please try again.';
      }
      showShippingMessage(message, 'error');
    } finally {
      if (shippingQuote === quote) {
        quote.pending = false;
        render();
      }
    }
  }

  function loadRazorpay() {
    if (typeof window.Razorpay === 'function') return Promise.resolve(window.Razorpay);
    if (razorpayLoader) return razorpayLoader;
    razorpayLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      const fail = () => {
        clearTimeout(timeout);
        script.remove();
        reject(new Error('Razorpay Checkout could not load.'));
      };
      const timeout = setTimeout(fail, 12000);
      script.addEventListener('load', () => {
        if (typeof window.Razorpay !== 'function') {
          fail();
          return;
        }
        clearTimeout(timeout);
        resolve(window.Razorpay);
      }, { once: true });
      script.addEventListener('error', fail, { once: true });
      document.head.append(script);
    }).catch((error) => {
      razorpayLoader = null;
      throw error;
    });
    return razorpayLoader;
  }

  function acceptTestOrderStatus(result) {
    if (result?.test_mode !== true || !Object.hasOwn(testStatuses, result.status)) {
      throw new Error('Unexpected test order status.');
    }
    testOrderStatus = result;
    if (result.status !== 'awaiting_payment') {
      completedPurchase = true;
      try {
        if (readCart().testCheckoutId === testOrder.checkoutId) {
          save(cartKey, { quantity: 0, checkoutId: null });
        }
      } catch { /* A verified test order is valid even without a cart update. */ }
    }
    render();
  }

  function fetchTestOrderStatus(order = testOrder) {
    return request('/razorpay/status', { order_id: order.orderId, receipt_token: order.receiptToken });
  }

  async function pollTestOrder() {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (testOrderStatus?.status !== 'preparing_shipment' &&
        !(testOrder.submitted && testOrderStatus?.status === 'awaiting_payment')) return;
      await new Promise((resolve) => setTimeout(resolve, 1400));
      acceptTestOrderStatus(await fetchTestOrderStatus());
    }
  }

  async function refreshTestOrder() {
    if (busy || !testOrder?.orderId) return;
    busy = true;
    render();
    showMessage('Checking your test order…');
    try {
      acceptTestOrderStatus(await fetchTestOrderStatus());
      await pollTestOrder();
      showMessage('');
    } catch {
      showMessage('Test order status is unavailable. Try refreshing it again.');
    } finally {
      busy = false;
      render();
    }
  }

  async function verifyTestPayment(result) {
    const order = testOrder;
    order.submitted = true;
    try { save(testOrderKey, order); }
    catch { /* Keep the in-memory payment state if browser storage changed. */ }
    showMessage('Verifying your Razorpay test payment…');
    try {
      if (result?.razorpay_order_id !== order.razorpayOrderId ||
        !/^pay_[A-Za-z0-9]{8,64}$/.test(result?.razorpay_payment_id ?? '') ||
        !tokenPattern.test(result?.razorpay_signature ?? '')) {
        throw new Error('Unexpected Razorpay payment confirmation.');
      }
      acceptTestOrderStatus(await request('/razorpay/verify', {
        order_id: order.orderId,
        receipt_token: order.receiptToken,
        razorpay_order_id: result.razorpay_order_id,
        razorpay_payment_id: result.razorpay_payment_id,
        razorpay_signature: result.razorpay_signature,
      }));
      await pollTestOrder();
      showMessage('');
    } catch {
      showMessage('Test payment verification is unavailable. Refresh your test order status.');
    } finally {
      busy = false;
      render();
    }
  }

  async function showRazorpayCheckout(recipient) {
    const order = testOrder;
    const Razorpay = await loadRazorpay();
    if (!razorpayTestEnabled || testOrder !== order || !testKeyPattern.test(order.key)) {
      throw new Error('Razorpay test checkout is not available.');
    }
    let resolved = false;
    let paymentFailed = false;
    const modal = new Razorpay({
      key: order.key,
      order_id: order.razorpayOrderId,
      amount: order.amount,
      currency: 'INR',
      name: 'MUVE',
      description: 'Smart Workout Sensor test order',
      theme: { color: '#202020' },
      retry: { enabled: false },
      ...(recipient ? { prefill: { name: recipient.name, contact: recipient.phone } } : {}),
      handler: (result) => {
        if (resolved) return;
        resolved = true;
        void verifyTestPayment(result);
      },
      modal: {
        ondismiss: () => {
          if (resolved) return;
          resolved = true;
          busy = false;
          render();
          showMessage(paymentFailed
            ? 'The test payment failed. You can resume the same test order.'
            : 'Test checkout was closed. You can resume the same test order.');
        },
      },
    });
    modal.on('payment.failed', () => { paymentFailed = true; });
    modal.open();
  }

  function readRecipient(postalCode) {
    const fields = new FormData(testAddress);
    const recipient = { postal_code: postalCode };
    for (const key of ['name', 'address', 'city', 'state', 'phone']) {
      recipient[key] = String(fields.get(key) ?? '').trim();
      if (!recipient[key]) {
        const input = testAddress.elements.namedItem(key);
        input.setCustomValidity('Fill in this field.');
        input.reportValidity();
        return null;
      }
    }
    recipient.phone = recipient.phone.replace(/[ ()-]/g, '').replace(/^(?:\+91|91|0)(?=[6-9][0-9]{9}$)/, '');
    if (!/^[6-9][0-9]{9}$/.test(recipient.phone)) {
      const phone = testAddress.elements.namedItem('phone');
      phone.setCustomValidity('Enter a 10-digit Indian mobile number.');
      phone.reportValidity();
      return null;
    }
    return recipient;
  }

  async function startTestOrder(event) {
    event.preventDefault();
    const quote = shippingQuote;
    if (testPay.disabled || busy || sessionId || testOrder?.orderId || !razorpayTestEnabled ||
      !inStock || !quote?.estimate || quote.testMode !== true) return;
    const cart = readCart();
    if (cart.quantity !== quote.quantity || shippingPin.value.trim() !== quote.postalCode) {
      resetShippingQuote();
      render();
      return;
    }
    const savedOrder = readTestOrder();
    if (savedOrder?.orderId) {
      testOrder = savedOrder;
      render();
      await refreshTestOrder();
      return;
    }
    const recipient = readRecipient(quote.postalCode);
    if (!recipient) return;

    busy = true;
    render();
    showMessage('Preparing your Razorpay test order…');
    let opened = false;
    try {
      const draft = savedOrder ?? testOrder ?? {
        checkoutId: crypto.randomUUID(),
        receiptToken: Array.from(crypto.getRandomValues(new Uint8Array(32)),
          (byte) => byte.toString(16).padStart(2, '0')).join(''),
      };
      save(testOrderKey, draft);
      testOrder = draft;
      save(cartKey, { ...cart, testCheckoutId: draft.checkoutId });
      const result = await request('/razorpay/order', {
        checkout_id: draft.checkoutId,
        receipt_token: draft.receiptToken,
        quantity: quote.quantity,
        expected_shipping_amount: quote.shippingAmount,
        recipient,
      });
      if (result?.test_mode !== true || result.order_id !== draft.checkoutId ||
        !razorpayOrderPattern.test(result.razorpay_order_id ?? '') ||
        !testKeyPattern.test(result.key_id ?? '') || result.currency !== 'INR' ||
        result.amount !== quote.amount) {
        throw new Error('The Razorpay test order does not match the quoted total.');
      }
      testOrder = {
        ...draft,
        orderId: result.order_id,
        razorpayOrderId: result.razorpay_order_id,
        key: result.key_id,
        amount: result.amount,
      };
      save(testOrderKey, testOrder);
      acceptTestOrderStatus({ status: 'awaiting_payment', test_mode: true });
      await showRazorpayCheckout(recipient);
      opened = true;
      showMessage('');
    } catch (error) {
      if (error.code === 'SHIPPING_QUOTE_CHANGED') {
        resetShippingQuote();
        testOrder = null;
        try { save(testOrderKey, null); }
        catch { /* The customer can still refresh the displayed rate. */ }
        showMessage('Shipping changed. Check your delivery PIN code again.');
      } else if (error.code === 'CHECKOUT_CONFLICT' && !testOrder?.orderId) {
        testOrder = null;
        try { save(testOrderKey, null); }
        catch { /* Preserve the retry message when storage is unavailable. */ }
        showMessage('That test checkout attempt ended. Continue to test payment to try again.');
      } else if (testOrder?.orderId) {
        showMessage('Razorpay could not open. Resume the saved test order to retry.');
      } else {
        showMessage('Could not prepare a test order. Check your details and try again.');
      }
    } finally {
      if (!opened) {
        busy = false;
        render();
      }
    }
  }

  async function resumeTestOrder() {
    if (busy || !inStock || !razorpayTestEnabled || !testOrder?.orderId || testOrder.submitted) return;
    busy = true;
    render();
    let opened = false;
    try {
      acceptTestOrderStatus(await fetchTestOrderStatus());
      if (testOrderStatus.status !== 'awaiting_payment') return;
      await showRazorpayCheckout();
      opened = true;
      showMessage('');
    } catch {
      showMessage('Could not resume the test order. Try refreshing its status.');
    } finally {
      if (!opened) {
        busy = false;
        render();
      }
    }
  }

  async function openCheckout() {
    if (!checkoutEnabled || shippingQuoteEnabled || checkoutButton.disabled) return;
    busy = true;
    render();
    showMessage('Opening Stripe Checkout…');
    let redirected = false;
    try {
      const cart = readCart();
      const checkoutId = cart.checkoutId || crypto.randomUUID();
      save(cartKey, { ...cart, checkoutId });
      const data = await request('/checkout', { quantity: cart.quantity, checkout_id: checkoutId });
      const url = new URL(data.checkout_url);
      if (url.origin !== 'https://checkout.stripe.com') throw new Error('Unexpected checkout destination.');
      location.assign(url.href);
      redirected = true;
    } catch (error) {
      if (error.code === 'CHECKOUT_CONFLICT') {
        const cart = readCart();
        try { save(cartKey, { ...cart, checkoutId: null }); }
        catch { /* Show the checkout error even if browser storage is unavailable. */ }
      }
      showMessage('Checkout could not open. Your cart is saved. Please try again.');
    } finally {
      if (!redirected) {
        busy = false;
        render();
      }
    }
  }

  async function verifyPayment() {
    if (!returnedCheckoutId) {
      showMessage('Check your Stripe receipt for the payment status.');
      checkStatusButton.disabled = true;
      return;
    }
    busy = true;
    render();
    showMessage('Checking your payment with Stripe…');
    try {
      const result = await request('/checkout-status', {
        session_id: sessionId,
        checkout_id: returnedCheckoutId,
      });
      if (result.status === 'paid') {
        paymentStatus = 'paid';
        completedPurchase = true;
        try {
          if (readCart().checkoutId === returnedCheckoutId) {
            save(cartKey, { quantity: 0, checkoutId: null });
          }
        } catch { /* The server-confirmed payment is independent of browser storage. */ }
        showMessage('Payment confirmed.');
      } else if (result.status === 'expired') {
        paymentStatus = null;
        const cart = readCart();
        if (cart.checkoutId === returnedCheckoutId) save(cartKey, { ...cart, checkoutId: null });
        showMessage('This checkout expired. Your cart is ready for a new checkout.');
      } else {
        paymentStatus = 'pending';
        showMessage('Payment is still pending. Check the status before starting another checkout.');
      }
    } catch {
      showMessage('Payment status is temporarily unavailable. Check again or look for your Stripe receipt.');
    } finally {
      busy = false;
      render();
    }
  }

  if (cartPage) {
    select('[data-cart-minus]').addEventListener('click', () => setQuantity(readCart().quantity - 1));
    select('[data-cart-plus]').addEventListener('click', () => setQuantity(readCart().quantity + 1));
    select('[data-cart-remove]').addEventListener('click', () => setQuantity(0));
    checkoutButton.addEventListener('click', openCheckout);
    checkStatusButton.addEventListener('click', verifyPayment);
    if (testAddress && testReceipt) {
      testAddress.addEventListener('submit', startTestOrder);
      testAddress.addEventListener('input', (event) => event.target.setCustomValidity?.(''));
      testStatusButton.addEventListener('click', refreshTestOrder);
      testResumeButton.addEventListener('click', resumeTestOrder);
      testNewButton?.addEventListener('click', () => {
        if (busy || testNewButton.hidden) return;
        try { save(testOrderKey, null); }
        catch {
          showMessage('Allow site storage to start another test order.');
          return;
        }
        testOrder = null;
        testOrderStatus = null;
        completedPurchase = false;
        testAddress.reset();
        shippingPin.value = '';
        resetShippingQuote();
        setQuantity(1);
        showMessage('');
      });
    }
    if (shippingForm) {
      shippingForm.addEventListener('submit', checkShipping);
      shippingPin.addEventListener('input', () => {
        resetShippingQuote();
        render();
      });
    }
    if (sessionId) verifyPayment();
    else if (testOrder?.orderId) refreshTestOrder();
  }

  request('/offer').then((offer) => {
    featureEnabled = offer.checkout_enabled === true;
    shippingQuoteEnabled = featureEnabled && offer.shipping_quote_enabled === true;
    razorpayTestEnabled = shippingQuoteEnabled && offer.razorpay_test_enabled === true;
    inStock = offer.in_stock === true;
    checkoutEnabled = featureEnabled && !shippingQuoteEnabled && inStock &&
      offer.enabled === true && offer.currency === 'inr' && offer.unit_amount === expectedAmount;
    if (!cartPage) return;
    if (checkoutEnabled && offer.test_mode) checkoutButton.textContent = 'Continue to test checkout';
    if (sessionId || testOrder?.orderId) return;
    if (!featureEnabled) showMessage('The Sensor store is currently closed.');
    else if (!inStock) showMessage('The Smart Workout Sensor is out of stock.');
    else if (!shippingQuoteEnabled && !checkoutEnabled && readCart().quantity) {
      showMessage('Checkout is currently unavailable.');
    }
    else if (params.get('checkout') === 'canceled') showMessage('Checkout was canceled. Your cart is saved.');
  }).catch(() => {
    if (cartPage && !sessionId) showMessage('Checkout is currently unavailable.');
  }).finally(render);

  window.addEventListener('storage', (event) => { if (event.key === cartKey) render(); });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      busy = false;
      render();
    }
  });
  render();
})();
