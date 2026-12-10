import type { ColorThemePreset } from '../types/evite';

/**
 * Curated 4-color complementary stationery palettes.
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
