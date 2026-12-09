# IQC Digital E-Vite Studio — Project Context

Production web app for designing, animating, and exporting custom digital invitations (`iqcevitestudio.netlify.app`), plus a standalone **AI Artist Pad** drawing/lettering studio and an authenticated **Admin Publisher** backed by Supabase, Stripe, and Gemini image generation.

---

## 1. Tech Stack & Key Libraries

From `package.json` (`evite-customizer`, ES modules):

- **Core:** React `^19.1.0`, React DOM `^19.1.0`, TypeScript `~5.8.3`, Vite `^6.3.5`
- **Styling & Icons:** Tailwind CSS v4 (`tailwindcss ^4.1.8`, `@tailwindcss/vite ^4.1.8`), custom CSS theme tokens (`src/styles/iqc-theme.css`), `lucide-react ^0.511.0`
- **Backend / Storage / Auth:** `@supabase/supabase-js ^2.120.0` (Auth, Postgres tables, `template-backgrounds` Storage bucket)
- **Payments:** `stripe ^23.2.0` (used in Netlify Functions for Stripe Checkout + webhook verification)
- **Export:** `html-to-image ^1.11.13` (3x high-res PNG capture), native HTML5 `<canvas>` + `MediaRecorder` (`src/services/animatedExportService.ts` for `.mp4`/`.webm` video export)
- **Hosting & Serverless:** Netlify (`netlify.toml`, esbuild-bundled functions under `netlify/functions/`, `/api/*` → `/.netlify/functions/:splat`)
- **AI Generation:** Google Gemini Image API (`gemini-2.5-flash-image` by default via `GEMINI_API_KEY` in Netlify Functions)

**Scripts:** `npm run dev` (Vite), `npm run build` (`tsc -b && vite build`), `npm run preview`.

---

## 2. Folder & File Tree

```text
.
├── index.html
├── netlify.toml
├── package.json
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vite.config.ts
├── .env.example
├── .agents/rules/iqc-brand.md
├── supabase/
│   └── schema.sql                       # Supabase tables, RLS policies, & storage schema
├── netlify/functions/
│   ├── create-ai-artist.js              # AI Artist Pad: enhance drawing, sketch line art, stylize text
│   ├── create-ai-asset.js               # Category-locked AI Elements & AI Stickers generator
│   ├── create-ai-bg.js                  # AI background-only generator
│   ├── create-checkout.js               # Creates Stripe Checkout session ($1.99)
│   └── stripe-webhook.js                # Verifies Stripe webhook & marks evite is_paid = true in Supabase
├── public/
│   ├── _redirects
│   ├── iqc-hero.jpg, iqc-logo*.png
│   └── templates/                       # Built-in fallback template images
└── src/
    ├── main.tsx
    ├── App.tsx                          # Top-level view, state, auth, export pipelines, & layout
    ├── index.css
    ├── styles/iqc-theme.css             # Night / Paper semantic CSS variables (--iqc-*)
    ├── lib/supabase.ts                  # Supabase client initialization
    ├── hooks/useHistoryState.ts         # Undo/redo history state hook
    ├── types/
    │   ├── evite.ts                     # EviteDesign, StudioStyleConfig, templates, frames, elements, particles
    │   └── artistPad.ts                 # ArtistPadState, brushes, text items, artistic text styles, drafts
    ├── data/
    │   ├── categories.ts                # Unified categories, holiday subcategories, & spotlight helpers
    │   ├── pictureFrames.ts             # Built-in frames, shapes, & SVG clip paths
    │   ├── starterTemplates.js/.d.ts    # Built-in starter templates
    │   ├── stickers.ts                  # Built-in SVG sticker/element definitions
    │   └── templates.ts                 # Default design factory, font catalog, & template lookup
    ├── services/
    │   ├── aiArtistService.ts           # Client for create-ai-artist (with auto white-bg knockout)
    │   ├── aiAssetService.ts            # Client for create-ai-asset (strict element vs. sticker scope)
    │   ├── aiBackgroundService.ts       # Client for create-ai-bg + customer 2-gen localStorage quota
    │   ├── animatedExportService.ts     # 30fps canvas compositing & MediaRecorder MP4/WebM export
    │   ├── checkoutService.ts           # Stripe checkout launcher
    │   ├── eviteService.ts              # Supabase evite persistence & strict checkIsPaid() polling
    │   ├── fontLoader.ts                # On-demand Google Fonts loader
    │   └── templateService.ts           # Supabase CRUD for templates, frames, elements, & particles
    ├── utils/
    │   ├── artistTextStyles.ts          # 9 artistic text finishes + custom tint (CSS & Canvas 2D export)
    │   ├── elementAnimationEngine.ts    # Per-element CSS/Canvas keyframe transforms (float/twinkle/pulse/etc.)
    │   ├── frameTransparency.ts         # Corner-color flood-fill background knockout & silhouette mask
    │   ├── mediaUtils.ts                # Image / GIF / video media type detection
    │   └── motionEngine.ts              # 60fps canvas particle engine (5 built-in + custom sprite overlays)
    └── components/
        ├── LandingPage.tsx              # Marketing entry view
        ├── StudioSidebar.tsx            # 6-tab left control panel shell
        ├── EvitePreviewCard.tsx         # Live interactive invite canvas, watermark, frames, & text layouts
        ├── MotionOverlayCanvas.tsx      # Full-card transparent particle overlay <canvas>
        ├── ArtistPadPanel.tsx           # Standalone AI Artist Pad controls, tools, text layer, & AI assistant
        ├── ArtistPadCanvas.tsx          # Interactive drawing/touch/stylus canvas + separate draggable text layer
        ├── AdminUploaderModal.tsx       # Authenticated /admin publisher for templates, frames, elements, particles
        ├── AiBackgroundGenerator.tsx    # Collapsible AI background generator UI
        ├── FontStyleDropdown.tsx        # Grouped font family picker
        ├── SpectrumColorPicker.tsx      # HSV picker + editable/draggable Quick Swatches & removable Recent colors
        ├── TouchSlider.tsx              # Mobile-first 44px hit-zone slider with -/+ steppers & value pill
        └── tabs/
            ├── TemplatesTab.tsx         # Background Templates & Picture Frames gallery + AI BG + canvas controls
            ├── DetailsTab.tsx           # Event copy fields & 10 text layout presets
            ├── TypographyTab.tsx        # Title/Body font, size, boldness (100–900 + faux-bold), effects, backdrops
            ├── ColorFrameTab.tsx        # Color themes, spectrum pickers, borders, & photo frame placement/crop
            └── ElementsTab.tsx          # Shared tab component rendered separately for Elements & Stickers
```

