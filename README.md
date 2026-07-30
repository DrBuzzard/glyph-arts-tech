# Glyph Arts & Technology — Education Platform

Landing page for Glyph Arts and Technology LLC: hands-on physics, engineering,
and manufacturing education (CNC, 3D printing, CAD, blacksmithing, woodworking,
stonework) serving the Southern Appalachians — Upstate SC, North GA, East TN,
and Western NC.

Static multi-page site, no build step. Tailwind is loaded from the CDN, so it
needs an internet connection to render styled.

## Structure

```
index.html                  landing / featured program (3D robot-arm hero)
courses.html                PHYSICS & ENG catalog; features Machine Design
machine-design.html         flagship course: mech design basics + inverse kinematics
machine-design-notes.html   Markdown notes viewer (?doc=, MathJax); loads notes/*.md
sim-inverse-kinematics.html interactive IK sim (three.js + shader + anime.js)
sim-four-bar-linkage.html   interactive four-bar linkage sim (same engine)
sim-arm-exploded.html       clickable exploded view of the 6-DOF arm (same engine)
sim-lathe.html              animated lathe cutting threads (2D canvas, explodes)
sim-die-press.html          animated die press + flywheel kinetics (2D canvas, explodes)
art-design.html             ART: fine-art foundations + digital/graphic
art-color-light.html        ART study: hue wheel, HSV, mixing, Lambert sphere
art-perspective.html        ART study: perspective geometry, live vanishing points
library.html                notes/handouts + ebooks + curated external links
workshops.html              hub: two tracks + session calendar (#calendar)
digital-fab.html            CNC, 3D printing, CAD/CAM (#cnc #printing #cadcam)
traditional-craft.html      blacksmithing, woodworking, stonework, metalworking
about.html                  the business, approach, shop, region (#shop)
contact.html                general contact (mailto placeholder)
interest.html               class interest list; INTEREST_EMAIL constant in
                            the inline script sets the inbox (currently
                            jonmmiller99@gmail.com); all enroll CTAs route here
notes/
  machine-design-ch1.md     course notes (Markdown + $…$ math)
assets/
  config.js      Tailwind design tokens — edit colors/spacing/fonts here ONCE
  styles.css     hand-written custom CSS (grid, bento cards, .note-prose)
  nav.js         mobile hamburger menu + SHOP_LOG typing effect
  reveal.js      staggered load/scroll reveal for cards (all pages)
  robot-arm.js   homepage hero: three.js shaded 6-DOF robot arm
  statics-truss.js  homepage FIG.02: live king-post truss FBD (method of joints)
  sim-ik.js      inverse-kinematics simulation
  sim-fourbar.js four-bar linkage simulation
  sim-exploded.js  clickable exploded-view exploration of the 6-DOF arm
  sim-lathe.js     lathe thread-cutting sim (change gears, lead screw, explode)
  sim-press.js     die press sim (slider-crank, flywheel energy, explode)
  art-color.js     color & light study (wheel, HSV, Lambert sphere)
  art-perspective.js  perspective study (own matrix pipeline, VPs, horizon)
  term-playground.js  iTerm2/p10k-style live-code blocks (.term-play divs)
```

Technical copy (course notes, sim explainers, course-page descriptions) follows
ASD-STE100 Simplified Technical English: short sentences, active voice, one
instruction per sentence, no idioms, no em dashes. Write new technical text the
same way.

Top nav (6 items) is COURSES · ART · WORKSHOPS · LIBRARY · ABOUT · CONTACT,
shown at the `lg` breakpoint; below `lg` it collapses to the hamburger menu.
The header, sidebar, and bottom nav are duplicated in each page (no server-side
includes on a static host), but all styling and JS is shared via `assets/`, so
design changes happen in one place. If you edit the nav, update it in every page.

Note: notes pages and the sims use `fetch`/ES-modules, so preview via the local
server (`python3 -m http.server`), not by double-clicking (file:// blocks fetch).

## Typography

- **Fraunces** (high-contrast display serif) — page headlines, the desktop nav,
  and the "Glyph Arts + Technology" wordmark. Loaded via the `headline-*` font
  tokens in `config.js`; `styles.css` forces `opsz 144` for the dramatic
  thick/thin contrast from the reference. To swap it for a different serif,
  change the three `headline-*` entries in `config.js` and the `Fraunces:...`
  family in each page's font `<link>` (e.g. `Playfair+Display` is a cleaner,
  less quirky alternative).
- **JetBrains Mono** — technical labels, logs, the sidebar index, badges.
- **Geist** — body copy.

The serif + mono pairing is deliberate: it mirrors the editorial-serif-over-
technical-mono contrast in the reference art.

## Preview locally

Open `index.html` in a browser, or:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy to GitHub Pages

1. Create a repo (e.g. `glyph-arts-tech`) and push this folder to `main`.
2. Repo Settings → Pages → Source: "Deploy from a branch" → `main` / root.
3. Site goes live at `https://<username>.github.io/glyph-arts-tech/`.
4. Optional: add a `CNAME` file with a custom domain and point DNS at GitHub.

## Squarespace note

Squarespace does not host raw HTML pages directly — you'd have to rebuild this
in their editor or embed pieces via Code Blocks (which strip `<script>` on
lower plans). If you want this design as-is, GitHub Pages (free) with a custom
domain is the better fit; Squarespace works better if you later want their
built-in commerce/scheduling.

## Placeholders to replace

- **Hero visual** (`index.html`) — a **shaded WebGL render** of the 6-DOF arm
  (`assets/robot-arm.js`: three.js 0.160 module from jsdelivr + anime.js v3
  from cdnjs). Kinematics from `/robotarm/manipulability_simulation.py` on
  this drive (`define_6R_robot`: base yaw, shoulder/elbow pitch, wrist
  roll-pitch-roll; L = .30/.30/.25 m). Look: custom GLSL "ink metal" shader
  (half-lambert + fresnel rim + machined micro-banding), pulsing emissive
  orange joint hubs, ink outline edges on every body, light engraved rotary
  table that receives the arm's soft shadow, dashed EE trace, cable conduit.
  anime.js choreographs the sim's test poses (EXTENDED/BENT/REACH/TUCK),
  camera orbit, hub glow, and the power-on reveal. HUD (SVG overlay): live
  J1–J6, Yoshikawa manipulability w=√det(Jv·Jvᵀ) via numeric Jacobian, pose
  name, EE-speed dot sparkline. Render loop pauses offscreen
  (IntersectionObserver); reduced-motion = static frame; no WebGL = HUD on
  the dot grid. Note: three.js adds ~600 KB (homepage only).
- **Shop photos** — `.photo-slot` divs in `index.html` (Bay_02 card) and
  `about.html` (#shop banner).
- **Workshop dates/locations** in the SHOP_LOG cards (`index.html` and
  `workshops.html`): tracks are listed as PLANNED with no dates or cities.
  Add real lines when sessions are scheduled.
- **Email**: inquiries + interest notes go to `jonmmiller99@gmail.com`
  (contact.html mailto + the INTEREST_EMAIL constant in interest.html).
  To move to a domain address later, change those two spots.
- **Course details / syllabi** in `courses.html` (4 sample courses).
- **Stats** (disciplines, class size, etc.) in `index.html` footer cards.

## Interactions wired

- Every nav link, sidebar item, and bottom-nav tab routes to a real page.
- Hamburger (mobile) opens/closes the menu; the old settings gear was removed.
- Enroll / Reserve / Request-syllabus buttons route to `contact.html`, which
  shows the email and a pre-filled `mailto:` (swap for a booking form later).
