# IQC Digital E-Vite Studio — App Guide

A plain-English guide to how the **IQC Digital E-Vite Studio** (`iqcevitestudio.netlify.app`) is organized, where every screen and tool lives, and how everything connects—made for planning new features.

---

## 1. What the App Does & What It's Built With

**What it does:**
IQC Digital E-Vite Studio is an online design studio where visitors create custom digital invitations (for holidays, weddings, birthdays, baby showers, graduations, and custom events), add photos in decorative frames, apply animated falling effects, and draw or generate custom artwork in a standalone **AI Artist Pad**. Public visitors see a watermarked preview until they pay **$1.99** via Stripe to unlock clean downloads. When you sign in as the Admin, you get an **Admin Sandbox Mode** with no watermarks, unlimited AI, direct downloads to your PC, and a built-in publisher to upload new templates, frames, elements, stickers, and particle overlays.

**What it's built with:**
- **React + TypeScript + Vite** (`package.json`, `vite.config.ts`) — runs the interactive website and builds it for publishing.
- **Tailwind CSS** (`src/index.css`, `src/styles/iqc-theme.css`) — handles colors, spacing, and the **Night / Paper** themes.
- **Lucide Icons** — provides the crisp icons on buttons and toolbars.
- **Supabase** (`src/lib/supabase.ts`, `supabase/schema.sql`) — stores your published templates, frames, elements, stickers, particle overlays, admin login, and paid order receipts.
- **Stripe** (`netlify/functions/create-checkout.js`, `netlify/functions/stripe-webhook.js`) — handles the $1.99 checkout and unlocks watermark-free downloads.
- **Google Gemini AI** (via Netlify serverless functions in `netlify/functions/`) — powers AI background generation, AI Elements/Stickers, and the AI Artist Pad assistant.
- **Netlify** (`netlify.toml`) — hosts the live website and runs the behind-the-scenes AI and Stripe helper functions.

---

## 2. Map of the App (Screen by Screen)

### Entry Screen
- **Landing Page** (`src/components/LandingPage.tsx`): The welcome page visitors see first. Clicking the main button enters the Studio.

### Top Header Bar (`src/App.tsx`)
Always pinned at the top of the Studio:
- **Left side:** The **IQC Logo** (click to go back to the Landing Page) and *Digital E-Vite Studio* title.
- **Right side:**
  - **Admin Sandbox Mode (ON/OFF):** Only appears when you are signed in as Admin. Turns off all watermarks, unlocks unlimited AI, and lets you download files straight to your PC without paying Stripe.
  - **Preview Status Badge:** Shows *Watermarked preview*, *Admin Sandbox Unlocked*, or *Unlocked for download*.
  - **AI Artist Pad button:** Click to switch the whole studio into the standalone **AI Artist Pad** drawing & lettering workspace (click again or click **Back to Studio** to return).
  - **Reset button:** Resets the current invite back to defaults.
  - **Admin button:** Opens the **Admin Publisher** popup window (also opens automatically if you visit `/admin`).
  - **Night / Paper toggle:** Switches between dark navy-and-gold (**Night**) and light stationery (**Paper**) themes.

### Main Workspace (2 Columns in `src/App.tsx`)

#### Right Column: Live Preview & Downloads
- **Top Toolbar:** **Undo** and **Redo** buttons, plus the card size badge (`5:7 Invite` or `9:16 Story`) or **Exit Artist Pad** button.
- **Live Canvas:**
  - In normal mode, shows the interactive invitation card (`src/components/EvitePreviewCard.tsx`) with animated particle effects (`src/components/MotionOverlayCanvas.tsx`). You can click and drag stickers, frames, and photos directly on the card.
  - In **AI Artist Pad** mode, switches into the interactive drawing & lettering canvas (`src/components/ArtistPadCanvas.tsx`) that works with mouse, touch, and Apple Pencil.
- **Replay Animation Bar:** Appears below the card whenever an animated effect is active.
- **Unlock / Download Buttons:**
  - **Locked (public visitors):** Shows **Unlock & Download E-Vite ($1.99)** via Stripe.
  - **Unlocked (paid buyers or Admin Sandbox Mode):** Shows **Download High-Res PNG**, **Download Animated Invite (.mp4 / .webm)** (when animations/videos are used), and **Download Transparent PNG** (inside AI Artist Pad).

