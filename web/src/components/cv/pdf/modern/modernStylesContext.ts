import { createContext, useContext } from 'react'
import { modernStylesFor, type ModernStyles } from '../../../../lib/pdf/modernStyles'
import { DEFAULT_PDF_LAYOUT, type PdfModernLayout } from '../../../../lib/pdfThemes'

/** The Modern stylesheet in the chosen theme's colors; `ModernCvPdfDocument` provides it. */
export const ModernStylesContext = createContext<ModernStyles>(modernStylesFor())

export function useModernStyles(): ModernStyles {
  return useContext(ModernStylesContext)
}

/** The page arrangement, for the few pieces whose structure (not only style) differs by layout. */
export const ModernLayoutContext = createContext<PdfModernLayout>(DEFAULT_PDF_LAYOUT)

export function useModernLayout(): PdfModernLayout {
  return useContext(ModernLayoutContext)
}