---

## 3. Main UI Layout Structure

- **Views (`App.tsx`):**
  - `landing` (`LandingPage`): Entry screen with CTA to enter the studio.
  - `studio`: Main 2-column responsive workspace (`grid-cols-1 lg:grid-cols-12`, 6/6 split on desktop; sticky right preview stage).
- **Sticky Top Header (`App.tsx`):**
  - **Left:** IQC logo (returns to landing) + *Digital E-Vite Studio* subtitle.
  - **Right:**
    - **Admin Sandbox Mode** toggle (`ON`/`OFF`) — rendered *only* when authenticated via Supabase Auth; removes watermarks, unlocks unlimited AI, and bypasses Stripe for direct PC downloads.
    - **Status badge** (*Watermarked preview*, *Admin Sandbox Unlocked*, or *Unlocked for download*).
    - **AI Artist Pad** standalone mode toggle button.
    - **Reset** button, **Admin** modal button, and **Night / Paper** theme switch.
- **Left Column (`lg:col-span-6`):**
  - **Normal Studio Mode:** `StudioSidebar` with 6 tabs:
    1. `templates` — Templates & Canvas (Background Templates + Picture Frames galleries with Category Dropdown, Holiday Sub-Categories, Featured Spotlight, AI Background Generator, aspect ratio 5:7 / 9:16, dimmer, pan/zoom)
    2. `details` — Event Details & 10 Text Layout Presets
    3. `typography` — Title & Body fonts, size, boldness sliders, text effects, and text backdrops
    4. `colors` — Color palettes, `SpectrumColorPicker`, card borders, and placed photo frames
    5. `elements` — Decorative elements, 5 built-in + custom animated particle overlays, local/Supabase library, Elements AI generator
    6. `stickers` — Expressive stickers, local/Supabase library, Stickers AI generator
  - **Standalone Artist Pad Mode (`isArtistPadOpen === true`):** Replaces `StudioSidebar` with `ArtistPadPanel` (`standalone` header + **Back to Studio** button).
- **Right Column (`lg:col-span-6`, sticky):**
  - Undo / Redo toolbar + aspect ratio badge (or **Exit Artist Pad**).
  - Live Canvas: `EvitePreviewCard` (normal mode) or `ArtistPadCanvas` (Artist Pad mode).
  - Conditional **Replay Animation** bar when a particle/motion effect is active.
  - Action area: Stripe Checkout CTA (`Unlock & Download E-Vite ($1.99)`) when locked, or direct export buttons (**Download High-Res PNG**, **Download Transparent PNG** in Artist Pad, **Download Animated Invite `.mp4`/`.webm`**) when unlocked.
  - Localhost-only **Sandbox Test: Simulate Payment** button (`isRunningOnLocalhost()`).
- **Modals:** `AdminUploaderModal` (opened via header **Admin** button or `/admin` URL path; email/password Supabase Auth gate).

---

## 4. State, Routing & Data Persistence

