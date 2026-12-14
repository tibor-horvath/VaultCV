import { describe, expect, it } from 'vitest'
import { DEFAULT_PDF_THEME, isPdfThemeId, MODERN_PALETTES, PDF_THEMES, type ModernPalette } from './pdfThemes'

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

/** Every text color the Modern layout draws, with the surface it sits on (see `modernStyles.ts`). */
const TEXT_PAIRS: Array<[text: keyof ModernPalette, surface: keyof ModernPalette]> = [
  ['sidebarText', 'sidebar'],
  ['sidebarMuted', 'sidebar'],
  ['sidebarLabel', 'sidebar'],
  ['sidebarLink', 'sidebar'],
  ['accent', 'white'],
  ['accentDeep', 'tint'],
  ['accentDeep', 'surface'],
  ['white', 'accent'],
  ['ink', 'white'],
  ['body', 'white'],
  ['muted', 'white'],
  ['muted', 'surface'],
]

describe('Modern PDF themes', () => {
  it('has a palette for every theme, the default included', () => {
    expect(Object.keys(MODERN_PALETTES).sort()).toEqual([...PDF_THEMES].sort())
    expect(PDF_THEMES).toContain(DEFAULT_PDF_THEME)
  })

  describe.each(PDF_THEMES)('%s', (theme) => {
    const palette = MODERN_PALETTES[theme]

    it.each(TEXT_PAIRS)('%s on %s reaches 4.5:1', (text, surface) => {
      expect(contrast(palette[text], palette[surface])).toBeGreaterThanOrEqual(4.5)
    })

    it('uses only 6-digit hex colors', () => {
      for (const value of Object.values(palette)) expect(value).toMatch(/^#[0-9A-F]{6}$/i)
    })
  })

  it('recognizes theme ids', () => {
    expect(isPdfThemeId('teal')).toBe(true)
    expect(isPdfThemeId('pink')).toBe(false)
    expect(isPdfThemeId(undefined)).toBe(false)
  })
})
