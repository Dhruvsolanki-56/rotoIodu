/**
 * Design tokens — mirrors the web dashboard's monochrome "stone/neutral"
 * aesthetic. Mono base, with a small set of light accent colors reserved
 * for charts and status that read well against the mono surfaces.
 */

export const colors = {
  // ── Mono surfaces ──────────────────────────────────────────────────────────
  bg: '#fafaf9', // stone-50 — app background
  surface: '#ffffff', // white cards
  surfaceAlt: '#f5f5f4', // stone-100 — subtle fills, tab tracks
  surfaceSunken: '#fafaf9',

  // ── Borders ────────────────────────────────────────────────────────────────
  border: '#e7e5e4', // stone-200
  borderSoft: '#f0efee', // ~stone-200/60
  borderStrong: '#d6d3d1', // stone-300

  // ── Ink (text) ─────────────────────────────────────────────────────────────
  ink: '#1c1917', // stone-900 — primary text + primary buttons
  inkSoft: '#44403c', // stone-700
  muted: '#78716c', // stone-500
  faint: '#a8a29e', // stone-400
  ghost: '#d6d3d1', // stone-300

  onInk: '#ffffff', // text on dark buttons

  // ── Light accents (reserved for charts / status) ───────────────────────────
  // Soft, desaturated tones that sit calmly on a mono canvas.
  accent: {
    violet: '#a78bfa', // violet-400
    violetSoft: '#ede9fe', // violet-100
    emerald: '#34d399', // emerald-400
    emeraldSoft: '#d1fae5', // emerald-100
    amber: '#fbbf24', // amber-400
    amberSoft: '#fef3c7', // amber-100
    sky: '#38bdf8', // sky-400
    skySoft: '#e0f2fe', // sky-100
    rose: '#fb7185', // rose-400
    roseSoft: '#ffe4e6', // rose-100
  },

  // ── Status semantics ───────────────────────────────────────────────────────
  win: '#059669', // emerald-600
  winSoft: '#ecfdf5', // emerald-50
  pending: '#d97706', // amber-600
  pendingSoft: '#fffbeb', // amber-50
  lose: '#e11d48', // rose-600
  loseSoft: '#fff1f2', // rose-50
} as const;

// Ordered palette for multi-series charts — light, mono-friendly.
export const chartPalette = [
  colors.accent.violet,
  colors.accent.sky,
  colors.accent.emerald,
  colors.accent.amber,
  colors.accent.rose,
  colors.faint,
];

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
} as const;

// Type scale — restrained weights; one focal bold reserved for hero numbers.
export const type = {
  display: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h1: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.2 },
  h3: { fontSize: 15, fontWeight: '600' as const },
  body: { fontSize: 14, fontWeight: '400' as const },
  bodyStrong: { fontSize: 14, fontWeight: '600' as const },
  small: { fontSize: 12, fontWeight: '400' as const },
  // Small tracked label — calmer than the old heavy uppercase.
  label: { fontSize: 10.5, fontWeight: '600' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
} as const;

export const shadow = {
  // Soft, low shadows — calm and consistent across every surface.
  card: {
    shadowColor: '#1c1917',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#1c1917',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
} as const;

export const theme = { colors, chartPalette, radius, spacing, type, shadow };
export type Theme = typeof theme;
