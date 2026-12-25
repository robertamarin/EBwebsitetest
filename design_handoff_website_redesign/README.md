# Handoff: Ethereal Balance — Website Redesign

## TL;DR for Claude Code
These files are a **finished, production-ready static site** (HTML + CSS + vanilla JS, with Firebase on the back end). This is **not** a mockup to rebuild in a framework — the task is to **integrate these files into the existing Ethereal Balance repo, preserve the working Firebase/shop/cart features, and deploy.**

The redesign keeps the same brand and the same back-end wiring as the original site; it replaces the visual layer and restructures one long scrolling page into a clean multi-page site.

---

## What changed vs. the old site
- One long single-page scroll → **8 separate pages** (Home, Experiences, Partnerships, Private, Events, About, Contact, Shop).
- Removed gradient blobs, morphing shapes, gold/terracotta accents, and **all emoji** → replaced with fine line (SVG stroke) icons.
- New type system: **Cormorant Garamond** (display) + **Jost** (UI/body), loaded from Google Fonts.
- Refined palette: warm cream / charcoal / sage, anchored by the deep forest green from the EB monogram.
- Real brand photography now leads every page (was hidden behind CSS gradients before).
- All shared styling consolidated into **`css/site.css`**; shared behavior into **`js/site.js`**.

---

## The files (deploy these at repo root)

### Pages (new)
| File | Purpose |
|---|---|
| `index.html` | Home — full-bleed editorial hero, experiences list, upcoming-events teaser, community signup |
| `experiences.html` | Overview of the five experience categories |
| `partnerships.html` | Corporate + hotel/hospitality (B2B) story, with process steps |
| `private.html` | Private sessions & celebrations |
| `events.html` | Upcoming events list + past-event gallery with lightbox |
| `about.html` | Founders story + values |
| `contact.html` | Inquiry form (Formspree) |
| `shop.html` | Shop — **reuses the existing Firebase shop/cart/checkout modules** |

### Shared assets (new)
| File | Purpose |
|---|---|
| `css/site.css` | The entire design system — palette, type, nav, footer, all components. Includes legacy CSS-variable aliases (`--cream`, `--charcoal`, etc.) so the original `css/shop.css` keeps working unchanged. |
| `js/site.js` | Shared behavior: sticky/solid nav, mobile menu, scroll reveals, partner marquee, events rendering, past-event gallery + lightbox, year stamp. |
| `js/eb-firebase.js` | Optional live-data layer: pulls active events/gallery from Firestore (falls back to `events.js` silently) and handles the community signup form. |

### Reused from the original repo (do NOT rewrite — keep as-is)
- `events.js` — the events/gallery data source (window.eventsData / window.pastEventsData).
- `css/shop.css` — shop styling (works via the alias variables in site.css).
- `js/shop.js`, `js/cart.js`, `js/checkout.js`, `js/firebase-config.js` — the live store.
- `assets/` — brand photography and logos.

---

## Integration steps
1. Drop the new page HTML files + `css/site.css`, `js/site.js`, `js/eb-firebase.js` into the repo root (overwriting the old `index.html`).
2. Keep the original `events.js`, `js/firebase-config.js`, `js/shop.js`, `js/cart.js`, `js/checkout.js`, and `css/shop.css`.
3. Confirm `js/firebase-config.js` still holds the project's real Firebase keys (the shop, live events, and community signup depend on it).
4. Make sure every image referenced in the new pages exists in `assets/` (the new pages reference: `H29A8993.jpg`, `H29A8949.jpg`, `IMG_2066.JPG`, `SC.JPG`, `JazMeg.jpg`, `ORLI1.jpg`, `Lucia.JPG`, `Galpal.jpeg`, `Galpal1.jpeg`, `Private.JPG`, `EBSmall.png`).

## Notes on data / images
- **Firebase Storage URLs** (shop product images, Firestore gallery covers) load on the live domain but not in a sandboxed preview. The Events gallery is intentionally set to prefer the **local** `pastEventsData` images so it always renders; Firestore is only a fallback there. (See `getPast()` in `js/site.js`.)
- The **upcoming events** list on Home and Events prefers live Firestore data when present, else `events.js`.

---

## Deploy (Firebase Hosting — recommended, matches existing back end)
```bash
npm install -g firebase-tools
firebase login
firebase init hosting        # public dir: .   |   single-page app: No   |   don't overwrite index.html
firebase deploy
```
Live at `https://<project-id>.web.app`. Attach the custom domain in the Firebase console → Hosting.

**Alternative:** drag the folder onto app.netlify.com/drop for an instant temporary URL, then point DNS at it.

---

## Design tokens (from css/site.css)
- Cream `#F4EFE8` · Warm white `#FBF8F3` · Deeper cream `#EDE7DC`
- Ink/charcoal `#2B2A24` · Muted body `#5C584E`
- Sage `#9CAF88` · Sage deep `#6E8663` · Forest (anchor) `#21372B`
- Stone (labels) `#8C857A`
- Type: Cormorant Garamond (headings, 300/400) + Jost (UI/body, 300/400/500)
- Container max-width 1340px · section padding 130px · ease `cubic-bezier(.22,.61,.36,1)`
