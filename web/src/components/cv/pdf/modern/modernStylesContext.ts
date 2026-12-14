import { createContext, useContext } from 'react'
import { modernStylesFor, type ModernStyles } from '../../../../lib/pdf/modernStyles'

/** The Modern stylesheet in the chosen theme's colors; `ModernCvPdfDocument` provides it. */
export const ModernStylesContext = createContext<ModernStyles>(modernStylesFor())

export function useModernStyles(): ModernStyles {
  return useContext(ModernStylesContext)
}
