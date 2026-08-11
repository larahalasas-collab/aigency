# Component kit — REAL section components to ASSEMBLE this page from

For each section you build (hero, features, pricing, testimonials, clients, CTA), ADOPT
the best-matching component below as your STRUCTURAL + MOTION starting point — keep its
layout/animation/polish, swap in the brand's real content, and RE-THEME it to the project
design tokens (one accent, one radius system, one theme). Add each adopted component's deps
to package.json. Do NOT use any header/footer/navbar from here (the app-shell provides site
chrome). NEVER ship the `.design-components/` folder.

## hero (2 options)
- **Text Parallax Content Scroll** → `.design-components/hero/uniquesonu--text-parallax-content-scroll/code/`
  - A scroll-driven storytelling section that stacks three full-viewport sticky image panels, each with a centered subheading + bold heading overlay that floats in/out via Y-parallax and opacity transitions. As the user scrolls past each panel, the image scales down from 1 to 0.85 and fades out before a 12-column text+CTA block reveals below it. The distinctive mechanic is the dual independent scroll transforms: the image shrinks-and-dims on exit while the text overlay rises through the frame with its own fade envelope, creating a layered depth effect not found in standard sticky-parallax heroes.
  - intent: # Text Parallax Content Scroll A text-parallax-content-scroll component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/uniquesonu/text-parallax-content-scroll/registry.1749763214823.js
  - deps: framer-motion, react-icons
- **Data Grid Hero** → `.design-components/hero/dhiluxui--data-grid-hero--default/code/`
  - A full-viewport centered hero section with a dynamically generated square-cell grid as the background. Content (headline, subtext, two CTA buttons) sits centered over the grid, which features a radial green glow spotlight emanating from the center. The defining trait is the configurable grid animation engine — cells pulse with radial, wave, or random delay patterns and the background reacts to mouse movement with a follow-glow effect, all driven by imperative DOM construction rather than CSS-only techniques.
  - intent: # Data Grid Hero A data-grid-hero component. ## Install ```bash npx shadcn@latest add https://21st.dev/r/dhiluxui/data-grid-hero ``` ## Dependencies - **npm packages:** `prop-types` ## Files (1) - `sr
  - deps: prop-types

## features (2 options)
- **Multi Orbit Semi Circle** → `.design-components/features/ruixen-ui--multi-orbit-semi-circle/code/`
  - A centered integrations features section with three concentric semi-circle arcs of third-party app icons (6, 8, and 10 icons per ring) arranged mathematically using trigonometry to fan upward in a dome shape from a bottom anchor point. The visual style is minimal on a white/light background with a large radial-gradient blur glow creating a soft spotlight behind the icon constellation. What sets it apart from standard orbit components is the strictly upper-hemisphere arc layout — icons span 0°–180° only, never completing a full circle — combined with angle-aware hover tooltips that flip above or below the icon depending on its position in the arc.
  - intent: # Multi Orbit Semi Circle A multi-orbit-semi-circle component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/ruixen.ui/multi-orbit-semi-circle/registry.1755063924851.json ``` ## Files 
- **Multi-Column Footer with About Blurb** → `.design-components/features/ruixenui--feature-section-1--default/code/`
  - A full-page footer section featuring a left-anchored logo and company description panel alongside a responsive 7-column navigation link grid covering Product, Company, Resources, Developers, Solutions, Partners, and Social. The bottom bar holds copyright text and legal links. Visual style is clean and minimal, white/dark-mode aware, with no decorative elements — its distinguishing trait is the unusually wide 7-category link grid combined with a prose 'About' panel rather than the typical 4-column layout.
  - intent: # Feature Section 1 A feature-section-1 component. ## Install ```bash npx shadcn@latest add https://21st.dev/r/ruixenui/feature-section-1 ``` ## Dependencies - **npm packages:** `next` ## Files (1) - 
  - deps: next

## pricing-section (2 options)
- **Ruixen Pricing05** → `.design-components/pricing-section/ruixen-ui--ruixen-pricing05/code/`
  - A three-tier pricing section (Starter / Pro / Business) with a centered heading and a horizontally aligned card row that bottom-aligns so the featured Pro card appears taller and more prominent. The Pro card uses a solid black inverse background to stand out from the white flanking cards, and its 'Popular' badge features an animated multi-color gradient text (purple → gold → green → cyan) that continuously shifts via Framer Motion — the sole animation in an otherwise minimal, clean layout. No icons or toggle, just plain feature lists beneath a large price display and a full-width CTA button per card.
  - intent: # Ruixen Pricing05 A ruixen-pricing05 component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/ruixen.ui/ruixen-pricing05/registry.1753813992336.json ``` ## Dependencies - **npm packag
  - deps: framer-motion, https://21st.dev/r/originui/button, https://21st.dev/r/shadcn/card
- **Pricing Module** → `.design-components/pricing-section/ruixen-ui--pricing-module/code/`
  - A dark-themed pricing section with a centered heading and subtitle, a monthly/yearly billing toggle switch, and a 4-column card grid (Free, Basic, Team, Enterprise). Each card displays a plan icon, name, description, large price figure, a full-width CTA button, an 'Overview' user-count line, and a 'Highlights' feature list with check/X icons and strikethrough text for excluded items. The recommended 'Team' card is visually elevated via a subtle scale-up (scale-[1.03]), a primary-color border ring, and an absolute-positioned 'Recommended' pill badge at the top.
  - intent: # Pricing Module A pricing-module component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/ruixen.ui/pricing-module/registry.1760809381336.json ``` ## Dependencies - **npm packages:** 
  - deps: lucide-react, https://21st.dev/r/originui/button, https://21st.dev/r/shadcn/card, https://21st.dev/r/jolbol1/switch

