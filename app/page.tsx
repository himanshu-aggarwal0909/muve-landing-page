import { Header, ProductCarousel } from "./products"
import Script from "next/script"
import LiveSet from "./live-set"
import "./home.css"
import "./lineup.css"

const screens = [
  { title: "Live tracking", image: "muve-live-tracking", alt: "Lat pulldown at 40 kg, showing 8 of 12 reps and the speed of each rep." },
  { title: "Personalized workouts", image: "muve-personalized-workouts", alt: "MUVE weekly plan with Upper Push, Upper Pull, Legs and rest days." },
  { title: "Workout reports", image: "muve-workout-report", alt: "Workout report with a saved chest press set and individual rep speeds." },
  { title: "Progress trends", image: "muve-progress-trends", alt: "Weekly training history, volume and muscle balance in MUVE." },
]

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">
          <span className="headline-line">Your fitness,</span>{" "}
          <span className="headline-line">in sync.</span>
        </h1>
        <p>Smart equipment and one app to plan, train and track your progress.</p>
        <a className="action" href="/smartworkoutsensor/">Explore the sensor
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M2.8 12H21m-7.2-7.2L21 12l-7.2 7.2" />
          </svg>
        </a>
      </div>
      <div className="collage">
        <div className="strip first">
          <div className="pull photo" aria-hidden="true" />
          <figure className="pin">
            <img src="/launch/assets/weight-stack-pin.webp" alt="The Smart Workout Sensor mounted on a weight stack pin." width="1448" height="1086" />
          </figure>
        </div>
        <div className="strip second">
          <div className="grip photo" aria-hidden="true" />
          <LiveSet />
          <figure className="plan">
            <div className="hand">
              <img src="/launch/assets/phone.webp" width="800" height="800" alt="" />
              <div className="display">
                <img src="/launch/assets/muve-home.webp" width="780" height="1688" alt="The MUVE app showing sets and time under tension during an upper pull workout." />
              </div>
            </div>
          </figure>
        </div>
        <div className="strip third">
          <div className="rest photo" aria-hidden="true" />
          <figure className="metric progress">
            <figcaption>Weekly progress</figcaption>
            <div className="stat"><strong>4</strong><span>/ 5 workouts</span></div>
            <div className="chart">
              <img src="/launch/assets/muve-progress-trends.webp" alt="Six weeks of training consistency in MUVE." width="900" height="1951" />
            </div>
          </figure>
        </div>
      </div>
    </section>
  )
}

function AppGallery() {
  return (
    <section className="walkthrough" id="muve-app" aria-labelledby="app-title">
      <h2 id="app-title">
        <span className="app-kicker">One connected app</span>
        Move with MUVE.
      </h2>
      <div className="app-gallery" role="group" aria-label="MUVE app screens" tabIndex={0}>
        {screens.map(({ title, image, alt }) => (
          <figure key={image}>
            <figcaption>{title}</figcaption>
            <div className="app-device">
              <img loading="lazy" src={"/launch/assets/" + image + ".webp"} alt={alt} />
            </div>
          </figure>
        ))}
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
