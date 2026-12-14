import { describe, expect, it } from 'vitest'
import { buildPdfGeneratedOn } from './pdfFooter'

describe('buildPdfGeneratedOn', () => {
  const date = new Date(2026, 2, 30, 14, 5, 9)

  it('states only the date, in the CV language', () => {
    expect(buildPdfGeneratedOn(date, 'en', 'Generated on {date}')).toBe('Generated on Mar 30, 2026')
    expect(buildPdfGeneratedOn(date, 'de', 'Erstellt am {date}')).toBe('Erstellt am 30.03.2026')
  })

  it('falls back to English date formatting for a locale Intl rejects', () => {
    expect(buildPdfGeneratedOn(date, 'not a locale!', 'Generated on {date}')).toBe('Generated on Mar 30, 2026')
  })
})
