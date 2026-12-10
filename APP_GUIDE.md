# IQC Digital E-Vite Studio — App Guide

A plain-English guide to how **IQC Digital E-Vite Studio** (`iqcevitestudio.netlify.app`) is organized, where every screen and tool lives, and how everything connects—made for planning new features.

---

## 1. What the App Does & What It's Built With

**What it does:**
IQC Digital E-Vite Studio is an online design studio where visitors create custom digital invitations (for holidays, weddings, birthdays, baby showers, graduations, and custom events), add photos inside decorative frames, layer animated falling particle effects, and draw or paint original artwork in a full-featured standalone **AI Artist Pad** (with layers, blend modes, pro brushes, symmetry, zoom & pan, lasso selection, sticker FX, and custom stamps). Public visitors can design freely in the app, but every file download to their device is locked behind a **\$1.99** Stripe payment with a preview watermark. When you sign in as Admin, you unlock **Admin Sandbox Mode** (no watermarks, unlimited AI, direct downloads to your PC, and quick publishing to Supabase).

**What it's built with:**
- **React + TypeScript + Vite** (`package.json`, `vite.config.ts`) — powers the interactive website and builds it for hosting.
- **Tailwind CSS** (`src/index.css`, `src/styles/iqc-theme.css`) — handles colors, spacing, and the **Night / Paper** themes.
- **Lucide Icons** — provides the crisp icons on buttons and toolbars.
- **Supabase** (`src/lib/supabase.ts`, `supabase/schema.sql`) — stores published templates, frames, elements, stickers, particle overlays, admin login, and verified paid orders.
- **Stripe** (`netlify/functions/create-checkout.js`, `netlify/functions/stripe-webhook.js`) — handles the \$1.99 checkout and unlocks watermark-free downloads.
- **Google Gemini AI** (via Netlify serverless functions in `netlify/functions/`) — powers AI backgrounds, AI Elements/Stickers, AI drawing enhancement, sketch line art, and AI stylized lettering.
- **Netlify** (`netlify.toml`) — hosts the live site and runs the behind-the-scenes AI and Stripe functions.

---

## 2. Map of the App (Screen by Screen)

### Entry Screen
- **Landing Page** (`src/components/LandingPage.tsx`): The welcome page visitors see first. Clicking the main button enters the Studio.

### Top Header Bar (`src/App.tsx`)
Always pinned at the top of the Studio:
- **Left side:** The **IQC Logo** (returns to Landing Page) and *Digital E-Vite Studio* title.
- **Right side:**
  - **Admin Sandbox Mode (ON/OFF):** Only appears when you are signed in as Admin. Turns off all watermarks, unlocks unlimited AI, and enables direct PC downloads without paying Stripe. Turning it OFF lets you test the exact locked public visitor experience.
  - **Preview Status Badge:** Shows *Watermarked preview*, *Admin Sandbox Unlocked*, or *Unlocked for download*.
  - **AI Artist Pad button:** Switches the workspace into the standalone **AI Artist Pad** drawing & lettering studio (click again or click **Back to Studio** to return).
  - **Reset button:** Resets the current invite back to defaults.
  - **Admin button:** Opens the **Admin Publisher** popup (also opens automatically if you visit `/admin`).
  - **Night / Paper toggle:** Switches between dark navy-and-gold (**Night**) and light stationery (**Paper**) themes.

### Main Workspace (2 Columns in `src/App.tsx`)

#### Right Column: Live Preview & Downloads
- **Top Toolbar:** **Undo** and **Redo** buttons, plus the card size badge (`5:7 Invite` or `9:16 Story`) or **Exit Artist Pad** button.
- **Live Canvas:**
  - In normal Studio mode, shows the interactive invitation card (`src/components/EvitePreviewCard.tsx`) and animated particle overlay (`src/components/MotionOverlayCanvas.tsx`). You can click and drag stickers, frames, and photos directly on the card.
  - In **AI Artist Pad** mode, shows the multi-layer drawing & lettering canvas (`src/components/ArtistPadCanvas.tsx`) with a floating **Zoom & Pan toolbar** (`50%–400%`, mouse wheel zoom, Spacebar + drag pan, two-finger pinch-to-zoom, **Fit**, and **Pan** tool) plus a floating **Selection Transform bar** (**Flip H**, **Flip V**, **Duplicate**, **Delete**, **Done**) whenever a Box or Lasso selection is active.
- **Replay Animation Bar:** Appears below the card whenever an animated effect is active.
- **Unlock / Download Buttons:**
  - **Locked (public visitors):** Shows **Unlock & Download E-Vite (\$1.99)** via Stripe, and blocks right-click / drag-to-desktop image saving.
  - **Unlocked (verified paid buyers or Admin Sandbox Mode ON):** Shows **Download High-Res PNG**, **Download Animated Invite (.mp4 / .webm)** (when animations/videos are used), and **Download Transparent PNG** (inside AI Artist Pad).

