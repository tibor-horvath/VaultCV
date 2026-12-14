import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A small dropdown built on `<details>`: the browser handles open/close and keyboard activation, and this adds the
 * two things `<details>` lacks for a menu — closing on an outside click and on Escape.
 */
export function MenuDisclosure(props: {
  summary: ReactNode
  summaryLabel?: string
  summaryClassName: string
  panelClassName?: string
  align?: 'start' | 'end'
  /** Items marked `data-menu-close` close the menu when clicked. */
  children: ReactNode
}) {
  const { summary, summaryLabel, summaryClassName, panelClassName, align = 'end', children } = props
  const ref = useRef<HTMLDetailsElement | null>(null)

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const root = ref.current
      if (!root?.open) return
      if (event.target instanceof Node && !root.contains(event.target)) root.open = false
    }
    function onKeyDown(event: KeyboardEvent) {
      const root = ref.current
      if (event.key !== 'Escape' || !root?.open) return
      root.open = false
      root.querySelector('summary')?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <details ref={ref} className="relative">
      <summary aria-label={summaryLabel} className={`${summaryClassName} list-none [&::-webkit-details-marker]:hidden`}>
        {summary}
      </summary>
      <div
        onClick={(event) => {
          if ((event.target as Element).closest('[data-menu-close]')) {
            const details = event.currentTarget.closest('details')
            if (details) details.open = false
          }
        }}
        className={[
          'absolute top-full z-50 mt-2 min-w-56 rounded-card border border-line bg-surface p-1.5 shadow-raised',
          align === 'end' ? 'right-0' : 'left-0',
          panelClassName ?? '',
        ].join(' ')}
      >
        {children}
      </div>
    </details>
  )
}
