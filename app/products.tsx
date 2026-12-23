"use client"

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react"
import "./navigation.css"

const products = [
  {
    id: "sensor",
    firstLine: "Smart Workout",
    secondLine: "Sensor",
    image: "sensor-cutout.webp",
    thumbnail: "weight-stack-pin.webp",
    alt: "Graphite MUVE Smart Workout Sensor with a top button and side port.",
    description: "Attach it to a weight stack or dumbbell. See your reps live, then review every set in the MUVE app.",
    href: "/smartworkoutsensor/",
    icon: (
      <path d="m5 20 11-10q2-1.8 5-.4L42 20q2 1 2 3v7q0 1.6-1.6 3L32 41q-2 1.6-4.5.4L6 31q-2-1-2-3v-6q0-1.2 1-2ZM4.5 21l22.8 11.3q2.8 1.4 5.3-.6l10.7-9.6m-13.6 11V42M37 33l3.5-3.1M13.5 20l7 3.5" />
    ),
  },
  {
    id: "dumbbells",
    firstLine: "Smart",
    secondLine: "Dumbbells",
    image: "dumbbell-mount-collar.webp",
    alt: "The textured steel grip and collar of a hex dumbbell.",
    description: "Train at home with dumbbells that count each rep and save your sets to the MUVE app.",
    icon: (
      <g transform="rotate(-40 24 24)">
        <rect x="8" y="10" width="7" height="28" rx="2.2" />
        <rect x="33" y="10" width="7" height="28" rx="2.2" />
        <path d="M15 21h18v6H15zM8 15H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4m32 0h4a2 2 0 0 0 2-2V17a2 2 0 0 0-2-2h-4" />
      </g>
    ),
  },
  {
    id: "gym-tracking",
    firstLine: "Smart Gym",
    secondLine: "Tracking",
    image: "muve-gym-station.jpg",
    alt: "A lifter following a set on a phone mounted to a cable machine.",
    description: "Members tap in at each machine. The MUVE app brings their sets together in one workout report.",
    icon: (
      <path d="M4 43h40M9 43V9q0-3 3-3h24q3 0 3 3v34M14 43V11h20v32M24 11v15m-6 0h12v12H18zm0 4h12m-12 4h12M9 15H4v6h5m30-6h5v6h-5" />
    ),
  },
].map(product => ({
  ...product,
  name: product.firstLine + " " + product.secondLine,
}))

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d={back ? "M21 12H3m7-7-7 7 7 7" : "M3 12h18m-7-7 7 7-7 7"} />
    </svg>
  )
}

export function SensorCheckout({ showWhileLoading = false }: { showWhileLoading?: boolean }) {
  return (
    <div data-launch="sensor">
      <span data-commerce-feature="" data-sensor-stock="" hidden />
      <button className="launch-button" type="button" data-buy-sensor="" disabled
        data-commerce-feature={showWhileLoading ? undefined : ""} hidden={!showWhileLoading}>
        Buy now
      </button>
      <span role="status" data-sensor-message="" hidden={!showWhileLoading}>
        {showWhileLoading && "Checking availability…"}
      </span>
    </div>
  )
}

export function Header({ onSensor = false }: { onSensor?: boolean }) {
  const homeHref = onSensor ? "/" : "#top"
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function outside(event: Event) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [open])

  return (
    <header className="nav">
      <nav ref={menu} aria-label="Main navigation">
        <a className="home-link" href={homeHref} aria-current={onSensor ? undefined : "page"}
          onClick={() => setOpen(false)}>Home</a>
        <button className="browse" type="button" aria-label="Products" aria-expanded={open} aria-controls="product-panel"
          ref={toggle} onClick={() => setOpen(!open)}>
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65" fill="none" aria-hidden="true">
            <path d="M1 8.5h22" /><path d="M1 15.5h22" />
          </svg>
          <span>Products</span>
        </button>
        <div id="product-panel" hidden={!open}>
          <a className="entry mobile-entry" href={homeHref} aria-current={onSensor ? undefined : "page"}
            onClick={() => setOpen(false)}>Home <Arrow /></a>
          {products.map(product => (
            <a key={product.id} className="entry"
              href={onSensor ? (product.id === "sensor" ? "#sensor" : "/#" + product.id) : product.href ?? "#" + product.id}
              aria-current={onSensor && product.id === "sensor" ? "page" : undefined}
              onClick={() => setOpen(false)}>
              <img src={"/launch/assets/" + (product.thumbnail ?? product.image)} alt="" width="52" height="52" loading="lazy" />
              <span>{product.name}{!product.href && <small>Coming soon</small>}</span>
              {product.href && <Arrow />}
            </a>
          ))}
          {onSensor && <a className="entry" href="#the-lift" onClick={() => setOpen(false)}>Mounting <Arrow /></a>}
          <a className="entry mobile-entry" href="#muve-app" onClick={() => setOpen(false)}>MUVE App <Arrow /></a>
        </div>
        <a href="#muve-app" className="app-link" onClick={() => setOpen(false)}>MUVE App</a>
      </nav>
      <a className="brand" href={homeHref} aria-label="MUVE home">
        <img src="/launch/assets/muve_wordmark.png" width="412" height="80" alt="MUVE by One Health Balance" />
      </a>
      <div className="top-actions" data-launch="header">
        <span className="test-label">Test mode</span>
        <a className="launch-button" href="/cart/" data-commerce-feature="" hidden>
          Cart <span data-cart-count="" hidden>0</span>
        </a>
      </div>
    </header>
  )
}

