# Caspian — Design Brief

## Shared art direction
Warm Minimalism, Contemporary Lifestyle, Playful Design. Warm, approachable, artisan, contemporary; expressive but not childish. Spacious/low visual density with high functional capacity. Purposeful whitespace, strong hierarchy, balanced visual rhythm and consistent spacing. Existing Caspian brand palette, logo and font families unchanged; vary type scale, weights, placement, color distribution within palette. Subtle corners, flat surfaces, solid primary buttons; outlined/text secondary actions when useful. Minimal elevation, restrained borders, cardless where appropriate. Lifestyle and editorial photography; emphasize fabric, texture, patterns, craftsmanship. Same assets and products for fair comparison; different crops/layouts allowed. No fabricated reviews, discounts or real product information.

Use full-bleed, Masonry, Bento, asymmetric editorial and spacious uniform grids as tools. Masonry must preserve logical reading order, focus order and price comparability. Mobile-first; no hover-only functionality. Explore structural differences in navigation, hierarchy, categories, product cards, layout, mobile and interaction choreography; not cosmetic reskins. Avoid generic AI templates, nested cards, indiscriminate pills, shadows, gradients, glassmorphism, badges, oversized buttons/type, excessive whitespace, dashboard aesthetics, fake controls, artificial urgency, copied reference designs, excessive decorative effects or marketing sections. Do not inherit the existing visual composition.

## Home (fixed section order)
1. Hero: strong brand introduction, CTA to full catalog. Use existing imagery; static image plus optional CSS animation (image reveal, crossfade, Ken Burns, layering, scaling). No required video or carousel. 2. Main categories: visual links to catalog prefiltered via URL. 3. Featured products: curated shared fixture selection, reusable product cards within direction, price and stock, link to full catalog. Hide optional empty sections gracefully. Real management configuration is existing production responsibility; fixtures may simulate it.

## UX capabilities (all directions ultimately; Phase 1 representative scope)
- Mobile-only navigation drawer; desktop navigation, accessible search, cart entry, breadcrumbs on relevant PLP/PDP. Categories visible and easy to reach.
- PLP: category filters, existing applicable filters, search, sort, active filter chips, empty results, URL-driven filters, scroll restoration on back navigation. Responsive filters, no excessive nesting.
- Product cards: image, name, price, discount if real, stock, variant info. Quick View, Quick Add, inline variant selection. Never silently choose required variant. Use progressive disclosure to avoid clutter. Real controls, no reliance on hover.
- Image switching via dots/arrows/thumbnails/touch, optional hover. Image switching does not change variant; variant switching updates image, price, availability. Maintain dimensions, no layout shifts.
- PDP: gallery, details, pricing, discounts, variant selection, availability, quantity if applicable, add to cart, back navigation. Progressive disclosure.
- Mini cart / Cart Drawer: animated enter and exit, accessible overlay, escape, focus management, body scroll lock and restoration; open from header and after add per agreed cart behavior. List image/name/variant, inline quantity stepper, removal, prices/discounts, subtotal/savings if applicable/total, sticky footer, independently scrolling list, empty state, existing LocalStorage approach isolated per demo or resettable. Mobile full-width where appropriate. WhatsApp order summary preview only in playground; no real send. Shipping coordinated via WhatsApp. Production checkout remains WhatsApp only.

## Motion design
Motion communicates state, spatial relationship and feedback; not optional decoration. Enter AND exit for drawers/dialogs/menus/popovers; press/hover/focus/selection; image/variant transitions, cart feedback, removal and quantity changes, filter/layout changes when useful. Start feedback immediately. Fast repeated interactions, focus, keyboard and hidden-element lifecycle must work. CSS transform/opacity preferred; reuse existing infrastructure. Initial durations 0/120/200/300/450/700 ms semantic tokens; consistent easing. Reduced motion preserves function, meaningful feedback and content. Home scroll reveals/parallax/scaling/stagger where appropriate; no scroll hijacking, forced horizontal scrolling, or catalog delays.

## Directions
### E — Playful Minimal (preferred)
Warm + Playful. Spacious clean surfaces, selective Bento, restrained playful accents and photo-led sections; uniform grid, interactive product cards, inline variants and image switching. Personality from composition/color relationships and short expressive feedback, not decoration. Motion: variant crossfade, enter/exit, subtle scroll effects. Question: can simplicity and memorable shopping coexist?
### A — Warm Editorial
Warm Minimalism. Full-bleed editorial hero, typographic hierarchy, spacious grid, large category images, cardless presentation and restrained alignment. Motion: fades, reveals, crossfade. Question: can composition alone provide distinction?
### B — Lifestyle Storytelling
Contemporary Lifestyle. Our Place conceptual reference, context-rich hero and category scenes, editorial full-bleed transitions; direct path to shopping without extra marketing. Motion: subtle parallax, scroll reveal and scale. Question: can brand storytelling stay efficient?
### C — Playful Bento
Playful. Asymmetric structured hero and categories, different block sizes, expressive existing palette, creative rhythm. Motion: stagger, coordinated transitions, press feedback. Avoid childish aesthetics. Question: can unconventional layout stay navigable?
### D — Artisan Gallery
Warm + Lifestyle. Masonry gallery, variable photo proportions, textures, collage hero; stable readable price/variant/controls and logical keyboard order. Motion: layout/filter transitions, reveals. Question: can gallery discovery preserve comparison?
### G — Curated Collections
Warm + Lifestyle. Collection-first information architecture with visually differentiated categories, Bento/Masonry, direct prefiltered PLP, no extra hierarchy. Motion: category feedback and coordinated reveals. Question: can collections improve discovery?
### H — Interactive Boutique
Lifestyle + Playful. Efficient spacious catalog; interactive cards, quick view/add, inline image/variant switching, clear availability, filters and mobile. Motion: fast state changes, animated drawer, immediate cart feedback. Question: can shopping efficiency coexist with artisan identity?

F — Immersive Lifestyle is excluded. Give all seven equal care; preference E determines pilot order, not final scores.
