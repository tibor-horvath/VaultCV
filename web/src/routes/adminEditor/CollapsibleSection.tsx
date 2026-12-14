import { useMemo, type ReactNode } from 'react'
import { SectionCollapseContext } from './sectionCollapseContext'

/**
 * Wraps one editor section so its card can collapse to the header row. The section's own `<SectionTitle>` is the
 * toggle; any other header button (Add, a visibility toggle) expands a collapsed section first, so what it adds or
 * reveals is never hidden.
 */
export function CollapsibleSection(props: {
  sectionKey: string
  collapsed: boolean
  onToggle: () => void
  onExpand: () => void
  children: ReactNode
}) {
  const { sectionKey, collapsed, onToggle, onExpand, children } = props
  const value = useMemo(() => ({ collapsed, toggle: onToggle }), [collapsed, onToggle])
  return (
    <SectionCollapseContext.Provider value={value}>
      <div
        data-section={sectionKey}
        data-collapsed={collapsed ? 'true' : undefined}
        className={`scroll-mt-24${collapsed ? ' vc-section-collapsed' : ''}`}
        onClickCapture={(event) => {
          if (!collapsed) return
          const button = (event.target as Element).closest('button')
          if (button && !button.hasAttribute('data-section-toggle')) onExpand()
        }}
      >
        {children}
      </div>
    </SectionCollapseContext.Provider>
  )
}
