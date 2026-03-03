# OtoDen Portfolio Reproduction Design

## Objective
- Reproduce `https://otoden.co.jp/` across all primary pages:
  - `/`
  - `/company`
  - `/work`
  - `/people`
  - `/contact`
  - `/spotlight`
- Reproduction scope is visual parity plus animation and interaction parity.
- Contact page form is UI and validation behavior only, with dummy submit behavior.

## Confirmed Constraints
- Framework: Next.js + React (App Router).
- Public assets from `otoden.co.jp` may be used.
- Target is desktop and mobile parity.
- No backend form submission or data persistence is required.

## IA and Routing
- App routes:
  - `app/page.tsx`
  - `app/company/page.tsx`
  - `app/work/page.tsx`
  - `app/people/page.tsx`
  - `app/contact/page.tsx`
  - `app/spotlight/page.tsx`
- Shared top-level layout with reusable global sections:
  - Header
  - Sitemap overlay
  - Footer
  - Spotlight aside

## Architecture
- Use componentized page sections, but keep DOM shape close to source markup where animation behavior depends on class hooks.
- Place mirrored static assets under `public/otoden/assets/...`.
- Keep visual tokens and utility styles in global stylesheets, and isolate page-specific rules by route.
- Implement interaction logic through reusable hooks:
  - `useReveal` (scroll-triggered fade/slide classes)
  - `useLoopSlider` (continuous marquee style movement)
  - `useCarousel` (hero/cards sliders with controls)
  - `useParallax` (scroll-relative transform layers)

## Component Plan
- `components/layout/`
  - `SiteHeader`
  - `SiteMapOverlay`
  - `SiteFooter`
  - `SpotlightAside`
- `components/sections/`
  - `home/*`
  - `company/*`
  - `work/*`
  - `people/*`
  - `contact/*`
  - `spotlight/*`
- `components/ui/`
  - `CircleTitle`
  - `ButtonVariants`
  - `MaskedCard`
  - `LoopSlider`
  - `ParallaxLayer`
  - `FadeInOnScroll`

## Data Strategy
- Move repeated page content into typed `content/*.ts` modules.
- Render people cards and repeating lists from arrays while keeping generated markup equivalent to source design intent.
- Keep external links centralized in constants for consistency and safer updates.

## Animation and Interaction Spec
- Scroll reveals with IntersectionObserver:
  - fade up
  - fade
  - staggered group reveals
- Sliders:
  - hero key visual slider
  - people card slider on home
  - loop background sliders in shared sections
- Overlay behavior:
  - mobile menu button toggles sitemap panel
  - body scroll lock while overlay is open
- Reduced motion:
  - respect `prefers-reduced-motion` and provide reduced transition mode.

## Contact Form Behavior
- Inputs:
  - name
  - kana
  - email
  - phone
  - message
- Validate required fields and email format on client side.
- Disable submit CTA until minimum validity conditions are met.
- On valid submit click, show confirmation-style UI state only (no network call).

## Security and Stability
- Avoid `dangerouslySetInnerHTML`.
- Keep all external links with `rel="noopener noreferrer"` when opening a new tab.
- Do not execute remote third-party scripts beyond required font or static asset loading.
- Fail gracefully for missing assets with local fallback placeholders.

## Performance Notes
- Use Next image optimization selectively; where exact rendering is required, preserve source dimensions and behavior.
- Preload high-priority above-the-fold assets for hero sections.
- Keep animation loops GPU-friendly using `transform` and `opacity`.

## QA and Validation
- Manual parity checks for each page at representative breakpoints:
  - mobile
  - tablet
  - desktop
- Interaction checks:
  - menu open/close
  - sliders arrows/dots/autoplay behavior
  - loop slider continuity
  - parallax movement
  - contact validation states
- Accessibility baseline:
  - keyboard reachable controls
  - sensible alt text parity
  - focus visibility on interactive elements

## Out of Scope
- Server-side form delivery.
- CMS integration or dynamic back-office editing.
- Content redesign not present in source site.

## Risks
- Exact font and rendering differences across browsers may cause slight visual drift.
- Large asset volume can affect initial setup and local performance.
- Some source behaviors may depend on minified scripts that require careful recreation in React lifecycle.
