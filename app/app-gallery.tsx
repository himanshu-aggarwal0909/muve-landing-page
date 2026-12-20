import "./app-gallery.css"

const screens = [
  {
    title: "Home",
    description: "See your workout progress at a glance.",
    image: "/launch/assets/muve-home.webp",
    width: 780,
    height: 1688,
    alt: "MUVE Home showing 5 of 10 sets complete and half of the planned time under tension.",
  },
  {
    title: "Live workout tracking",
    description: "Follow your current set, reps and weight as you train.",
    image: "/launch/assets/muve-live-tracking.webp",
    width: 780,
    height: 1688,
    alt: "Current MUVE live set screen, showing lat pulldown reps, logged weight and lifting speed.",
  },
  {
    title: "Personalized workouts",
    description: "See your upcoming workouts and planned training days.",
    image: "/launch/assets/muve-personalized-workouts.webp",
    width: 780,
    height: 1688,
    alt: "Current MUVE weekly plan with Upper Push, Upper Pull, Legs and rest days.",
  },
  {
    title: "Workout reports",
    description: "Review your sets, logged weights, and recorded lifting speeds.",
    image: "/launch/assets/muve-workout-report.webp",
    width: 780,
    height: 1688,
    alt: "Current MUVE Workout Report with a saved chest press set and rep speeds.",
  },
  {
    title: "Progress trends",
    description: "Follow your weekly consistency, training volume, and muscle balance.",
    image: "/launch/assets/muve-progress-trends.webp",
    width: 900,
    height: 1951,
    alt: "Current MUVE Trends dashboard with a weekly summary, consistency heatmap and muscle balance.",
  },
]

export default function AppGallery() {
  return (
    <section className="app-showcase" id="muve-app" aria-labelledby="app-title">
      <div className="app-intro">
        <h2 id="app-title">
          <span className="app-kicker">One connected app</span>
          Move with MUVE.
        </h2>
        <p>From planning your next set to seeing how far you’ve come.</p>
      </div>
      <div className="app-rail" tabIndex={0} role="region" aria-label="MUVE app screenshots">
        <div className="app-features">
          {screens.map(({ title, description, image, width, height, alt }) => (
            <figure className="app-feature" key={image}>
              <figcaption>
                <h3>{title}</h3>
                <p>{description}</p>
              </figcaption>
              <div className="app-phone">
                <img
                  className="app-screen"
                  src={image}
                  width={width}
                  height={height}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
