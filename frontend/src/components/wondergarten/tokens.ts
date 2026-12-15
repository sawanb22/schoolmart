export const WONDERGARTEN_COLORS = {
  canvas: '#fbfbf9',
  surface: '#ffffff',
  surfaceWarm: '#f6f4ee',
  surfaceStudio: '#f6f6f4',
  ink: '#1a2b49',
  inkBody: '#525f75',
  inkMuted: '#5a667a',
  sun: '#f6cf46',
  sunHover: '#ecc12e',
  sky: '#dceaf7',
  skySoft: '#e6f1fb',
  mint: '#d4ebe0',
  lavender: '#e6eaf0',
  focusRing: '#0057a8',
  danger: '#b91c1c',
} as const;

export type WgColorToken = keyof typeof WONDERGARTEN_COLORS;

export const WONDERGARTEN_TONES = [
  'sun',
  'sky',
  'mint',
  'lavender',
  'navy',
  'surface',
] as const;

export type WgTone = (typeof WONDERGARTEN_TONES)[number];

export const WONDERGARTEN_SURFACES = [
  'canvas',
  'warm',
  'sky',
  'navy',
  'white',
] as const;

export type WgSurface = (typeof WONDERGARTEN_SURFACES)[number];

export const WONDERGARTEN_BREAKPOINTS = {
  mobile: 360,
  tablet: 768,
  desktop: 1440,
} as const;

export type WgBreakpoint = keyof typeof WONDERGARTEN_BREAKPOINTS;

export const WONDERGARTEN_TYPOGRAPHY = {
  bodyFont: "'Plus Jakarta Sans', 'Poppins', sans-serif",
  headingFont: "'Poppins', 'Plus Jakarta Sans', sans-serif",
} as const;