export function ProductCarousel() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const last = products.length - 1

  useEffect(() => {
    function selectFromHash() {
      const i = products.findIndex(product => "#" + product.id === location.hash)
      if (i === -1) return
      setActive(i)
      tabs.current[i]?.focus({ preventScroll: true })
      document.getElementById("products")?.scrollIntoView()
    }
    selectFromHash()
    window.addEventListener("hashchange", selectFromHash)
    return () => window.removeEventListener("hashchange", selectFromHash)
  }, [])

  function select(index: number, focusTab = false) {
    if (index < 0 || index > last) return
    setActive(index)
    if (focusTab) tabs.current[index]?.focus({ preventScroll: true })
    // A direct link must still work after browsing away from the linked slide.
    if (products.some(p => "#" + p.id === location.hash)) {
      history.replaceState(history.state, "", "#" + products[index].id)
    }
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    start.current = event.isPrimary && event.button === 0 && !(event.target as Element).closest("button, a")
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null
    if (start.current) event.currentTarget.setPointerCapture(event.pointerId)
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const origin = start.current
    start.current = null
    if (!origin || origin.id !== event.pointerId) return
    const x = event.clientX - origin.x
    const y = event.clientY - origin.y
    if (Math.abs(x) >= 42 && Math.abs(x) > Math.abs(y) * 1.4) select(active + (x < 0 ? 1 : -1))
  }

  return (
    <section id="products" aria-labelledby="lineup-title" aria-roledescription="carousel"
      style={{ "--active": active } as CSSProperties}>
      <div className="lineup">
        <h2 id="lineup-title">The MUVE lineup.</h2>
        <div className="product-tabs" role="tablist" aria-label="Choose a product">
          {products.map(({ id, name, icon, href }, i) => (
            <button key={id} type="button" role="tab" id={id} aria-controls={id + "-panel"}
              aria-selected={i === active} aria-label={name} aria-describedby={!href ? id + "-status" : undefined}
              tabIndex={i === active ? 0 : -1} ref={node => { tabs.current[i] = node }}
              onClick={() => select(i)}
              onKeyDown={event => {
                if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
                const targets: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: last }
                if (!(event.key in targets)) return
                event.preventDefault()
                select(targets[event.key], true)
              }}>
              <svg viewBox="0 0 48 48" aria-hidden="true">{icon}</svg>
              <span>
                <span className="tab-long">{href ? "Smart Workout " : "Smart "}</span>
                {name.replace(/^Smart (Workout )?/, "")}
                {!href && <small id={id + "-status"}>Coming soon</small>}
              </span>
            </button>
          ))}
        </div>
        <div className="product-view" onPointerDown={pointerDown} onPointerUp={pointerUp}
          onPointerCancel={() => { start.current = null }}>
          {products.map(({ id, firstLine, secondLine, href, image, alt, description }, i) => (
            <div key={id} id={id + "-panel"} className="product-slide" role="tabpanel" aria-labelledby={id}
              inert={active !== i} style={{ "--direction": i < active ? -1 : 1 } as CSSProperties}>
              <figure className="product-art">
                <img src={"/launch/assets/" + image} alt={alt} draggable={false} loading="lazy" />
              </figure>
              <div className="product-copy">
                <h3>{firstLine} <br />{secondLine}</h3>
                <p>{description}</p>
                <div className="product-links">
                  {href && <SensorCheckout />}
                  <a className="product-link" href={href ?? "#muve-app"}>
                    {href ? "See how it works" : "Explore the MUVE app"} <Arrow />
                  </a>
                </div>
              </div>
            </div>
          ))}
          <button type="button" data-prev="" aria-label="Previous product" aria-disabled={active === 0}
            onClick={() => select(active - 1)}><Arrow back /></button>
          <button type="button" data-next="" aria-label="Next product" aria-disabled={active === last}
            onClick={() => select(active + 1)}><Arrow /></button>
          <span className="announcement" aria-live="polite" aria-atomic="true">
            {products[active].name}{!products[active].href && ", Coming soon"}
          </span>
        </div>
      </div>
    </section>
  )
}
