# Taste & Institutional Editorial Design Skill (`Leonxlnx/taste-skill`)

## Core Design Principles Applied to CADEFO
1. **Dignified Institutional Palette**: Warm archival ivory (`#FAF8F3`), crisp white surfaces (`#FFFFFF`), deep royal blue (`#16325C`), burnished gold (`#B47B1E`), and warm charcoal text (`#1C1917`).
2. **Typographic Hierarchy**:
   - Display & Section Headings: `Playfair Display` (500, 600, 700) with `text-wrap: balance`.
   - Body & Navigation: `Plus Jakarta Sans` (400, 500, 600, 700) with comfortable 1.65 leading.
   - Financial & Identifier Figures: `JetBrains Mono` with `tabular-nums` for `₦` Naira amounts and `CADEFO-000001` Membership Numbers.
3. **Zero-Pill & Anti-Slop Discipline**:
   - Render categories, dates, and tags as clean unboxed typography separated by `·`.
   - Avoid thick left accent bars, nested card-in-card boxes, decorative pulsing dots, and mechanical comment prefixes.
   - Maintain WCAG AA contrast (>= 4.5:1) and >= 44px mobile touch targets for Android mobile users.
4. **Motion Discipline**:
   - Subtle Framer Motion transitions animating only `transform` and `opacity`, respecting `prefers-reduced-motion`.
