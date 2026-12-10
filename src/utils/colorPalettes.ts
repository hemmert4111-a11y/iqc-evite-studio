import type { ColorThemePreset } from '../types/evite';
import { toCssLinearGradient } from './colorGradients';

/**
 * Curated 4-color complementary stationery palettes (Solid).
 * Each palette assigns 4 distinct, coordinated colors:
 * 1. headlineColor — Primary event title / heading
 * 2. accentColor   — Dividers, badges, monograms & accent details
 * 3. bodyColor     — Date, time, venue, and RSVP copy
 * 4. frameColor    — Decorative border frame & accent framing
 */
export const STUDIO_COLOR_PALETTES: ColorThemePreset[] = [
  {
    id: 'forest-heirloom',
    label: 'Forest & Gold',
    headlineColor: '#1B3B2B',
    accentColor: '#C59B38',
    bodyColor: '#365243',
    frameColor: '#8B6A2B',
  },
  {
    id: 'midnight-gold',
    label: 'Midnight Gold',
    headlineColor: '#F3D89B',
    accentColor: '#38BDF8',
    bodyColor: '#F5EFE4',
    frameColor: '#C8A23A',
  },
  {
    id: 'ivory-noir',
    label: 'Noir Editorial',
    headlineColor: '#18181B',
    accentColor: '#B45309',
    bodyColor: '#475569',
    frameColor: '#9CA3AF',
  },
  {
    id: 'oxblood-velvet',
    label: 'Oxblood Velvet',
    headlineColor: '#782230',
    accentColor: '#C9973E',
    bodyColor: '#4A2C32',
    frameColor: '#A65D6A',
  },
  {
    id: 'champagne-light',
    label: 'Ivory & Pearl',
    headlineColor: '#FFFDF8',
    accentColor: '#E5C567',
    bodyColor: '#E2E8F0',
    frameColor: '#F4C2C2',
  },
  {
    id: 'coastal-navy',
    label: 'Deep Ink Navy',
    headlineColor: '#0F1C2E',
    accentColor: '#2D7D7A',
    bodyColor: '#334155',
    frameColor: '#C49A45',
  },
  {
    id: 'blush-romance',
    label: 'Blush & Sage',
    headlineColor: '#7A3E48',
    accentColor: '#5B8266',
    bodyColor: '#4B3B3F',
    frameColor: '#D9A7B0',
  },
  {
    id: 'terracotta-sun',
    label: 'Terracotta Sun',
    headlineColor: '#8C3B24',
    accentColor: '#D49A3A',
    bodyColor: '#4A342C',
    frameColor: '#5A7362',
  },
  {
    id: 'winter-garnet',
    label: 'Holiday Garnet',
    headlineColor: '#8B1E2B',
    accentColor: '#1E563A',
    bodyColor: '#2F2729',
    frameColor: '#C9A24B',
  },
];

/**
 * Curated 4-slot Gradient Palettes for one-click coordinated linear gradients
 * across Headline, Accent, Body, and Border Frame.
 */
export const STUDIO_GRADIENT_PALETTES: ColorThemePreset[] = [
  {
    id: 'grad-sunset-gold',
    label: 'Sunset Gold',
    headlineColor: toCssLinearGradient({ colors: ['#B45309', '#D97706', '#F59E0B'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#F59E0B', '#FDE68A'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#572E14', '#92400E'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#D97706', '#FBBF24', '#92400E'], angle: 135 }),
  },
  {
    id: 'grad-rose-champagne',
    label: 'Rose Champagne',
    headlineColor: toCssLinearGradient({ colors: ['#9D174D', '#D9778A', '#F4C2C2'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#C98278', '#FDE8E1'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#5E3A42', '#8B4A58'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#E7ABA0', '#C98278', '#F7CFC4'], angle: 135 }),
  },
  {
    id: 'grad-midnight-aurora',
    label: 'Midnight Aurora',
    headlineColor: toCssLinearGradient({ colors: ['#1E3A8A', '#2563EB', '#38BDF8'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#38BDF8', '#A855F7'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#0F1C2E', '#1E3A8A'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#2563EB', '#38BDF8', '#818CF8'], angle: 135 }),
  },
  {
    id: 'grad-royal-emerald',
    label: 'Royal Emerald',
    headlineColor: toCssLinearGradient({ colors: ['#064E3B', '#059669', '#34D399'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#C8A23A', '#F3D89B'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#14362B', '#1B5E3A'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#059669', '#D4AF37', '#065F46'], angle: 135 }),
  },
  {
    id: 'grad-berry-velvet',
    label: 'Berry Velvet',
    headlineColor: toCssLinearGradient({ colors: ['#782230', '#BE185D', '#EC4899'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#D4AF37', '#F472B6'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#4A1D2B', '#831843'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#9D174D', '#D4AF37', '#782230'], angle: 135 }),
  },
  {
    id: 'grad-lavender-dusk',
    label: 'Lavender Dusk',
    headlineColor: toCssLinearGradient({ colors: ['#4C1D95', '#7C3AED', '#C084FC'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#A855F7', '#F0ABFC'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#3B1F6B', '#5B21B6'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#7C3AED', '#E879F9', '#4C1D95'], angle: 135 }),
  },
  {
    id: 'grad-warm-copper',
    label: 'Warm Copper',
    headlineColor: toCssLinearGradient({ colors: ['#7C2D12', '#C2410C', '#FB923C'], angle: 135 }),
    accentColor: toCssLinearGradient({ colors: ['#EA580C', '#FDBA74'], angle: 90 }),
    bodyColor: toCssLinearGradient({ colors: ['#4A2518', '#7C2D12'], angle: 135 }),
    frameColor: toCssLinearGradient({ colors: ['#C2410C', '#F59E0B', '#7C2D12'], angle: 135 }),
  },
];

