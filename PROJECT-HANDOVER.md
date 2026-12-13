# Project handover: HALOCLINE (compass-diving)

Concept landing page built 2026-12-13 for the Compass Digital showcase. Pushed to `main`; Vercel deploys every push to `main`.

## Replace before a real launch

- Brand name: HALOCLINE is a proposed name and needs sign-off (`index.html` title, header, footer, JSON-LD; `script.js` message text; `assets/og.jpg`).
- Contacts: every value in `CONFIG` at the top of `script.js` is empty (`whatsapp`, `email`, `phone`, `address`, `instagram`). Until filled, the footer shows "To be added" and the form opens WhatsApp or email without a recipient.
- Dive list: the four dives, depths and times in `index.html` (section `#dives`, marked `data-sample`) and the matching options in the plan form are illustrative.
- Chapter copy (`index.html`, section `#descent`) describes a generic dive day; check it against how the real centre works, including who each dive is for.
- Photography: the page has no photographs, because stock photo sites were not reachable from the build environment. A real launch should add the centre's own boat, guides and dive sites (never stock divers posed as staff).
- Logo: the header wordmark and `assets/favicon.svg` are placeholders.
- Do not add certification agency names, safety ratings, licences or reviews unless the real business can show them.

## Structure

- No-JS and reduced-motion: every chapter is a normal stacked section over a still poster.
- With WebGL and motion: `html.story-on` pins `#descent`, GSAP scrubs a timeline that swaps chapters and drives the shader's `uDepth` (0 to 1 = 0 to 30 m) and the gauge.
