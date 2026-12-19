"use client"

import { useEffect, useState } from "react"

// The eight lat pulldown speeds in the MUVE live tracking screenshot, in m/s.
const speeds = [0.64, 0.69, 0.66, 0.61, 0.58, 0.56, 0.54, 0.51]

export default function LiveSet() {
  const [reps, setReps] = useState(speeds.length)
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    setReps(6)
    const seventh = setTimeout(() => setReps(7), 950)
    const eighth = setTimeout(() => setReps(8), 1900)
    return () => {
      clearTimeout(seventh)
      clearTimeout(eighth)
    }
  }, [])

  return (
    <figure className="metric live" aria-label="Example lat pulldown set">
      <figcaption><span className="dot" />Live reps</figcaption>
      <div className="stat"><strong>{reps}</strong><span>/ 12</span><small>40 kg</small></div>
      <div className="bars" role="img" aria-label="Rep speeds for lat pulldowns. The last two reps slowed to 0.54 and 0.51 meters per second.">
        {speeds.map((speed, index) => (
          <i key={index} className={index >= reps ? "pending" : undefined}
            style={{ height: (100 * speed / Math.max(...speeds)) + "%" }} />
        ))}
      </div>
    </figure>
  )
}
