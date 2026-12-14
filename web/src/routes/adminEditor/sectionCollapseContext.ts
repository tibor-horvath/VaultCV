import { createContext } from 'react'

/** Lets a section's title act as the collapse toggle for the section card the editor page wraps it in. */
export const SectionCollapseContext = createContext<{ collapsed: boolean; toggle: () => void } | null>(null)
