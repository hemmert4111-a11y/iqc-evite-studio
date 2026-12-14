import type { InfoTooltipBullet } from '../components/shared/InfoTooltip';

export type StudioHelpGuideKey =
  | 'templates'
  | 'details'
  | 'type'
  | 'frames'
  | 'elements'
  | 'stickers'
  | 'artistPad';

export interface StudioHelpGuide {
  title: string;
  description: string;
  bullets: InfoTooltipBullet[];
}

export const STUDIO_HELP_GUIDES: Record<StudioHelpGuideKey, StudioHelpGuide> = {
  templates: {
    title: 'How to Use Templates & Canvas',
    description:
      'Choose your card orientation and background artwork before styling text and extras.',
    bullets: [
      {
        label: 'Pick Your Size',
        text: 'Choose 5:7 Invite, 7:5 Landscape, or 9:16 Story.',
      },
      {
        label: 'Browse Backgrounds',
        text: 'Filter templates by category, Holiday sub-category, or Featured Spotlight.',
      },
      {
        label: 'Upload or Generate',
        text: 'Upload your own background (drag onto a category pill to save) or generate a custom AI background.',
      },
      {
        label: 'Fine-Tune Canvas',
        text: 'Adjust background dimmer, zoom, and pan so your invitation text pops.',
      },
    ],
  },
  details: {
    title: 'How to Use Details',
    description:
      'Add your event wording, arrange the layout in one click, or draft copy with AI.',
    bullets: [
      {
        label: 'Event Copy & Visibility',
        text: "Type your wording or click the Eye icon to hide any field you don't need.",
      },
      {
        label: '10 Text Layout Presets',
        text: 'Pick a preset to arrange your card in one click, or switch to Unlinked Layers.',
      },
      {
        label: 'Direct Card Editing',
        text: 'Double-click any text on the card to edit in place, or click + Add Text Box for extra notes.',
      },
      {
        label: 'AI Wording Assistant',
        text: 'Expand AI Wording Assistant to draft 3 custom options while keeping your date, time, and location.',
      },
    ],
  },
  type: {
    title: 'How to Use Type',
    description:
      'Pair designer fonts, apply metallic or artistic finishes, and dial in precision spacing.',
    bullets: [
      {
        label: 'Fonts & Pairings',
        text: 'Tap a 1-Click Designer Font Pairing or customize Headline and Body fonts, sizes, and boldness.',
      },
      {
        label: 'Colors & Finishes',
        text: 'Apply Solid or Gradient colors and Artistic Finishes (Gold Foil, Neon, Watercolor, Glitter, 3D Emboss, Letterpress).',
      },
      {
        label: 'Spacing, Curve & FX',
        text: 'Fine-tune Letter Spacing, Line Height, Alignment, Case, Curve / Arch, Outline, and Drop Shadow.',
      },
    ],
  },
  frames: {
    title: 'How to Use Frames & Colors',
    description:
      'Coordinate your color palette in one click and layer decorative photo frames.',
    bullets: [
      {
        label: '4-Color Palettes',
        text: 'Click a Solid or Gradient palette to coordinate Headline, Accent, Body, and Frame colors together.',
      },
      {
        label: 'Borders & Photo Frames',
        text: 'Add card borders or layer a Custom Transparent Frame Overlay over a photo.',
      },
      {
        label: 'Perfect Photo Fit',
        text: 'Match the Photo Cutout Shape (Arch, Circle, Heart, etc.) and adjust Inner Photo Mask Scale to fit your photo cleanly.',
      },
    ],
  },
  elements: {
    title: 'How to Use Elements & Overlays',
    description:
      'Layer decorative accents, falling particle animations, and custom uploaded elements.',
    bullets: [
      {
        label: 'Accents & Motion Overlays',
        text: 'Add decorative flourishes or turn on 22+ Animated Particle Overlays (with Speed, Density, Tint, and AI Particle Generator).',
      },
      {
        label: 'AI Styles & Restyle',
        text: 'Generate custom elements in 16 Artistic Styles or click Restyle on line-art items.',
      },
      {
        label: 'Upload & Organize',
        text: 'Upload your own elements (with background removal) and drag them onto Category & Sub-Category pills to save.',
      },
    ],
  },
  stickers: {
    title: 'How to Use Stickers',
    description:
      'Decorate your invite with expressive party icons, custom AI stickers, or your own uploads.',
    bullets: [
      {
        label: 'Place & Animate',
        text: 'Tap party or holiday stickers to place them on your card, then drag, resize, or animate them.',
      },
      {
        label: 'Generate or Upload',
        text: 'Generate custom die-cut stickers in 16 Artistic Styles or use Upload My Own Sticker.',
      },
      {
        label: 'Organize Favorites',
        text: 'Save and organize favorites into Categories & Sub-Categories for quick reuse.',
      },
    ],
  },
  artistPad: {
    title: 'How to Use AI Artist Pad',
    description:
      'Draw custom art in this standalone workspace—your invitation stays safely saved while you work.',
    bullets: [
      {
        label: 'Pro Brushes & Precision',
        text: 'Use 9 Pro Brushes (including Stamps), Stabilizer, 5-Mode Symmetry, Guides, and 50%–400% Zoom & Pan.',
      },
      {
        label: 'Layers, FX & Text',
        text: 'Build up to 10 Layers with Blend Modes & Alpha Lock, add Sticker Outlines/Glow FX, and keep text on a Separate Artistic Text Layer.',
      },
      {
        label: 'Send Straight to Studio',
        text: 'Send finished art straight back to your invite as a Background, Picture Frame, Element, or Sticker.',
      },
    ],
  },
};
