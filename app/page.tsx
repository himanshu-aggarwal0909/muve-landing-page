import Script from "next/script"

export default function Home() {
  return (
    <>
      <link rel="stylesheet" href="/launch/styles.css" />
      <link rel="stylesheet" href="/launch/homepage-variants.css" />
      <link rel="stylesheet" href="/launch/homepage.css" />
      <link rel="stylesheet" href="/launch/store.css" />
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#top" aria-label="MUVE home"><img src="/launch/assets/muve_wordmark.png" width="412" height="80" alt="MUVE" /></a>
          <nav aria-label="Main navigation">
            <a href="#products">Products</a>
            <a href="#muve-app">MUVE App</a>
            <a className="cart-nav" href="/cart/" data-commerce-feature="" hidden>Cart <span data-cart-count hidden>0</span></a>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="product-hero">
          <section className="shell product-intro" aria-labelledby="home-title">
            <h1 id="home-title">Smart Strength Training, Connected</h1>
            <p>Smart equipment that tracks every lift, rep, and set.</p>
          </section>
        <section className="product-carousel" id="products" aria-label="MUVE products" aria-roledescription="carousel" data-carousel>
          <div className="shell">
            <div className="product-tabs" role="tablist" aria-label="Choose a MUVE product">
              <button className="product-tab" id="tab-sensor" type="button" role="tab" aria-controls="panel-sensor" aria-selected="true" tabIndex={0} data-product-tab>
                <span>Smart Workout Sensor</span>
              </button>
              <button className="product-tab" id="tab-dumbbells" type="button" role="tab" aria-controls="panel-dumbbells" aria-selected="false" tabIndex={-1} data-product-tab>
                <span>Smart Dumbbells</span><span className="tab-status">Coming soon</span>
              </button>
              <button className="product-tab" id="tab-gym" type="button" role="tab" aria-controls="panel-gym" aria-selected="false" tabIndex={-1} data-product-tab>
                <span>Smart Gym Solutions</span><span className="tab-status">Coming soon</span>
              </button>
            </div>
          </div>
          <div className="slide-view" data-slide-view>
            <article className="product-slide slide-sensor" id="panel-sensor" role="tabpanel" aria-labelledby="tab-sensor" data-product-panel>
              <div className="slide-art"><img src="/launch/assets/sensor-cutout.webp" width="1254" height="1254" alt="Graphite MUVE Smart Workout Sensor." /></div>
              <div className="slide-copy">
                <h2>Smart Workout Sensor</h2>
                <p>Follow your reps and sets live on supported gym machines, then review your workout in the MUVE app.</p>
                <a className="product-cta" href="/smartworkoutsensor">Explore the Sensor <span aria-hidden="true">→</span></a>
              </div>
            </article>
            <article className="product-slide slide-dumbbells" id="panel-dumbbells" role="tabpanel" aria-labelledby="tab-dumbbells" data-product-panel hidden>
              <div className="slide-art"><img src="/launch/assets/muve-smart-dumbbell.png" width="262" height="276" alt="MUVE dumbbell prototype with a smart module beside the grip." /></div>
              <div className="slide-copy">
                <h2>Smart Dumbbells</h2>
                <p>Connected dumbbells designed to track your strength workouts at home.</p>
                <p className="slide-status">Coming soon</p>
              </div>
            </article>
            <article className="product-slide slide-gym" id="panel-gym" role="tabpanel" aria-labelledby="tab-gym" data-product-panel hidden>
              <div className="slide-art"><img src="/launch/assets/muve-gym-station.jpg" width="960" height="1280" alt="A lifter using a cable machine with a prototype MUVE station screen mounted in view." /></div>
              <div className="slide-copy">
                <h2>Smart Gym Solutions</h2>
                <p>Connected workout stations where gym members can tap in and log their sets.</p>
                <p className="slide-status">Coming soon</p>
              </div>
            </article>
          </div>
        </section>
        </div>

        <section className="build-story" aria-labelledby="build-title">
          <div className="shell build-story-inner">
            <h2 id="build-title">What MUVE builds.</h2>
            <div className="build-copy">
              <p>We build connected strength-training equipment and the MUVE app that brings your workouts together.</p>
              <p>Start with the Smart Workout Sensor for supported gym machines. Smart Dumbbells for the home and connected workout stations for gyms are coming soon.</p>
            </div>
          </div>
        </section>

        <section className="app-showcase" id="muve-app" aria-labelledby="app-title">
          <div className="shell">
            <div className="app-heading">
              <h2 id="app-title">Move with MUVE.</h2>
              <p>Plan your workout, follow it live, and see how it adds up.</p>
            </div>
            <div className="app-grid">
              <figure><img src="/launch/assets/muve-personalized-workouts.webp" width="780" height="1688" alt="MUVE weekly workout plan with Upper Push, Upper Pull, and Legs sessions." loading="lazy" /><figcaption><h3>Plan your workout</h3><p>Follow a personalized plan or build your own.</p></figcaption></figure>
              <figure><img src="/launch/assets/muve-live-tracking.webp" width="780" height="1688" alt="MUVE live workout screen with lat pulldown reps, logged weight, and lifting speed." /><figcaption><h3>Track it live</h3><p>See your current set and reps as you lift.</p></figcaption></figure>
              <figure><img src="/launch/assets/muve-workout-report.webp" width="780" height="1688" alt="MUVE workout report showing a saved chest press set and rep speeds." loading="lazy" /><figcaption><h3>Review your workout</h3><p>Go back through your sets and see how you lifted.</p></figcaption></figure>
              <figure><img src="/launch/assets/muve-progress-trends.webp" width="900" height="1951" alt="MUVE progress dashboard with weekly consistency, training volume, and muscle balance." /><figcaption><h3>See your progress</h3><p>Follow your consistency, volume, and muscle balance over time.</p></figcaption></figure>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="shell">
          <div className="footer-top">
            <nav aria-label="Footer navigation">
              <a href="#products">Products</a>
            <a href="#muve-app">MUVE App</a>
            </nav>
            <a href="#top">Back to top</a>
          </div>
          <img className="footer-mark" src="/launch/assets/muve-wordmark.svg" width="235" height="69" alt="MUVE by One Health Balance" loading="lazy" />
        </div>
      </footer>
      <Script src="/launch/homepage-carousel.js" strategy="afterInteractive" />
      <Script src="/launch/store.js" strategy="afterInteractive" />
    </>
  )
}
