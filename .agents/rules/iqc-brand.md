---
trigger: always_on
description: IQC Digital E-Vite Studio brand theme rules, semantic tokens, typography, and accessibility requirements.
---

# IQC Digital E-Vite Studio Brand Rules

## Brand Palette & Surfaces
- **Deep Ink Navy (`#0F1C2E`)**: Primary branded shell background (`data-iqc-theme="night"`), primary text on gold and paper cream.
- **Quill Gold (`#C8A23A`)**: Primary CTA fill and restrained accent/focus highlights. Always pair with Deep Ink Navy (`#0F1C2E`) text on gold surfaces — never white text on gold.
- **Paper Cream (`#FBF4E8`)**: Optional light editing preset (`data-iqc-theme="paper"`). Use Ink Navy (`#0F1C2E`) or deep Patina Teal for text on cream; reserve gold for accents and borders.
- **Patina Teal (`#3F706D`)**: Restrained positive/unlocked status accent (use accessible lightened teal on night surfaces and darkened teal on paper surfaces to keep ≥ 4.5:1 text contrast).
- **Oxblood (`#783D46`)**: Restrained error/attention status accent (use accessible lightened rose-oxblood on night surfaces and `#783D46` on paper surfaces).

## Typography
- **Display / Headlines:** `Playfair Display` (weights 500, 600, 700).
- **Interface / Body:** `Montserrat` (weights 400, 500, 600, 700), body 15–16 px, labels 14 px, support 13 px.
- **Customer Artwork Isolation:** Never apply the app shell palette or UI typography to customer invitation artwork inside `EvitePreviewCard`. Customer templates, colors, and e-vite fonts remain completely independent.

## Tokens, Radii, Spacing & Motion
- Always reference semantic CSS custom properties from `src/styles/iqc-theme.css` (`--iqc-*`) rather than hardcoding raw colors in components.
- Radii: `10px` controls, `16px` cards, `24px` panels.
- Motion: `160ms–220ms` explicit property transitions (never `transition: all`); always honor `@media (prefers-reduced-motion: reduce)`.

## Accessibility Requirements
- Normal text contrast ≥ `4.5:1`; essential borders and keyboard focus indicators ≥ `3:1`.
- Interactive controls must meet `44px` minimum target height (`min-h-[44px]`).
- Maintain visible `:focus-visible` outlines, explicit `<label>` associations, `role="alert"` / `role="status"` messaging, and written status labels alongside color.
- Verify responsive layouts at `390px`, `768px`, and `1440px`.
