// @vitest-environment node
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { Font } from '@react-pdf/renderer'
import { monogramGlyphs, resolveMonogramGlyphs, withMonogramGlyphs, type OutlineFont } from './monogram'
import { font } from './tokens'

beforeAll(() => {
  // The app registers the font by bundled URL; under Node it loads from the file itself.
  const dir = resolve(__dirname, '../../assets/fonts')
  Font.register({
    family: font.sans,
    fonts: [
      { src: resolve(dir, 'Inter-SemiBold.ttf'), fontWeight: 600 },
      { src: resolve(dir, 'Inter-Bold.ttf'), fontWeight: 700 },
    ],
  })
})

describe('resolveMonogramGlyphs', () => {
  it('outlines the initials of a name', async () => {
    const glyphs = await resolveMonogramGlyphs('John Doe', 700)
    expect(glyphs).not.toBeNull()
    expect(glyphs!.d).toMatch(/^M/)
    expect(glyphs!.width).toBeGreaterThan(0)
    expect(glyphs!.height).toBeGreaterThan(0)
    expect(glyphs!.unitsPerEm).toBeGreaterThan(0)
  })

  it('covers Hungarian initials', async () => {
    expect(await resolveMonogramGlyphs('Őry Ünige', 600)).not.toBeNull()
  })

  it('falls back when the font has no glyph for an initial', async () => {
    expect(await resolveMonogramGlyphs('漢字 名前', 700)).toBeNull()
  })

  it('falls back for an empty name', async () => {
    expect(await resolveMonogramGlyphs('   ', 700)).toBeNull()
  })
})

describe('monogramGlyphs', () => {
  it('rejects a run containing the missing-glyph placeholder', () => {
    const stub: OutlineFont = {
      unitsPerEm: 1000,
      layout: () => ({ glyphs: [{ id: 0, path: null as never }], positions: [{ xAdvance: 0, xOffset: 0, yOffset: 0 }] }),
    }
    expect(monogramGlyphs(stub, 'X')).toBeNull()
  })
})

describe('withMonogramGlyphs', () => {
  it('leaves a real photo untouched', async () => {
    const photo = { kind: 'image', src: 'data:image/png;base64,AA==' } as const
    expect(await withMonogramGlyphs(photo, 'John Doe', 'modern')).toBe(photo)
  })

  it('adds outlines to the placeholder', async () => {
    const result = await withMonogramGlyphs({ kind: 'fallback' }, 'John Doe', 'print')
    expect(result.kind).toBe('fallback')
    expect(result.kind === 'fallback' && result.glyphs).toBeTruthy()
  })
})
