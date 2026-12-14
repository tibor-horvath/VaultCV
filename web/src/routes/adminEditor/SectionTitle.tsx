import { useContext, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { SectionCollapseContext } from './sectionCollapseContext'

/**
 * A section card's title. Inside the editor page it is a button that collapses the card to its header; rendered on
 * its own (as in tests) it is plain text.
 */
export function SectionTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  const collapse = useContext(SectionCollapseContext)
  if (!collapse) {
    return (
      <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
        {icon} {children}
      </div>
    )
  }
  return (
    <button
      type="button"
      data-section-toggle
      aria-expanded={!collapse.collapsed}
      onClick={collapse.toggle}
      className="vc-focusable -mx-2 inline-flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-field px-2 text-left text-sm font-semibold text-ink hover:bg-surface-muted"
    >
      <ChevronDown
        className={`h-4 w-4 shrink-0 text-ink-subtle transition-transform ${collapse.collapsed ? '-rotate-90' : ''}`}
        aria-hidden="true"
      />
      {icon} {children}
    </button>
  )
}
