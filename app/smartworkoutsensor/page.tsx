import AppHeading from "../app-heading"
import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { Header } from "../products"

export const metadata: Metadata = {
  title: "Smart Workout Sensor | MUVE",
  description: "Track your training and see your progress with the Smart Workout Sensor and the MUVE app.",
  alternates: { canonical: "https://muve.onehealthbalance.com/smartworkoutsensor/" },
}

export const viewport: Viewport = { themeColor: "#ffffff" }

export default function SmartWorkoutSensor() {
  return (
    <>
      <link rel="stylesheet" href="/smartworkoutsensor/styles.css" />
      <link rel="stylesheet" href="/launch/access.css" />
      <link rel="stylesheet" href="/launch/footer.css" />
      <a className="skip-link" href="#main">Skip to content</a>
      <Header onSensor />
      <main id="main" tabIndex={-1}>
        <section className="hero" id="sensor" data-hero="" aria-labelledby="sensor-title">
          <div className="shell hero-layout">
            <div className="hero-copy">
              <h1 id="sensor-title">Smart Workout Sensor</h1>
              <p className="tagline">Your Every Workout Tracked</p>
              <p className="intro">Plan your training, follow your sets live, and see your progress.</p>
              <div className="sensor-actions">
                <div data-launch="sensor"></div>
                <a className="cta" href="#the-lift">See how it mounts</a>
              </div>
            </div>

            <div className="hero-track" data-feature-track="">
              <div className="hero-art" data-feature-stage="">
                <img className="sensor-cutout" src="/launch/assets/sensor-cutout.webp" width="1254" height="1254" alt="Graphite Smart Workout Sensor concept" fetchPriority="high" />
                <div className="feature-carousel" data-feature-carousel="" role="group" aria-label="Workout features">
                  <div className="feature-stack">
                    <button className="feature-option" type="button" data-feature="" data-position="0" aria-pressed="true" aria-labelledby="feature-reps" aria-describedby="example-reps">
                      <span className="feature-title" id="feature-reps" data-feature-title="">Live reps</span>
                      <span className="feature-visual">
                        <img id="example-reps" src="/launch/assets/live-reps.png" width="512" height="288" alt="4 of 15 reps completed" />
                      </span>
                    </button>
                    <button className="feature-option" type="button" data-feature="" data-position="1" aria-pressed="false" aria-labelledby="feature-auto">
                      <span className="feature-title" id="feature-auto" data-feature-title="">Automatic tracking</span>
                      <span className="feature-visual">
                        <img id="example-auto" src="/launch/assets/automatic-tracking.png" width="512" height="288" alt="Rep tracking in progress" />
                      </span>
                    </button>
                    <button className="feature-option" type="button" data-feature="" data-position="2" aria-pressed="false" aria-labelledby="feature-sets">
                      <span className="feature-title" id="feature-sets" data-feature-title="">Set logged</span>
                      <span className="feature-visual">
                        <img id="example-sets" src="/launch/assets/set-logged.png" width="512" height="288" alt="Lat pulldown set with 4 reps and a logged weight of 40 kg" />
                      </span>
                    </button>
                    <button className="feature-option" type="button" data-feature="" data-feature-offscreen="" aria-pressed="false" aria-labelledby="feature-week">
                      <span className="feature-title" id="feature-week" data-feature-title="">Weekly consistency</span>
                      <span className="feature-visual">
                        <img id="example-week" src="/launch/assets/weekly-consistency.png" width="512" height="288" alt="Sample history with four of five workouts completed this week" />
                        <span className="feature-note" aria-hidden="true">Sample history</span>
                      </span>
                    </button>
                    <button className="feature-option" type="button" data-feature="" data-feature-offscreen="" aria-pressed="false" aria-labelledby="feature-plan">
                      <span className="feature-title" id="feature-plan" data-feature-title="">Personalized workouts</span>
                      <span className="feature-visual">
                        <img id="example-plan" src="/launch/assets/personalized-workouts.png" width="512" height="288" alt="Upper Push workout, 48 minutes and three sets" />
                      </span>
                    </button>
                  </div>
                  <span className="visually-hidden" data-feature-status="" role="status" aria-atomic="true"></span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mounting" id="the-lift" aria-labelledby="mounting-title">
          <div className="shell mounting-intro">
            <h2 id="mounting-title">How it mounts.</h2>
          </div>
          <div className="shell mounting-views">
            <figure className="mounting-view">
              <img className="mounting-image" src="/launch/assets/weight-stack-pin.webp" width="1448" height="1086" alt="Concept rendering of the graphite sensor connected to the stem of a brass weight-stack selector pin" loading="lazy" decoding="async" />
              <figcaption>
                <h3>Weight-stack pin</h3>
                <p>Mount concept shown at the selector pin on a moving weight stack.</p>
              </figcaption>
            </figure>
            <figure className="mounting-view">
              <div className="mounting-frame">
                <img className="mounting-image" src="/launch/assets/dumbbell-mount-collar.webp" width="1448" height="1086" alt="Concept rendering of the graphite sensor on a collar beside the dumbbell head" loading="lazy" decoding="async" />
                <img className="mounting-device" src="/launch/assets/sensor-cutout.webp" width="1254" height="1254" alt="" loading="lazy" decoding="async" />
              </div>
              <figcaption>
                <h3>Dumbbell</h3>
                <p>Mount concept shown beside the dumbbell head, with the grip clear.</p>
              </figcaption>
            </figure>
          </div>
          <div className="shell mounting-progress">
            <h3>Body mounting</h3>
            <p>In progress</p>
          </div>
        </section>

        <section className="app-showcase" id="muve-app" aria-labelledby="app-title">
          <div className="shell app-intro">
            <AppHeading />
            <p>From planning your next set to seeing how far you’ve come.</p>
          </div>
          <div className="app-rail" tabIndex={0} role="region" aria-label="MUVE app screenshots">
            <div className="shell app-features">
              <figure className="app-feature">
                <figcaption>
                  <h3>Home</h3>
                  <p>See your workout progress at a glance.</p>
                </figcaption>
                <div className="app-phone">
                  <img className="app-screen" src="/launch/assets/muve-home.webp" width="780" height="1688" alt="MUVE Home showing 5 of 10 sets complete and half of the planned time under tension." loading="lazy" decoding="async" />
                </div>
              </figure>
              <figure className="app-feature">
                <figcaption>
                  <h3>Live workout tracking</h3>
                  <p>Follow your current set, reps and weight as you train.</p>
                </figcaption>
                <div className="app-phone">
                  <img className="app-screen" src="/launch/assets/muve-live-tracking.webp" width="780" height="1688" alt="Current MUVE live set screen, showing lat pulldown reps, logged weight and lifting speed." loading="lazy" decoding="async" />
                </div>
              </figure>
              <figure className="app-feature">
                <figcaption>
                  <h3>Personalized workouts</h3>
                  <p>See your upcoming workouts and planned training days.</p>
                </figcaption>
                <div className="app-phone">
                  <img className="app-screen" src="/launch/assets/muve-personalized-workouts.webp" width="780" height="1688" alt="Current MUVE weekly plan with Upper Push, Upper Pull, Legs and rest days." loading="lazy" decoding="async" />
                </div>
              </figure>
              <figure className="app-feature">
                <figcaption>
                  <h3>Workout reports</h3>
                  <p>Review your sets, logged weights, and recorded lifting speeds.</p>
                </figcaption>
                <div className="app-phone">
                  <img className="app-screen" src="/launch/assets/muve-workout-report.webp" width="780" height="1688" alt="Current MUVE Workout Report with a saved chest press set and rep speeds." loading="lazy" decoding="async" />
                </div>
              </figure>
              <figure className="app-feature">
                <figcaption>
                  <h3>Progress trends</h3>
                  <p>Follow your weekly consistency, training volume, and muscle balance.</p>
                </figcaption>
                <div className="app-phone">
                  <img className="app-screen" src="/launch/assets/muve-progress-trends.webp" width="900" height="1951" alt="Current MUVE Trends dashboard with a weekly summary, consistency heatmap and muscle balance." loading="lazy" decoding="async" />
                </div>
              </figure>
            </div>
          </div>
        </section>

        <section className="callout" id="sensor-callout" aria-labelledby="callout-title">
          <div className="shell">
            <div className="callout-panel">
              <h2 id="callout-title">See how your training adds up.</h2>
              <a className="cta" href="mailto:admin@onehealthbalance.com">Contact MUVE</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="muve-footer">
        <div className="footer-top">
          <nav aria-label="Footer navigation">
            <a href="/">Home</a>
            <a href="#sensor">The sensor</a>
            <a href="#the-lift">Mounting</a>
            <a href="#muve-app">App</a>
          </nav>
          <a href="#top">Back to top ↑</a>
        </div>
        <img className="footer-mark" src="/launch/assets/muve-wordmark.svg" width="235" height="69" alt="MUVE by One Health Balance" loading="lazy" />
      </footer>
      <Script src="/launch/access.js" strategy="afterInteractive" />
      <Script src="/smartworkoutsensor/carousel.js" strategy="afterInteractive" />
    </>
  )
}
