import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocaleProvider } from '../../lib/i18n'
import { PublicPreviewPanel } from './PublicPreviewPanel'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null

function renderPanel(payload: Record<string, unknown>, onClose = vi.fn()) {
  window.matchMedia ??= ((query: string) => ({ matches: false, media: query }) as MediaQueryList)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <LocaleProvider>
        <PublicPreviewPanel payload={payload} locale="en" onClose={onClose} />
      </LocaleProvider>,
    )
  })
  return onClose
}

afterEach(() => {
  if (root) act(() => root!.unmount())
  container?.remove()
  root = null
  container = null
})

describe('PublicPreviewPanel', () => {
  it('explains when nothing is public yet', () => {
    renderPanel({ sectionOrder: [] })
    expect(document.body.textContent).toContain('Nothing is public yet')
  })

  it('renders public data and never shows contact details', () => {
    renderPanel({ basics: { name: 'Ada Lovelace', headline: 'Engineer', email: 'ada@example.com' }, skills: ['TypeScript'] })
    expect(document.body.textContent).toContain('Ada Lovelace')
    expect(document.body.textContent).toContain('TypeScript')
    expect(document.body.textContent).not.toContain('ada@example.com')
  })

  it('expands and closes', () => {
    const onClose = renderPanel({ basics: { name: 'Ada', headline: 'Engineer' } })
    const expand = document.querySelector('button[aria-label="Expand preview"]') as HTMLButtonElement
    act(() => expand.click())
    expect(document.querySelector('button[aria-label="Back to side panel"]')).toBeTruthy()
    const close = document.querySelector('button[aria-label="Close preview"]') as HTMLButtonElement
    act(() => close.click())
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