- **Routing / Navigation:**
  - Lightweight state-driven SPA without React Router (`view: 'landing' | 'studio'`, `activeTab`, `isArtistPadOpen`, `isAdminOpen`).
  - `window.location.pathname === '/admin'` auto-opens `AdminUploaderModal` inside the studio view; `?payment=success&id=<eviteId>` restores the checkout draft and triggers Stripe payment verification.
- **State Management:**
  - Centralized in `App.tsx` and passed via props.
  - `useHistoryState<EviteDesign>` provides Undo/Redo for all invite edits; `ArtistPadCanvas` manages its own canvas snapshot Undo/Redo stack (`ref` imperative handle).
  - Theme state (`night` | `paper`) syncs to `document.documentElement.dataset.iqcTheme`.
- **Authentication & Unlock Security:**
  - `supabase.auth.getSession()` + `onAuthStateChange` in `App.tsx` controls `isAdminSignedIn`.
  - Public buyers are strictly locked (`isPaid: false`) until `eviteService.checkIsPaid(id)` confirms `is_paid === true` in Supabase `public.evites` (written by `stripe-webhook.js`).
  - `isUnlockedForDownload = design.isPaid || (isAdminSignedIn && isAdminSandboxEnabled)`. Public buyers reset to defaults after download; Admin Sandbox downloads preserve the active workspace.
- **Persistence:**
  - **Supabase Postgres + Storage (`template-backgrounds` bucket):** `public.evites`, `public.templates`, `public.custom_frames`, `public.custom_elements` (`item_kind: 'element' | 'sticker'`), `public.custom_particle_overlays`.
  - **`localStorage` / `sessionStorage`:**
    - `iqc_saved_elements`, `iqc_saved_stickers`, `iqc_artist_pad_drafts` (user-saved assets & drafts)
    - `iqc_quick_swatches` (customizable 8-slot Quick Swatches in `SpectrumColorPicker`)
    - `iqc_ai_bg_gen_count` (customer 2-generation cap in `aiBackgroundService.ts`)
    - Checkout draft storage in `eviteService.ts` (cleared on normal page load; never persists `isPaid: true`).

---

## 5. Current Features & Known Limitations / TODOs

### Current Features
- **Templates & Picture Frames:** Static image, animated GIF, and looping video backgrounds; built-in + custom transparent picture frames (auto corner-color knockout), photo upload/pan/pinch-to-zoom (`0.25x–3.00x`), dismissible/mobile-docked frame toolbar, and Category + Holiday Sub-Category + Featured Spotlight browsing.
- **Typography & Layouts:** 10 text layout presets, independent Title/Body font & boldness sliders (`100–900` with proportional `-webkit-text-stroke` faux-bold), metallic foil/glow/letterpress effects, and text backdrops.
- **Color Picker:** Mobile-ready pointer drag-and-drop from Recent colors to 8 persistent Quick Swatches, swatch reordering, and removable Recent colors.
- **Elements, Stickers & Motion:** Separate Elements and Stickers tabs, per-element keyframe animations, 5 built-in 60fps canvas particle overlays + Custom Particle Overlay builder, and two category-locked AI generators.
- **Standalone AI Artist Pad:** 5 brushes, Eraser, Fill, Eyedropper, 4 shapes, tracing guide, separate draggable text layer with 9 Artistic Text Styles + `Custom Style...` (with color tint sync) + `✨ AI Stylize Text`, AI Enhance Drawing (protects text), AI Sketch/Line Art generator, and PNG / Transparent PNG exports.
- **Exports & Admin:** 3x PNG export, 30fps `.mp4`/`.webm` animated video export, Stripe Checkout watermark lock, authenticated `/admin` CRUD publisher, and **Admin Sandbox Mode**.

### Known Limitations / TODOs
- **Serverless Functions in Plain `vite dev`:** `/.netlify/functions/*` endpoints (AI generators, Stripe Checkout) require `netlify dev` or a deployed Netlify environment; plain `npm run dev` serves frontend + Supabase only.
- **Bundle Size:** Production build produces a single ~990 KB JS chunk (`index-*.js`); code-splitting (`React.lazy` for `AdminUploaderModal` and `ArtistPadPanel`/`ArtistPadCanvas`) is a good future optimization.
- **Client-Side AI Quotas:** The 2-generation customer limit on `AiBackgroundGenerator` is stored in `localStorage` (not server-enforced), and `create-ai-artist` / `create-ai-asset` do not enforce server-side rate limiting.
- **Video Export Codec Variance:** `animatedExportService.ts` relies on browser `MediaRecorder` support (outputs `.mp4` on Safari/supported Chromium or falls back to `.webm`).
- **Supabase Auth Role Check:** Any authenticated Supabase user session is currently treated as admin (`Boolean(session?.user)`); if public customer accounts are ever added, an explicit admin role/email allowlist check should be enforced in both client and RLS policies.