#### Left Column: Normal E-Vite Studio (`src/components/StudioSidebar.tsx`)
Organized into **6 tabs**:
1. **Templates (`src/components/tabs/TemplatesTab.tsx`)**
   - Browse **Background Templates** and **Picture Frames** via the Category Dropdown (Featured Spotlight, Holidays + sub-categories, Weddings, Birthdays, Baby Shower, Graduation, Custom).
   - Includes **Upload Your Own Background/Frame** (with automatic transparent background removal for frames), **Generate Custom AI Background** (`src/components/AiBackgroundGenerator.tsx`), aspect ratio (`5:7` or `9:16`), background dimmer, and background zoom/pan.
2. **Details (`src/components/tabs/DetailsTab.tsx`)**
   - Edit event text (title, subtitle, date, time, location, RSVP) and pick from **10 Text Layout Presets** (Classic Centered, Editorial Split, Modern Left, Arched Header, Ticket/Pass, Top & Bottom Split, Monogram Crest, Asymmetric Cascade, Bold Poster Stack, Ribbon Badge).
3. **Type (`src/components/tabs/TypographyTab.tsx`)**
   - Pick separate **Headline** and **Body** fonts (`src/components/FontStyleDropdown.tsx`), adjust sizes and **Font Boldness** (`100–900` with extra faux-bold thickness for thin fonts), choose text finishes (Gold Foil, Rose Gold, Silver, Glow, Letterpress), and add text backdrops.
4. **Frames (`src/components/tabs/ColorFrameTab.tsx`)**
   - Pick color palettes, customize colors with the **Color Picker** (`src/components/SpectrumColorPicker.tsx`, with customizable drag-and-drop Quick Swatches and removable Recent colors), add card borders, and fine-tune placed picture frames (zoom, pan, cutout shape, mask scale).
5. **Elements (`src/components/tabs/ElementsTab.tsx`)**
   - Browse decorative flourishes, dividers, **5 Built-In Animated Particle Overlays** (Snowflakes, Confetti, Blowing Ribbons, Rose Petals, Stars), and the **Custom Animated Particle Overlay Builder**.
   - Includes **Upload**, **Save Locally**, paywall-locked **Download Custom**, **Publish to Templates** (Admin), per-element animations, and the **Elements AI Generator**.
6. **Stickers (`src/components/tabs/ElementsTab.tsx` in sticker mode)**
   - Same clean layout for expressive party icons and holiday stickers, with **Upload**, **Save Locally**, paywall-locked **Download Custom**, **Publish** (Admin), animations, and the **Stickers AI Generator**.

#### Left Column: Standalone AI Artist Pad (`src/components/ArtistPadPanel.tsx`)
Opened from **AI Artist Pad** in the top header and organized into **6 sub-tabs** (`src/components/artist-pad/ArtistPadSubTabs.tsx`):
1. **Draw:**
   - **9 Pro Brushes** (`src/utils/artistBrushEngine.ts`): Pencil, Ink Pen, Calligraphy, Watercolor, Marker, **Airbrush**, **Glitter / Sparkle**, **Smudge / Blend**, and **Stamp**.
   - **Custom Stamp Brush** (`src/components/artist-pad/ArtistStampsPanel.tsx`, `src/utils/artistStamps.ts`): 7 built-in stationery stamps (Botanical Leaf, Rosebud, Sparkle, Wax Heart, Confetti, Flourish, Snowflake), your own locally saved stickers/elements, **"Turn Current Layer into Stamp"**, plus Size, Spacing, Rotation/Size Jitter, and Tint controls.
   - **Select, Utilities & Shapes:** **Box Select** & **Freehand Lasso** (`src/utils/artistSelection.ts`), Eraser, Paint Bucket Fill, Eyedropper, Line, Circle, Rectangle, Star.
   - **Precision Controls:** Brush Size, Opacity, **Stabilizer (StreamLine)** smoothing slider, **Pressure / Speed Taper** toggle, paper background color (Cream, White, Navy, Clear), **Color Picker**, and **Harmonies & Curated Palettes** (`src/components/artist-pad/ArtistPalettePanel.tsx`, `src/utils/colorHarmony.ts`) with one-click **Save to Quick Swatches**.
2. **Layers (`src/components/artist-pad/LayerManagerPanel.tsx`, `src/utils/artistLayerEngine.ts`):**
   - Up to **10 independent drawing layers** with live thumbnail previews, Add, Duplicate, Merge Down, Clear Layer, Delete, inline Rename, Visibility toggle, Move Up/Down & drag-and-drop reorder, **Layer Opacity**, **7 Blend Modes** (Normal, Multiply, Screen, Overlay, Darken, Lighten, Soft Light), and **Alpha Lock** (paint strictly inside existing strokes).
