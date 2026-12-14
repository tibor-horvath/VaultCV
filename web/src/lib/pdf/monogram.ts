import { Font } from '@react-pdf/renderer'
import type { PdfVariant } from '../pdfVariant'
import type { PdfProfilePhoto } from './pdfImage'
import { initialsOf } from './text'
import { font } from './tokens'

/**
 * The initials of the photo-less placeholder, as glyph outlines rather than text.
 *
 * As text, the initials are the first words a PDF parser reads, so applicant tracking systems took
 * "JD" for the candidate's name. Drawn as shapes they look identical but extract as nothing.
 *
 * Coordinates are font units, y pointing down; `x`/`y`/`width`/`height` are the ink box, ready to
 * use as an SVG `viewBox`.
 */
export type MonogramGlyphs = {
  d: string
  x: number
  y: number
  width: number
  height: number
  unitsPerEm: number
}

/** The slice of a fontkit font and path this module uses. */
type GlyphPath = {
  translate(x: number, y: number): GlyphPath
  scale(x: number, y: number): GlyphPath
  toSVG(): string
  bbox: { minX: number; minY: number; maxX: number; maxY: number }
}
export type OutlineFont = {
  unitsPerEm: number
  layout(text: string): {
    glyphs: Array<{ id: number; path: GlyphPath }>
    positions: Array<{ xAdvance: number; xOffset: number; yOffset: number }>
  }
}

/** Outlines of `text` set in `outlineFont`, or null when a character has no glyph in it. */
export function monogramGlyphs(outlineFont: OutlineFont, text: string): MonogramGlyphs | null {
  if (!text) return null
  const run = outlineFont.layout(text)
  if (!run.glyphs.length || run.glyphs.some((g) => g.id === 0)) return null

  const parts: string[] = []
  let penX = 0
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  run.glyphs.forEach((glyph, i) => {
    const pos = run.positions[i]
    // Font units have y pointing up; SVG and PDF drawing coordinates point down.
    const path = glyph.path.translate(penX + pos.xOffset, pos.yOffset).scale(1, -1)
    penX += pos.xAdvance
    const d = path.toSVG()
    if (!d) return
    parts.push(d)
    const box = path.bbox
    minX = Math.min(minX, box.minX)
    minY = Math.min(minY, box.minY)
    maxX = Math.max(maxX, box.maxX)
    maxY = Math.max(maxY, box.maxY)
  })
  if (!parts.length || !Number.isFinite(minX)) return null

  return {
    d: parts.join(' '),
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
    unitsPerEm: outlineFont.unitsPerEm,
  }
}

/** Outlines of a name's initials in a registered weight of the PDF face. Null keeps the text fallback. */
export async function resolveMonogramGlyphs(name: string, fontWeight: number): Promise<MonogramGlyphs | null> {
  const initials = initialsOf(name ?? '')
  if (!initials) return null
  try {
    const source = Font.getFont({ fontFamily: font.sans, fontWeight })
    await source.load()
    return source.data ? monogramGlyphs(source.data as unknown as OutlineFont, initials) : null
  } catch {
    return null
  }
}

/** Each layout's monogram weight; must match `monogramText` in its stylesheet. */
const MONOGRAM_WEIGHT: Record<PdfVariant, number> = { modern: 700, print: 600 }

/** Adds the outlined initials to a photo-less placeholder; a real photo passes through. */
export async function withMonogramGlyphs(photo: PdfProfilePhoto, name: string, variant: PdfVariant): Promise<PdfProfilePhoto> {
  if (photo.kind !== 'fallback') return photo
  const glyphs = await resolveMonogramGlyphs(name, MONOGRAM_WEIGHT[variant])
  return glyphs ? { kind: 'fallback', glyphs } : photo
}
