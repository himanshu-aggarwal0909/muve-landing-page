(() => {
  // One set of launch switches for the homepage and the standalone sensor page.
  // Set a real checkout destination before enabling purchases.
  const live = false
  const joinWaitlist = true
  const checkoutUrl = ""
  // The public site is static. Netlify processes the matching form in netlify-waitlist/.
  const proxy = document.body.dataset.waitlistProxy
  const formUrl = proxy || "https://muve-waitlist-ohb.netlify.app/thanks/"

  function createWaitlist() {
    const dialog = document.createElement("dialog")
    dialog.className = "waitlist-dialog"
    dialog.setAttribute("aria-labelledby", "waitlist-title")
    dialog.setAttribute("aria-describedby", "waitlist-details")
    dialog.innerHTML = `
      <button type="button" class="close-waitlist" aria-label="Close">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
          <path d="M5 5l14 14M19 5 5 19"/>
        </svg>
      </button>
      <img src="/launch/assets/muve_wordmark.png" width="412" height="80" alt="MUVE">
      <h2 id="waitlist-title" aria-live="polite">Join the waitlist</h2>
      <p id="waitlist-details">We’ll email you when the Smart Workout Sensor launches.</p>
      <form name="muve-waitlist" method="post" action="${formUrl}">
        <input type="hidden" name="form-name" value="muve-waitlist">
        <label hidden>Leave this blank <input name="bot-field" tabindex="-1" autocomplete="off"></label>
        <label for="waitlist-email">Email address</label>
        <input id="waitlist-email" type="email" name="email" placeholder="you@example.com"
          autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" required autofocus>
        <p class="waitlist-error" role="alert"></p>
        <button class="launch-button" type="submit">Join the waitlist</button>
      </form>
      <button class="launch-button waitlist-done" type="button" hidden>Done</button>`

    const form = dialog.querySelector("form")
    const email = form.elements.namedItem("email")
    const submit = form.querySelector("button")
    const error = form.querySelector(".waitlist-error")
    const done = dialog.querySelector(".waitlist-done")
    form.addEventListener("submit", async event => {
      // The Netlify proxy is same-origin. The Pages fallback has CORS on the public domain only.
      if (!proxy && location.origin !== "https://muve.onehealthbalance.com") return
      event.preventDefault()
      if (submit.disabled) return
      submit.disabled = true
      email.readOnly = true
      submit.textContent = "Joining…"
      error.textContent = ""
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15000)
      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: new URLSearchParams(new FormData(form)),
          credentials: "omit",
          redirect: "error",
          signal: controller.signal,
        })
        if (!response.ok) throw new Error("Signup failed")
        form.reset()
        form.hidden = true
        dialog.querySelector("h2").textContent = "You’re on the waitlist"
        done.hidden = false
        if (dialog.open) done.focus()
      } catch {
        error.textContent = "We couldn’t confirm your signup. Please try again."
        email.readOnly = false
        submit.disabled = false
        submit.textContent = "Join the waitlist"
      } finally {
        clearTimeout(timeout)
      }
    })
    done.addEventListener("click", () => dialog.close())
    dialog.addEventListener("close", () => {
      if (!submit.disabled) {
        form.reset()
        error.textContent = ""
      }
    })
    dialog.querySelector(".close-waitlist").addEventListener("click", () => dialog.close())
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return
      const bounds = dialog.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close()
    })
    document.body.append(dialog)
    return dialog
  }

  let dialog
  document.querySelectorAll("[data-launch]").forEach(slot => {
    if (live && checkoutUrl && slot.dataset.launch === "sensor") {
      const purchase = document.createElement("a")
      purchase.className = "launch-button"
      purchase.href = checkoutUrl
      purchase.textContent = "Buy now"
      slot.append(purchase)
    }
    if (joinWaitlist) {
      const button = document.createElement("button")
      button.type = "button"
      button.className = "launch-button"
      button.textContent = "Join the waitlist"
      button.setAttribute("aria-haspopup", "dialog")
      button.addEventListener("click", () => {
        if (dialog?.querySelector("form").hidden) {
          dialog.remove()
          dialog = null
        }
        dialog ??= createWaitlist()
        dialog.showModal()
      })
      slot.append(button)
    }
  })
})()
