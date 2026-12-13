---
brand: HALOCLINE (proposed name, fictional concept)
mode: persuade
colors:
  sea-0: "#0B3550"     # ground at the surface band
  sea-1: "#072233"     # ground in mid water
  sea-2: "#03080C"     # ground below the light; dives, plan and footer
  raised: "#0A1A24"    # form panel
  hairline: "#1E3A46"
  text-primary: "#E6F2F5"
  text-secondary: "#A9CBD3"
  text-muted: "#7FA3AD"
  accent-glow: "#5CF2C9"   # bioluminescence; gauge needle, focus ring, the 30 m chapter only
  warn: "#F2B872"          # inline form errors and the missing-contacts notice
typography:
  display: { family: "Bricolage Grotesque", weight: 500, width: 88, tracking: "-0.035em to -0.01em" }
  body: { family: "Albert Sans", weights: [400, 500, 600] }
  scale:
    display: { size: "clamp(2.6rem, 6.4vw, 5.75rem)", line-height: 0.98 }
    chapter: { size: "clamp(2rem, 4.4vw, 3.6rem)", line-height: 1.04 }
    h2: { size: "clamp(2rem, 4vw, 3.25rem)", line-height: 1.05 }
    h3: { size: "1.5rem", line-height: 1.2 }
    lead: { size: "1.125rem to 1.3rem", line-height: 1.6 }
    body: { size: "1.0625rem", line-height: 1.6 }
    caption: { size: "0.95rem", line-height: 1.5 }
spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96]
radius: { control: 10, card: 14, panel: 18 }
motion:
  ease: "cubic-bezier(0.16, 1, 0.3, 1)"
  fast: 160ms
  mid: 320ms
  scrub: "ease none, scrub 0.6"
breakpoints: { phone: 767, tablet: 899 }
---

# HALOCLINE design notes

**Product.** A concept scuba diving centre on the Sri Lankan coast that guides first-time and returning divers from the boat to the reef and a wreck.

**Character.** Hushed, unhurried, exact.

**World.** The water column itself, read on a depth gauge. Candidates considered: the reef (too obvious), the dive boat deck, the wetsuit rack, the paper logbook, the depth gauge, the water column, the wreck. The water column carries a story that only goes one way: down.

**Moment.** The pinned descent. One WebGL shader plane draws the water: caustics and light rays near the surface that thin out with depth, and a layer of marine snow that drifts upward as you sink. At 30 m a few particles glow cyan-green. Everything after the descent is quiet.

**Signature.** The depth gauge on the right edge of the descent: a hairline with marks at 0, 5, 12, 18 and 30 m and a glowing needle that reads your depth as you scroll. Depth figures elsewhere (the dive log) repeat it.

**Scroll story (pinned chapters, descent by depth).**
1. 0 m, the surface: what HALOCLINE is, with the main action.
2. 5 m: first breaths with a guide beside you.
3. 12 m: the reef, still lit, colour fading.
4. 18 m: buoyancy, hanging still.
5. 30 m: the wreck in the blue dark, accent appears.
Then the dive log (sample data) and the plan form.

**Main action.** Plan your dive.

## Do

- Keep the ground dark and let it darken with depth; the page should feel deeper at the bottom.
- Use the glow colour only at depth: gauge needle, focus ring, the 30 m chapter and its dive row.
- Keep depth figures in tabular numbers.
- Keep all chapter text in the HTML; the canvas is decoration.

## Don't

- No photos of real divers posing as staff; no certification agency names, safety ratings or licences.
- No glow on headings, no gradient text, no glass panels.
- No second accent colour.
- Don't add more chapters than depths on the gauge.

## Hero, 3D and story choices

- Hero: chapter-zero hero, already the first frame of the pinned story.
- 3D: hand-written WebGL (no three.js): one fragment-shader plane plus a GL_POINTS particle layer, one context, rendered only while on screen, with a pause button.
- Fallback: `assets/img/scene-poster.webp` (a still of the same scene) and stacked chapters under reduced motion, without WebGL, or on small low-power devices.
