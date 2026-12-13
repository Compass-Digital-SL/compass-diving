# Project handover: HALOCLINE (compass-diving)

Concept landing page built 2026-12-13 for the Compass Digital showcase. Pushed to `main`; Vercel deploys every push to `main`.

## Replace before a real launch

- Contacts: every value in `CONFIG` at the top of `script.js` is empty (`whatsapp`, `email`, `phone`, `address`, `instagram`). Until filled, the contact card and footer show the `SAMPLE` values (zero-filled numbers, a reserved `.example` address, marked "Sample contact details") and the form opens WhatsApp or email without a recipient. Filling `CONFIG` replaces the samples and removes the badge.
- Diver feedback: the four quotes in `index.html` (section `#voices`, marked `data-sample`) are fictional and labelled so. Replace them with real guests' words, with their permission, or remove the section.
- Dive list: the four dives, depths and times in `index.html` (section `#dives`, marked `data-sample`) and the matching options in the plan form are illustrative.
- Chapter copy (`index.html`, section `#descent`) describes a generic dive day; check it against how the real centre works, including who each dive is for.
- Photography: the dive log and the `#water` gallery use free Unsplash stock photos (see `CREDITS.md`), labelled on the page as stock. A real launch should swap in the centre's own boat, guides and dive sites, keeping the file names in `assets/img/photos/`.
- Logo: the halocline mark (a wave line over a glowing bubble) in the header, footer and `assets/favicon.svg` is a concept logo.
- Do not add certification agency names, safety ratings, licences, ratings or real reviews unless the real business can show them.

## Structure

- No-JS and reduced-motion: every chapter is a normal stacked section over a still poster.
- With WebGL and motion: `html.story-on` pins `#descent`, GSAP scrubs a timeline that swaps chapters and drives the shader's `uDepth` (0 to 1 = 0 to 30 m) and the gauge.