3. **Guides (`src/components/artist-pad/ArtistGuidesPanel.tsx`, `src/utils/artistSymmetry.ts`):**
   - **5 Symmetry Modes** (Off, Vertical Mirror, Horizontal Mirror, 4-Way Quadrant, and Radial Mandala with **6, 8, or 12 spokes**) plus visual-only **Symmetry Lines**, **Grid Overlay** (Small / Medium / Large), and **Invite Safe-Margin Guide**—never baked into exports.
4. **FX (`src/components/artist-pad/ArtistFxPanel.tsx`, `src/utils/artistEffects.ts`):**
   - **Color Adjustments** (live-preview Hue Shift, Saturation, Brightness + Apply / Reset) and non-destructive per-layer **Sticker/Art FX** (**Die-Cut Sticker Outline** with white default & color swatches, **Drop Shadow**, and **Outer Glow**)—all included cleanly in exports.
5. **Text:**
   - Separate draggable text layer on top of drawings (protected from AI Enhance), with **9 Artistic Text Styles** + **Custom Style...** (with color tint sync), **✨ AI Stylize Text**, font, size, and boldness sliders.
6. **AI & Trace:**
   - **AI Artist Assistant** (14 artistic styles + Custom Style, **AI Enhance Drawing (Protect Text)**, **AI Generate Sketch / Line Art**) and **Tracing / Reference Guide** image uploader with opacity slider.
- **Bottom Action Bar (`src/components/artist-pad/ArtistExportBar.tsx`):**
  - Free in-app actions: **Use as Card Background**, **Send as Picture Frame**, **Save & Add as Element**, **Save & Add as Sticker**, and **Save Draft** (multi-layer project manager with **Load**, **Duplicate**, and **Delete**).
  - Paywall-locked device exports: **Unlock & Download (\$1.99)** when locked, switching to direct **High-Res PNG** and **Transparent PNG** buttons when unlocked.
  - **Admin Quick Publish:** Publish directly to Supabase **Templates**, **Frames**, **Elements**, or **Stickers** when signed in as Admin.

### Admin Publisher Popup (`src/components/AdminUploaderModal.tsx`)
Opened via **Admin** in the header (or `/admin`). Sign in with your Supabase email and password to upload, categorize, ⭐ Feature, or delete Background Templates, Reusable Picture Frames, Elements, Stickers, and Custom Particle Overlays.

---

## 3. How Things Stay Saved & Connected

- **Single-page switching:** Everything runs smoothly inside `src/App.tsx`—switching tabs, opening **AI Artist Pad**, or opening **Admin** never reloads the page.
- **Separate Undo & Redo histories:** Invitation edits use `src/hooks/useHistoryState.ts`, while the Artist Pad tracks its own full multi-layer Undo/Redo snapshots inside `src/components/ArtistPadCanvas.tsx`.
- **Saved in your browser (`localStorage`):**
  - Custom Quick Swatches (`iqc_evite_quick_swatches` / `iqc_quick_swatches`) synced live across every Color Picker and Harmony palette.
  - Locally saved Elements & Stickers (`iqc_saved_elements`, `iqc_saved_stickers`), which also automatically appear as Stamp Brushes in the Artist Pad.
  - Full multi-layer Artist Pad drafts (`iqc_artist_pad_drafts`, managed safely by `src/utils/artistDraftStorage.ts` with automatic compression and backward compatibility for older single-layer drafts).
  - Public visitor AI background counter (`iqc_ai_bg_gen_count`, 2 free tries unless Admin Sandbox Mode is ON).
- **Centralized Paywall & Cloud Saving (Supabase + Stripe):**
  - Every file download in the entire app funnels through one single gate (`src/utils/downloadGate.ts`). Nothing can download to a visitor's device unless Supabase confirms `is_paid === true` (`src/services/eviteService.ts`) or Admin Sandbox Mode is ON.
  - Clicking any locked download button saves the user's current work (including auto-saving an open Artist Pad draft) before launching Stripe Checkout (`netlify/functions/create-checkout.js`), and `netlify/functions/stripe-webhook.js` marks the order paid so returning to `?payment=success` unlocks clean downloads.
  - Published templates, frames, elements, stickers, and particle overlays live in Supabase tables and the `template-backgrounds` storage bucket (`src/services/templateService.ts`).

---

## 4. Main Files to Know

