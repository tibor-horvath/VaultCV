/**
 * Color themes for the Modern PDF layout, picked by the admin on the Branding page. The Print layout
 * has no themes: it stays black ink for printers and applicant tracking systems.
 *
 * Themes are presets, never free colors, so every text color can be tested for contrast against
 * the surface it sits on (`pdfThemes.test.ts`). Each one recolors the sidebar and the accent
 * together; the main column's neutral text colors are shared.
 *
 * Kept outside `lib/pdf/` on purpose: the CV page (download chooser thumbnail) and the admin page
 * import this eagerly, and nothing in the initial bundle may reach the react-pdf chunk.
 */
export type PdfThemeId = 'indigo' | 'teal' | 'graphite' | 'burgundy' | 'forest'

export const PDF_THEMES: readonly PdfThemeId[] = ['indigo', 'teal', 'graphite', 'burgundy', 'forest']

export const DEFAULT_PDF_THEME: PdfThemeId = 'indigo'

export function isPdfThemeId(value: unknown): value is PdfThemeId {
  return typeof value === 'string' && (PDF_THEMES as readonly string[]).includes(value)
}

/**
 * How the Modern PDF is arranged. `sidebar` is the original two-column page; `banner` and
 * `timeline` are single-column pages that read in one straight line, for applicant tracking
 * systems and narrow screens. Every theme works with every layout.
 */
export type PdfModernLayout = 'sidebar' | 'banner' | 'timeline'

export const PDF_MODERN_LAYOUTS: readonly PdfModernLayout[] = ['sidebar', 'banner', 'timeline']

export const DEFAULT_PDF_LAYOUT: PdfModernLayout = 'sidebar'

export function isPdfModernLayout(value: unknown): value is PdfModernLayout {
  return typeof value === 'string' && (PDF_MODERN_LAYOUTS as readonly string[]).includes(value)
}

export type ModernPalette = {
  ink: string
  body: string
  muted: string
  rule: string
  chipBorder: string
  surface: string
  accent: string
  accentDeep: string
  tint: string
  white: string
  sidebar: string
  sidebarText: string
  sidebarMuted: string
  sidebarLabel: string
  sidebarLink: string
  sidebarChip: string
}

/** Main-column neutrals every theme shares. */
const neutrals = {
  ink: '#0B1020',
  body: '#343A4F',
  muted: '#5A6178',
  rule: '#E4E6F0',
  chipBorder: '#D5D8E6',
  surface: '#F7F8FB',
  white: '#FFFFFF',
} as const

export const MODERN_PALETTES: Record<PdfThemeId, ModernPalette> = {
  /** VaultCV's Vault Ink sidebar and Key Indigo accent. */
  indigo: {
    ...neutrals,
    accent: '#4F46E5',
    accentDeep: '#3730A3',
    tint: '#EEF0FF',
    sidebar: '#0B1020',
    sidebarText: '#E8EAF3',
    sidebarMuted: '#9AA3BD',
    sidebarLabel: '#A5ACF8',
    sidebarLink: '#A5B4FC',
    sidebarChip: '#3A4160',
  },
  teal: {
    ...neutrals,
    accent: '#0F766E',
    accentDeep: '#115E59',
    tint: '#E4F3F0',
    sidebar: '#0A1F1D',
    sidebarText: '#E3F1EE',
    sidebarMuted: '#93B5AF',
    sidebarLabel: '#7DD3C8',
    sidebarLink: '#99E6DA',
    sidebarChip: '#2B4744',
  },
  graphite: {
    ...neutrals,
    accent: '#475569',
    accentDeep: '#334155',
    tint: '#EFF2F6',
    sidebar: '#18181B',
    sidebarText: '#EDEDEF',
    sidebarMuted: '#A1A1AA',
    sidebarLabel: '#C4C9D4',
    sidebarLink: '#E2E8F0',
    sidebarChip: '#3F3F46',
  },
  burgundy: {
    ...neutrals,
    accent: '#9F1239',
    accentDeep: '#881337',
    tint: '#FCEEF1',
    sidebar: '#1E0A11',
    sidebarText: '#F5E8EC',
    sidebarMuted: '#C49AA8',
    sidebarLabel: '#F9A8BC',
    sidebarLink: '#FDBACB',
    sidebarChip: '#4A2532',
  },
  forest: {
    ...neutrals,
    accent: '#15803D',
    accentDeep: '#166534',
    tint: '#E8F5EC',
    sidebar: '#0D1A12',
    sidebarText: '#E5F2E9',
    sidebarMuted: '#94B8A0',
    sidebarLabel: '#86D9A0',
    sidebarLink: '#A7E8B8',
    sidebarChip: '#2A4232',
  },
}