## testimonials (2 options)
- **Multi Media Testimonial** → `.design-components/testimonials/ruixen-ui--multi-media-testimonial/code/`
  - A testimonials section displaying cards in a CSS masonry multi-column grid, where each card can hold a video (thumbnail with centered play button overlay that opens a fullscreen modal player with auto-play/reset), a static image, or text-only content. Cards follow a consistent structure: optional title at top, 16:9 media area with hover-scale effect, scrollable quote text, a separator, then avatar + name + designation at the bottom. Its defining trait is the per-card multi-media flexibility — video, image, or text — unified in a single composable card component with a Dialog-based fullscreen video player.
  - intent: # Multi Media Testimonial A multi-media-testimonial component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/ruixen.ui/multi-media-testimonial/registry.1762672029439.json ``` ## Depend
  - deps: lucide-react, next, https://21st.dev/r/originui/avatar, https://21st.dev/r/shadcn/card, https://21st.dev/r/shadcn/aspect-ratio, https://21st.dev/r/shadcn/separator, https://21st.dev/r/shadcn/scroll-area, https://21st.dev/r/originui/dialog, https://21st.dev/r/originui/button
- **Image Testimonial Grid** → `.design-components/testimonials/ravikatiyar162--image-testimonial-grid/code/`
  - A testimonials section built on a CSS multi-column masonry layout wrapper (default 3 columns) that accepts any card children of varying heights. Each child animates in with a scroll-triggered fade-up (opacity + translateY, easeOut, once) powered by Framer Motion, using `break-inside-avoid` to keep cards intact across columns. What sets it apart is its use of native CSS `columnCount` instead of CSS Grid — giving true Pinterest-style masonry packing without JavaScript height calculations.
  - intent: # Image Testimonial Grid A image-testimonial-grid component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/ravikatiyar162/image-testimonial-grid/registry.1755201227310.json ``` ## Depe
  - deps: framer-motion

## clients (2 options)
- **Infinite Marquee Logo Strip** → `.design-components/clients/sshahaider--logo-cloud-4/code/`
  - A client logo cloud section featuring a single horizontally scrolling marquee row of brand logos on a light background. The strip is constrained to a max-width container with full-bleed top and bottom rule borders and a reverse-direction auto-scroll animation that slows on hover. Its distinguishing feature is progressive blur overlays on both left and right edges that softly fade logos in and out as they scroll, creating a polished infinite-ticker effect.
  - intent: # Logo Cloud 4 A logo-cloud-4 component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/sshahaider/logo-cloud-4/registry.1761239582777.json ``` ## Dependencies - **registry components:*
  - deps: https://21st.dev/r/ibelick/infinite-slider, https://21st.dev/r/ibelick/progressive-blur
- **Reverse Marquee Logo Strip** → `.design-components/clients/sshahaider--logo-cloud-3/code/`
  - A social-proof clients section featuring a centered two-line headline ('Trusted by experts. / Used by the leaders.') above a single horizontal row of brand logos. Logos scroll in reverse (right-to-left) via an infinite slider at a slow base speed that decelerates on hover, and the strip is framed by soft fade-out masks on both edges. What sets it apart from similar marquees is the combination of reversed scroll direction with a pronounced hover-slow effect and edge-fade masking applied via CSS mask-image.
  - intent: # Logo Cloud 3 A logo-cloud-3 component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/sshahaider/logo-cloud-3/registry.1761239946892.json ``` ## Dependencies - **registry components:*
  - deps: https://21st.dev/r/ibelick/infinite-slider

## call-to-action (2 options)
- **Interactive Empty State** → `.design-components/call-to-action/remcostoeten--interactive-empty-state/code/`
  - A centered empty-state card component with a distinctive triple-icon fan display — three rounded icon boxes arranged side-by-side at slight opposing rotations that dramatically spread apart (fan out with rotation and elevation) on hover via Framer Motion group variants. The card itself uses a dashed border (default), subtle, or error variant across light/dark/neutral themes, with staggered fade-in entrance animations for icons, text, and a CTA button. What sets it apart is the coordinated hover choreography: hovering the card triggers the outer icons to fly diagonally outward while the center icon lifts upward, all driven by a single Framer Motion `whileHover` group state.
  - intent: # Interactive Empty State A interactive-empty-state component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/remcostoeten/interactive-empty-state/registry.1754586244002.json ``` ## Dep
  - deps: framer-motion
- **Gradient Background** → `.design-components/call-to-action/sshahaider--gradient-background/code/`
  - A full-screen animated gradient background wrapper component designed for CTA or hero sections. It uses Framer Motion to infinitely cycle through a configurable array of 135-degree diagonal linear gradients (defaulting to deep purple, violet, navy-crimson, and teal palettes) with smooth easeInOut transitions every 8 seconds. Its distinguishing trait is the continuous, looping gradient color-shift across the entire viewport, with optional dark overlay and auto-centered slot for child content.
  - intent: # Gradient Background A gradient-background component. ## Install ```bash npx shadcn@latest add https://cdn.21st.dev/sshahaider/gradient-background/registry.1755095257628.json ``` ## Dependencies - **
  - deps: framer-motion