- `src/App.tsx` — Main layout, top header, Admin Sandbox Mode, Stripe checkout, and top-level export handlers.
- `src/utils/downloadGate.ts` — Single centralized paywall rule (`canDownloadFiles`, `guardedDownloadUrl`, `guardedDownloadBlob`) guarding every file download in the app.
- `src/components/StudioSidebar.tsx` — Shell for the 6 main E-Vite Studio tabs.
- `src/components/EvitePreviewCard.tsx` — Live invitation card, 10 text layouts, photo frames, stickers, watermark, and right-click/drag protection.
- `src/components/ArtistPadPanel.tsx` & `src/components/ArtistPadCanvas.tsx` — The standalone **AI Artist Pad** 6-tab panel and multi-layer interactive viewport canvas.
- `src/components/artist-pad/` — Modular Artist Pad UI panels: `ArtistPadSubTabs.tsx`, `LayerManagerPanel.tsx`, `ArtistGuidesPanel.tsx`, `ArtistFxPanel.tsx`, `ArtistStampsPanel.tsx`, `ArtistPalettePanel.tsx`, and `ArtistExportBar.tsx`.
- `src/utils/` (Artist Pad engines) — `artistLayerEngine.ts` (layers & compositing), `artistBrushEngine.ts` (8 brushes, stabilizer, taper), `artistSymmetry.ts` (5 symmetry modes & non-exporting guides), `artistSelection.ts` (box/lasso & transform), `artistEffects.ts` (Hue/Sat/Brightness & Sticker/Shadow/Glow FX), `artistStamps.ts` (stationery & custom sticker stamps), `colorHarmony.ts` (harmonies & curated palettes), `artistDraftStorage.ts` (multi-layer draft storage), `artistTextStyles.ts` (artistic lettering finishes), and `frameTransparency.ts` (auto background removal).
- `src/components/AdminUploaderModal.tsx` — Password-protected `/admin` asset publisher.
- `src/components/tabs/` — Individual E-Vite Studio tabs (`TemplatesTab.tsx`, `DetailsTab.tsx`, `TypographyTab.tsx`, `ColorFrameTab.tsx`, `ElementsTab.tsx`).
- `src/components/SpectrumColorPicker.tsx` & `src/components/TouchSlider.tsx` — Shared mobile-friendly Color Picker and 44px touch sliders.
- `src/services/` — Backend & export helpers (`templateService.ts`, `eviteService.ts`, `checkoutService.ts`, `animatedExportService.ts`, `aiBackgroundService.ts`, `aiAssetService.ts`, `aiArtistService.ts`).
- `netlify/functions/` — Secure server-side helpers for Gemini AI (`create-ai-bg.js`, `create-ai-asset.js`, `create-ai-artist.js`) and Stripe (`create-checkout.js`, `stripe-webhook.js`).

---

## 5. Current Status

### Working Well Right Now
- **Full E-Vite Studio:** 6 tabs, 10 text layouts, photo frames with auto-transparency & pinch-to-zoom, animated falling particle overlays (5 built-in + custom sprite builder), per-element animations, and High-Res PNG + Animated Video (`.mp4`/`.webm`) exports.
- **Complete 4-Phase AI Artist Studio:** Standalone header mode with 10-layer engine, 7 Blend Modes, Alpha Lock, 9 Pro Brushes (including Custom Stamp Brush), Stabilizer & Taper, 5-Mode Symmetry, Non-Exporting Guides, 50%–400% Zoom & Pan, Box/Lasso Selection & Transform, Hue/Sat/Brightness Adjustments, Die-Cut Sticker Outline / Drop Shadow / Outer Glow FX, Color Harmonies & Curated Palettes, Multi-Layer Draft Saving, and One-Click Send-to-Studio (Card Background, Picture Frame, Element, Sticker).
- **Airtight Paywall & Admin Sandbox Mode:** Every single file download across the Studio, Elements/Stickers tabs, and Artist Pad is gated by `src/utils/downloadGate.ts` with right-click/drag protection when locked, while authenticated Admins can toggle **Admin Sandbox Mode** ON/OFF anytime.

### Known Quirks & Things to Keep in Mind When Planning New Features
- **AI & Stripe need Netlify to run:** Plain `npm run dev` runs the UI and Supabase locally, while AI generators and Stripe Checkout require `netlify dev` or a live Netlify deploy to run `netlify/functions/`.
- **Keep new features modular:** `src/App.tsx` (~2,300 lines) and `src/components/EvitePreviewCard.tsx` (~2,600 lines) are already large—new features should continue going into dedicated helper files under `src/utils/` and focused UI folders like `src/components/artist-pad/`.
- **Video export format varies by browser:** Animated video downloads save as `.mp4` on browsers that support it (Safari, newer Chrome) and fall back to `.webm` on others.
- **Admin check:** Any signed-in Supabase user session is currently treated as Admin. If public customer accounts are ever added later, add an explicit admin email or role check before enabling customer sign-ups.
- **Bundle size optimization:** Everything currently loads in a single ~1.1 MB JavaScript bundle; lazy-loading `AdminUploaderModal` and the standalone `AI Artist Pad` when clicked is an easy future speedup.
