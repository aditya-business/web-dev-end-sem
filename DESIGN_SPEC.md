# Pushkar Stays — Design Specification & Architecture Blueprint

## 1. Layout & Grid System
- **Viewport Framing**: Outer atmospheric canvas (`#E5ECF2` with soft blurred panoramic backdrop) enclosing a rounded primary hero frame (`rounded-[28px]`, max-width `1380px`, `1px solid rgba(255,255,255,0.65)` border, ambient elevation shadow).
- **Section Order**:
  1. **Floating Top Navigation Bar**: 3-zone single-row header — Left: geometric `PS` monogram + spaced uppercase `PUSHKAR STAYS` wordmark; Center: frosted glass pill bar (`rounded-full`) with active dark capsule (`#14171D`) and 5 single-line section links; Right: circular quick-search trigger + dark slate-teal (`#102A3A`) `Book a Stay` CTA pill with circular white arrow badge. Transitions smoothly to a frosted sticky bar on scroll.
  2. **Hero Stage**: Asymmetric left-content / right-scenery composition (`min-h-[680px]` desktop). Left side uses a measured pale-sky-to-transparent radial/linear veil (`#EAF0F6`) ensuring high-contrast dark serif typography against the right-side Varanasi Ghats golden-hour panorama. Upper-right subtle vertical micro-copy stack (`HEART OF / VARANASI / QUIET / SANCTUARY`).
  3. **Floating Availability Capsule**: Full-width centered frosted glass bar (`max-w-[1060px]`, `rounded-full`) bridging the lower hero image with 4 hairline-divided selectors (`Space Type`, `Dates`, `Guests`, `Tariff`) + `Check Availability` dark CTA pill.
  4. **3-Column Hero Bento Proof Strip**: Asymmetric 12-column row (`3.3fr / 5.4fr / 3.3fr` on desktop) anchored at the base of the hero frame:
     - Left: Featured Space card with `16:10` image, frosted badge, wishlist toggle, star rating, and circular action button.
     - Center: 4-column key proximity/trust metrics (`1.5 km` Kashi Vishwanath, `4.6 ★` Google Rating, `24/7` Front Desk & Wi-Fi, `2.5 km` Varanasi Jn.) above a hairline divider and verified guest avatars + testimonial excerpt.
     - Right: Atmospheric story card (`Real Stays. Real Kashi.`) with bottom contrast scrim, play trigger, and walkthrough modal launch.
  5. **Spaces Showcase (`#stays`)**: Interactive category tabs (`All Spaces`, `Private Rooms`, `Dormitories`, `Gathering Spaces`) + 3-column responsive card grid synced directly with the hero availability bar.
  6. **Walkable Varanasi (`#attractions`)**: Proximity explorer with travel-mode tabs (`Walkable`, `Short Auto`, `Heritage Trails`) showing real distances from Badi Piyari / Benia Bagh to Kashi Vishwanath Temple, Dashashwamedh Ghat, Nepali Temple, and Beniya Park.
  7. **Gathering & Amenities (`#gather`)**: Asymmetric Bento grid highlighting the sun terrace, shared kitchen, scooty rentals, work desks, and Badi Piyari lane arrival guidance.
  8. **Guest Reviews & Direct Booking (`#contact`)**: Verified 4.6/5 Google review distribution + direct reservation/inquiry form with phone, email, and date validation.
  9. **Architectural Footer**: Quiet multi-column footer (`max-w-[1320px]`) with brand summary, quick navigation, Varanasi landmarks, and direct contact details (`CK 65/355 AA, Badi Piyari, Benia Bagh, Varanasi 221001`).

## 2. Typography Scale (Google Fonts)
- **Display Serif**: `Playfair Display` (weights 400, 500, 600, 700 + italic). Hero H1: `clamp(2.5rem, 4.4vw, 4.15rem)`, `line-height: 1.06`, `letter-spacing: -0.02em`, `text-wrap: balance`, paired with two-tone bronze accent (`#8C5319`) on the focal word.
- **UI & Body Sans**: `Plus Jakarta Sans` (weights 400, 500, 600, 700). Body copy `14px–16px` (`line-height: 1.6`), eyebrow micro-labels `10px–11px` (`letter-spacing: 0.24em`), tabular numerals (`tabular-nums`) for tariffs, distances, and review scores.

## 3. Color Palette
- **Outer Mist Canvas**: `#E5ECF2`
- **Section Alternating Canvas**: `#F7F6F3` (warm limestone ivory) & `#FFFFFF`
- **Hero Sky Veil**: `#EAF0F6` -> `#F4EFEA`
- **Primary Ink**: `#14171D` (obsidian charcoal)
- **Secondary Ink**: `#4A525D` (muted slate)
- **Warm Accent**: `#8C5319` / `#A36322` (Kashi sandstone bronze)
- **Primary CTA Surface**: `#102A3A` (deep river slate-teal), hover `#0B1E2B`
- **Glass Surfaces**: `rgba(255, 255, 255, 0.88)` with `backdrop-filter: blur(18px)` and `1px solid rgba(255, 255, 255, 0.9)`
- **Hairline Dividers**: `rgba(20, 23, 29, 0.08)`

## 4. Imagery & Motion
- **Photography**: Real Pushkar Stay Varanasi property photos (exterior, private AC double/queen rooms, bunk dorms with privacy curtains, community gathering lounge, home-style meals) paired with high-resolution Varanasi Ghats sunrise & Ganga Aarti photography.
- **Radius & Elevation**: Cards `22px–28px`, nested inner thumbnails `16px`, buttons `rounded-full`. Single-level ambient shadow (`0 16px 42px rgba(15, 23, 42, 0.08)`).
- **Motion System**: GPU-composited (`transform`, `opacity`) reveals using `cubic-bezier(0.16, 1, 0.3, 1)` (`180ms` micro-interactions, `550ms` staggered hero entrance, `viewport={{ once: true }}` scroll reveals, plus `prefers-reduced-motion` bypass).

## 5. Responsive Breakpoints & GitHub Pages Deployment
- **Breakpoints**: Mobile (`< 768px`, single-column hero & stacked search capsule, slide-out mobile nav drawer), Tablet (`768px–1023px`, 2-column Bento & room grids), Desktop (`>= 1024px`, full 3-zone header, 4-segment floating bar, 3-column proof strip).
- **GitHub Pages**: Configured with Vite `base: './'`, local bundled image imports, hash-anchor navigation, and `.github/workflows/deploy.yml` for automated static deployment.