#### Left Column: Normal E-Vite Studio (`src/components/StudioSidebar.tsx`)
Organized into **6 tabs**:
1. **Templates (`src/components/tabs/TemplatesTab.tsx`)**
   - Switch between **Background Templates** and **Picture Frames** using the Category Dropdown (Featured Spotlight, Holidays + sub-categories, Weddings, Birthdays, Baby Shower, Graduation, Custom).
   - Includes **Upload Your Own Background/Frame** (with automatic background removal for frames), the collapsible **Generate Custom AI Background** box (`src/components/AiBackgroundGenerator.tsx`), canvas aspect ratio (`5:7` or `9:16`), background dimmer, and background zoom/pan.
2. **Details (`src/components/tabs/DetailsTab.tsx`)**
   - Edit event text (title, subtitle, date, time, location, RSVP) and choose from **10 Text Layout Presets** (Classic Centered, Editorial Split, Modern Left, Arched Header, Ticket/Pass, Top & Bottom Split, Monogram Crest, Asymmetric Cascade, Bold Poster Stack, Ribbon Badge).
3. **Type (`src/components/tabs/TypographyTab.tsx`)**
   - Pick separate **Headline** and **Body** fonts (`src/components/FontStyleDropdown.tsx`), adjust sizes, adjust **Font Boldness** sliders (`100–900` with extra faux-bold thickness for thin fonts), choose text finishes (Gold Foil, Rose Gold, Silver, Glow, Letterpress), and add text backdrops.
4. **Frames (`src/components/tabs/ColorFrameTab.tsx`)**
   - Pick preset color themes, customize Headline/Body/Accent/Border colors with the **Color Picker** (`src/components/SpectrumColorPicker.tsx`, which includes editable Quick Swatches and drag-and-drop Recent colors), add card borders, and fine-tune placed picture frames (photo zoom, pan, cutout shape, mask scale).
5. **Elements (`src/components/tabs/ElementsTab.tsx`)**
   - Browse decorative flourishes, dividers, and the **5 Built-In Animated Particle Overlays** (Snowflakes, Confetti, Blowing Ribbons, Rose Petals, Stars) plus the **Custom Animated Particle Overlay Builder**.
   - Includes **Upload Custom Element**, **Save Locally**, **Download Custom**, **Publish to Templates** (Admin), per-element animations, and the **Elements AI Generator**.
6. **Stickers (`src/components/tabs/ElementsTab.tsx` in sticker mode)**
   - Same clean layout dedicated to expressive party icons and holiday stickers, with **Upload**, **Save Locally**, **Download Custom**, **Publish** (Admin), animations, and the **Stickers AI Generator**.

#### Left Column: Standalone AI Artist Pad (`src/components/ArtistPadPanel.tsx`)
Opened by clicking **AI Artist Pad** in the top header:
- **Drawing Tools:** 5 brushes (Pencil, Ink Pen, Calligraphy, Watercolor, Marker), Eraser, Paint Bucket Fill, Eyedropper, 4 shapes (Line, Circle, Rect, Star), brush size & opacity sliders, paper color (Cream, White, Navy, Clear), and synced Color Picker.
- **Separate Text Layer:** Add draggable typed text that stays separate from drawings so AI never scrambles your spelling. Includes **9 Artistic Text Styles** (Gold Foil, Rose Gold, Chrome, Watercolor, Neon, 3D Emboss, Comic Ink, Glitter, Solid) + **Custom Style...** (with color tint sync) and **✨ AI Stylize Text**.
- **AI Artist Assistant:** Pick from 14 artistic styles (including **Custom Style...**), then click **AI Enhance Drawing (Protect Text)** or **AI Generate Sketch / Line Art**.
- **Tracing Guide & Actions:** Upload a tracing reference image with opacity slider, **Use as Card Background**, **Save as Transparent Sticker/Element**, **Save Draft Locally**, or **Publish Template / Element** to Supabase (Admin).

### Admin Publisher Popup (`src/components/AdminUploaderModal.tsx`)
Opened by clicking **Admin** in the header (or going to `/admin`). Sign in with your Supabase email and password to upload, categorize, ⭐ Feature, or delete:
- Background Templates (images, GIFs, or looping videos — with optional pre-attached custom frames)
- Reusable Custom Picture Frames (auto-transparent background removal)
- Custom Elements & Stickers
- Custom Animated Particle Overlays

---

## 3. How Things Stay Saved & Connected

- **Switching screens & tabs:** Everything runs on a single fast page (`src/App.tsx`). Clicking tabs, opening **AI Artist Pad**, or opening **Admin** simply swaps which panel is shown—no page reloads.
- **Undo & Redo:** Every edit on an invitation is tracked by `src/hooks/useHistoryState.ts`. Drawings in the Artist Pad keep their own Undo/Redo snapshots inside `src/components/ArtistPadCanvas.tsx`.
- **Saved in your browser (`localStorage`):**
  - Your custom **Quick Swatches** in the Color Picker (`iqc_quick_swatches`).
  - Your locally saved **Elements**, **Stickers**, and **Artist Pad Drafts** (`iqc_saved_elements`, `iqc_saved_stickers`, `iqc_artist_pad_drafts`).
  - Public visitor AI background counter (`iqc_ai_bg_gen_count`, capped at 2 free tries unless Admin Sandbox Mode is ON).
