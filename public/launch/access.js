(() => {
  // One set of launch switches for the homepage and the standalone sensor page.
  // Set a real checkout destination before enabling purchases.
  const live = false
  const joinWaitlist = true
  const checkoutUrl = ""
  const inbox = "admin@onehealthbalance.com"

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
      <h2 id="waitlist-title">Join the waitlist</h2>
      <p id="waitlist-details">Send us a quick email and we’ll let you know when the Smart Workout Sensor is available.</p>
      <a class="launch-button" autofocus>Open email app</a>
      <p class="fallback">Or email <a></a></p>`
    const subject = "MUVE Smart Workout Sensor waitlist"
    const body = "Please add me to the MUVE Smart Workout Sensor waitlist and email me when it launches."
    const mail = "mailto:" + inbox + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body)
    dialog.querySelector(".fallback a").textContent = inbox
    dialog.querySelectorAll("a").forEach(link => { link.href = mail })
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
        dialog ??= createWaitlist()
        dialog.showModal()
      })
      slot.append(button)
    }
  })
})()
