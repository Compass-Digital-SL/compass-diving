# HALOCLINE, a Compass Digital concept

A landing page for **HALOCLINE**, a fictional scuba diving centre on the Sri Lankan coast. It is a Compass Digital portfolio concept, not a real business: it takes no bookings and its dives, depths and times are sample data.

The page is told as one descent: a pinned stage where a WebGL water shader darkens from the surface to a wreck at 30 m while a depth gauge reads your depth.

Live: https://compass-diving.vercel.app/

## Run locally

Static files, no build step.

```bash
python3 -m http.server 4173 --bind 127.0.0.1
# open http://127.0.0.1:4173/
```

## Test

```bash
npm test
```

CI runs the same tests on Node 20 and 22.

## Files

- `index.html`, `style.css`, `script.js`: the page. Contacts live in `CONFIG` at the top of `script.js`.
- `DESIGN.md`: tokens and design rules.
- `PROJECT-HANDOVER.md`: what to replace before a real launch.
- `CREDITS.md`: libraries, fonts and icons with their licences.