- **Saved in the cloud (Supabase):**
  - All published templates, custom frames, elements, stickers, and particle overlays live in Supabase database tables and the `template-backgrounds` storage bucket (`src/services/templateService.ts`).
  - When a buyer clicks **Unlock & Download ($1.99)**, their draft is temporarily saved, they pay on Stripe, and Stripe notifies `netlify/functions/stripe-webhook.js` to mark the order as paid in Supabase. When the buyer returns (`?payment=success`), the app double-checks Supabase before removing the watermark (`src/services/eviteService.ts`).

---

## 4. Main Files to Know

- `src/App.tsx` — The "brain" of the app: holds the main layout, top header, Admin Sandbox Mode, Undo/Redo, and PNG/Video download buttons.
- `src/components/StudioSidebar.tsx` — Holds the 6 left-hand studio tabs.
- `src/components/EvitePreviewCard.tsx` — Draws the live invitation card, all 10 text layouts, photo frames, stickers, and the preview watermark.
- `src/components/ArtistPadPanel.tsx` & `src/components/ArtistPadCanvas.tsx` — All controls and the interactive drawing/text canvas for the standalone **AI Artist Pad**.
- `src/components/AdminUploaderModal.tsx` — The password-protected `/admin` dashboard for publishing and managing all studio assets.
- `src/components/tabs/TemplatesTab.tsx`, `DetailsTab.tsx`, `TypographyTab.tsx`, `ColorFrameTab.tsx`, `ElementsTab.tsx` — Each individual tab inside the left studio panel.
- `src/components/SpectrumColorPicker.tsx` & `src/components/TouchSlider.tsx` — Reusable mobile-friendly color picker and 44px touch sliders used across the app.
- `src/services/templateService.ts` & `src/services/eviteService.ts` — Talk to Supabase to load/save templates, assets, and payment unlock status.
- `src/services/animatedExportService.ts` & `src/utils/motionEngine.ts` — Power the 60fps falling particle overlays and export animated `.mp4`/`.webm` videos.
- `src/utils/artistTextStyles.ts` & `src/utils/frameTransparency.ts` — Handle metallic/artistic text finishes and automatic transparent background removal.
- `netlify/functions/` (`create-ai-bg.js`, `create-ai-asset.js`, `create-ai-artist.js`, `create-checkout.js`, `stripe-webhook.js`) — The secure server-side helpers for Gemini AI and Stripe payments.

---

## 5. Current Status

### Working Well Right Now
- Full invitation studio (6 tabs, 10 text layouts, photo frames with auto-transparency & pinch-to-zoom, mobile-friendly touch sliders, and drag-and-drop color swatches).
- Standalone **AI Artist Pad** accessible from the top header with brushes, shapes, separate artistic text layer, Custom Text Style, and AI drawing/lettering tools.
- Animated particle overlays (5 built-in + custom sprite builder) and per-element animations with matching High-Res PNG and Animated Video exports.
- Authenticated **Admin Sandbox Mode** (watermark-free preview, unlimited AI, direct PNG / Transparent PNG / Video downloads without losing your workspace) while keeping the public $1.99 Stripe paywall protected.

### Known Quirks & Things to Keep in Mind When Planning New Features
- **AI & Stripe need Netlify to run:** When testing locally with plain `npm run dev`, the UI and Supabase work, but AI buttons and Stripe Checkout need either `netlify dev` or a live Netlify deploy to run `netlify/functions/`.
- **Large central files:** `src/App.tsx` (~2,200 lines) and `src/components/EvitePreviewCard.tsx` (~2,600 lines) do a lot of heavy lifting. Adding big new features is cleaner when we build them in separate helper files/components rather than growing those two files too much.
- **Video export format varies by browser:** Animated video downloads save as `.mp4` on browsers that support it (like Safari and newer Chrome) and automatically fall back to `.webm` on others.
- **Admin check:** Right now, any signed-in Supabase account is treated as Admin. If you ever add regular customer accounts later, we should add a specific admin email or role check before turning on customer sign-ups.
- **App bundle size:** Everything currently loads in one JavaScript bundle (~990 KB); splitting heavy tools like the Admin popup and Artist Pad so they only load when clicked is an easy future speedup.
