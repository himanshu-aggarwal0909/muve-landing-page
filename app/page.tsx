import AppGallery from "./app-gallery"
import { Header, ProductCarousel } from "./products"
import Script from "next/script"
import "./home.css"
import "./lineup.css"

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">
          <span className="headline-line">Smart fitness.</span>{" "}
          <span className="headline-line">Made personal.</span>
        </h1>
        <div className="hero-description">
          <p>MUVE’s smart equipment and sensors automatically track your workouts.</p>
          <p>Follow a <span>hyper-personalized</span> plan, watch your reps update live, and see how your training adds up in the MUVE app.</p>
        </div>
        <a className="action" href="/smartworkoutsensor/">Explore the sensor
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M2.8 12H21m-7.2-7.2L21 12l-7.2 7.2" />
          </svg>
        </a>
      </div>
      <div className="collage">
        <div className="strip first">
          <figure className="hero-exercise">
            {/* Stock footage cover by Anil Sharma, Pexels 36871349. Rep counter is illustrative. */}
            <img
              src="/launch/assets/hero/exercise.webp"
              alt="A lifter using a seated lat pulldown machine with a visible weight stack"
              width="900"
              height="1600"
              fetchPriority="high"
            />
            <figcaption className="hero-live" aria-label="Sensor tracking example, 4 of 15 reps">
              <span className="hero-metric-label">Sensor tracking</span>
              <span className="hero-live-count"><strong>4</strong><span> / 15 reps</span></span>
            </figcaption>
          </figure>
          <figure className="hero-dumbbells">
            <img
              src="/launch/assets/dumbbell-mount-collar.webp"
              alt="The textured steel grip and collar of a hex dumbbell"
              width="1448"
              height="1086"
            />
            <figcaption>
              <span className="hero-dumbbells-title">Smart Dumbbells</span>
              <span className="hero-dumbbells-status">Coming soon</span>
            </figcaption>
          </figure>
        </div>
        <div className="strip second">
          <figure className="hero-device">
            <img src="/launch/assets/hero/sensor.webp" alt="The graphite MUVE Smart Workout Sensor" width="640" height="508" />
            <figcaption>MUVE Sensor</figcaption>
          </figure>
          <div className="hero-data-card hero-saved-set">
            <p className="hero-metric-label">Auto-logged set</p>
            <p className="hero-metric-name">Lat pulldown</p>
            <div className="hero-metric-pair">
              <span><strong>4</strong> reps</span>
              <span><strong>40</strong> kg</span>
            </div>
          </div>
          <figure className="hero-plan">
            <img src="/launch/assets/hero/workout-plan.webp" alt="MUVE training plan displayed on a phone" width="720" height="720" />
            <figcaption>
              <span className="hero-metric-label">Personalized plan</span>
              <span className="hero-metric-name">Upper Pull</span>
            </figcaption>
          </figure>
        </div>
        <div className="strip third">
          <figure className="hero-data-card hero-rep-speed">
            <figcaption>
              <p className="hero-metric-label">Rep speed</p>
              <p className="hero-metric-name">Chest press</p>
              <p className="hero-metric-detail">20 kg · 4 reps</p>
            </figcaption>
            <div className="hero-speed-chart" role="img" aria-label="Rep speeds in meters per second: 0.50, 0.50, 0.30, 0.50">
              <span /><span /><span /><span />
            </div>
          </figure>
          <figure className="hero-data-card hero-trends">
            <figcaption>
              <p className="hero-metric-label">Training trends</p>
              <p className="hero-week-total"><strong>4 / 5</strong> workouts</p>
            </figcaption>
            <div className="hero-heatmap">
              <img src="/launch/assets/hero/training-trends.webp" alt="Six weeks of training consistency" width="720" height="696" />
            </div>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <link rel="stylesheet" href="/launch/access.css" />
      <link rel="stylesheet" href="/launch/footer.css" />
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <ProductCarousel />
        <AppGallery />
      </main>
      <footer className="muve-footer">
        <div className="footer-top">
          <nav aria-label="Footer navigation">
            <a href="#products">Products</a>
            <a href="#muve-app">MUVE App</a>
            <a href="mailto:admin@onehealthbalance.com">Contact</a>
          </nav>
          <a href="#top">Back to top ↑</a>
        </div>
        <img className="footer-mark" src="/launch/assets/muve-wordmark.svg" width="235" height="69" alt="MUVE by One Health Balance" loading="lazy" />
      </footer>
      <Script src="/launch/access.js" strategy="afterInteractive" />
    </>
  )
}
