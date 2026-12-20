# MUVE landing page

## Production

[muve.onehealthbalance.com](https://muve.onehealthbalance.com/) is served by [Netlify](https://app.netlify.com/projects/muve-onehealthbalance/deploys). GitHub sends push events to this project. Netlify builds `main` with `pnpm build` and publishes the static `out/` directory. Check the published commit against the merge SHA in Netlify.

`netlify.toml` defines the build, response headers and same-origin waitlist proxy. Netlify sets `NETLIFY=true` during the build. To test that export locally, use `NETLIFY=true pnpm build`. A plain static file server cannot proxy form submissions.

The GitHub Pages workflow builds a fallback with the direct form URL and the existing CNAME. Keep it available while DNS caches expire.

### MUVE Smart Workout Sensor waitlist

The homepage and sensor page share `public/launch/access.js`. Keep `live` false and `checkoutUrl` empty until purchases launch. The separate `joinWaitlist` flag controls the signup buttons.

The [Netlify Forms project](https://app.netlify.com/projects/muve-waitlist-ohb/forms) receives signups for `muve-waitlist`. The private checkout and staging API are separate.

If the form fields, confirmation page or public origin change, update the matching form in `netlify-waitlist/` and the public script together. Deploy the form definition first with form detection enabled.

```sh
netlify deploy --site muve-waitlist-ohb --dir netlify-waitlist --prod --no-build
```

The Netlify site proxies `/waitlist/` to the separate form project. Verify successful signups in that project's Forms dashboard. A real submission creates a contact.

## Local development

Use Node.js 22 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` for a static export.

The [original v0 project](https://v0.app/chat/kSPMr89vOYw) and [Vercel project](https://vercel.com/healthtransparent-8894s-projects/v0-muve-landing-page) are separate from the Netlify release.
