# Sensor storefront

The GitHub Pages export serves the homepage at `/`, the Sensor at `/smartworkoutsensor`, and the cart at `/cart/`. The Smart Workout Sensor costs ₹3,999 after the 19% launch discount. The storefront shows shipping estimates for Indian PIN codes when carrier quoting is enabled.

## Run Razorpay and Delhivery in test mode

1. Sign into the [Razorpay Dashboard](https://dashboard.razorpay.com/). In Test Mode, use the saved test key or generate one under Account & Settings → API Keys. Put the Key Secret in the staging API secret store. Checkout receives only the test Key ID. [Razorpay test keys](https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/)
2. Set up [Delhivery One](https://one.delhivery.com/). Ask the Delhivery account contact for a staging token and the staging warehouse registered to it. Save the staging account name, exact warehouse name, pickup PIN, GSTIN/HSN accepted by the staging account, and packed weight and dimensions for each supported quantity. The API Playground uses its own test account. [Delhivery onboarding](https://help.delhivery.com/docs/start-your-shipping-journey-with-delhivery-one) · [Delhivery B2C FAQ](https://one.delhivery.com/developer-portal/document/b2c/detail/faq)
3. Configure the staging One Health Balance API with its `env.example` and the reviewed `0044_sensor_store_test_orders.sql` migration. Point `SENSOR_STORE_SITE_ORIGIN` at the exact browser origin. Keep test orders and provider credentials on staging. Set a clearly labeled sample shipping amount in paise because Delhivery staging provides serviceability and shipment tests without a real rate card.
4. In Razorpay Test Mode, register `https://<staging-api>/store/sensor/razorpay/webhook` with a separate webhook secret. Subscribe to `payment.captured` or `order.paid`. The webhook URL needs to be publicly reachable over HTTPS. [Razorpay webhooks](https://razorpay.com/docs/webhooks/setup-edit-payments/)
5. On the test cart, use controlled test recipient details and the merchant staging PINs. Check shipping, complete a simulated Razorpay payment, and confirm the receipt shows the Delhivery staging waybill. Refresh the receipt to look up its current carrier status. [Razorpay Standard Checkout test steps](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)

`SENSOR_CHECKOUT_ENABLED` controls store visibility and new checkout sessions. `SENSOR_STORE_IN_STOCK` controls availability independently. `SENSOR_RAZORPAY_TEST_ENABLED` selects the Razorpay sandbox and its sample shipping in place of the legacy Stripe test flow. The sandbox requires `rzp_test_` keys and Delhivery's staging endpoint. Live checkout has no code path.

Captured payments are checked against the stored INR total. The API claims the paid order once, creates the staging shipment, and persists the waybill. An uncertain carrier response is reconciled by looking up the original order reference. It stays in review if the carrier cannot confirm the outcome.

## Storefront hosting

The commercial storefront can be deployed to Vercel Pro from this GitHub repository. Use a stable preview hostname tied to the staging API before moving the `muve.onehealthbalance.com` DNS record. The production site defaults to `https://api.onehealthbalance.com`. For a staging storefront, set the `muve-store-api-origin` meta tag to the staging API's HTTPS origin in the served Sensor and cart pages. The loopback storefront uses same-origin requests so it can be served beside a mocked or staging API.

The API continues to own payment verification, test orders, provider secrets, and fulfillment. GitHub Pages restricts e-commerce hosting, and Vercel's commercial storefront uses Pro. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [Vercel Preview environments](https://vercel.com/docs/deployments/environments) · [Vercel commercial usage](https://vercel.com/docs/limits/fair-use-guidelines)

## Vercel checkout simulation

Use the `codex/vercel-checkout-preview` branch on a dedicated Vercel project. Keep the existing GitHub Pages workflow and custom domain in place. Vercel should serve the generated preview URL and use this branch's `vercel.json`.

Set `MUVE_PREVIEW_CHECKOUT=simulate` only in the Preview environment for this branch. The build requires the Vercel system variables `VERCEL_ENV=preview` and `VERCEL_GIT_COMMIT_REF=codex/vercel-checkout-preview`. Builds directed to Vercel Production stop before generating output.

Open the Sensor page, add it to the cart, and use a sample address and a sample six-digit India PIN code such as 560001. Select **Simulate payment** to see the receipt and simulated waybill. This preview stores test order references and state locally in the browser. Payment, shipping, and tracking are simulated and use no provider credentials. The server-backed test flow described above requires the separate staging API and merchant test accounts.
