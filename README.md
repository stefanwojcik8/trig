# Trigonometry

An interactive trigonometry site for Year 11 (VCE). Plain HTML, CSS and vanilla JavaScript: no framework, no build step, no backend, no logins and no analytics. Nothing a student types leaves the browser.

- `public/` is the whole site. It also works when opened straight from disk (`file://`).
- `public/unit-circle.html`: drag P around the unit circle to see cos θ, sin θ and tan θ, exact values, radians and symmetry.
- `node tests/run.js` runs the tests.

## Hosting

Cloudflare Workers static assets (`wrangler.jsonc`), served at https://trig.archival.zip. Deploy command: `npx wrangler deploy`.
