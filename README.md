# Kora Journeys

Concept website for a Nepal travel agency. Seven pages, built with Vite and GSAP.

## Pages

- `index.html` home: video hero, draggable tour carousel, seasons, experiences, reviews
- `destinations.html` six regions and an altitude ladder
- `tours.html` filterable tour grid
- `tour.html?t=<slug>` tour detail with a scroll-drawn altitude profile, itinerary and price card
- `experiences.html` day experiences in five groups
- `about.html` story, values, team, timeline
- `contact.html` four-step trip builder and FAQ

## Run it

```
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

## Where things live

- `src/data.js` tours, prices and itineraries. Edit this to change tour content.
- `src/main.js` all animation and interaction (GSAP ScrollTrigger, SplitText, Draggable, Flip, DrawSVG, MotionPath, plus Lenis smooth scrolling).
- `src/styles.css` design tokens and layout.
- `partials/` header, footer and shared markup, included into each page at build time.
- `public/media/` images and the hero video.

Tours, prices, reviews and team members are sample content. The trip builder validates input and shows a summary but does not send anything yet.
