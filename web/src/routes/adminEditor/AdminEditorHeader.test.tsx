import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminEditorHeader } from './AdminEditorHeader'
import { LocaleProvider } from '../../lib/i18n'
import { ThemeProvider } from '../../lib/themeContext'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let mountedRoot: Root | null = null
let mountedContainer: HTMLDivElement | null = null

function renderHeader(
  hasUnsavedChanges: boolean,
  setLocale = vi.fn(),
  onOpenReorderSheet?: () => void,
  opts: { isLocaleEnabled?: boolean; onToggleLocaleEnabled?: () => void; onDiscard?: () => void; disabledLocales?: string[] } = {},
) {
  const isLocaleEnabled = opts.isLocaleEnabled ?? true
  const onToggleLocaleEnabled = opts.onToggleLocaleEnabled ?? vi.fn()
  mountedContainer = document.createElement('div')
  document.body.appendChild(mountedContainer)
  mountedRoot = createRoot(mountedContainer)
  act(() => {
    mountedRoot!.render(
      <MemoryRouter>
        <LocaleProvider>
          <ThemeProvider>
          <AdminEditorHeader
            locale="en"
            locales={[
              { locale: 'en', label: 'English' },
              { locale: 'de', label: 'Deutsch' },
            ]}
            addableLocales={[{ locale: 'hu', label: 'Magyar' }]}
            setLocale={setLocale}
            onAddLocale={() => {}}
            isLocaleEnabled={isLocaleEnabled}
            onToggleLocaleEnabled={onToggleLocaleEnabled}
            disabledLocales={opts.disabledLocales}
            hasUnsavedChanges={hasUnsavedChanges}
            loading={false}
            saving={false}
            onSave={() => {}}
            onDiscard={opts.onDiscard}
            onOpenReorderSheet={onOpenReorderSheet}
          />
          </ThemeProvider>
        </LocaleProvider>
      </MemoryRouter>,
    )
  })
  return { setLocale, onToggleLocaleEnabled }
}

afterEach(() => {
  if (mountedRoot && mountedContainer) {
    act(() => {
      mountedRoot!.unmount()
    })
    mountedContainer.remove()
  }
  mountedRoot = null
  mountedContainer = null
})

describe('AdminEditorHeader', () => {
  it('shows one button per CV language and switches language on click', () => {
    const { setLocale } = renderHeader(false)
    const group = document.querySelector('[role="group"][aria-label="CV language"]') as HTMLElement
    expect(group).toBeTruthy()
    const english = Array.from(group.querySelectorAll('button')).find((b) => b.textContent?.startsWith('English')) as HTMLButtonElement
    const german = Array.from(group.querySelectorAll('button')).find((b) => b.textContent?.startsWith('Deutsch')) as HTMLButtonElement
    expect(english.getAttribute('aria-pressed')).toBe('true')
    expect(german.getAttribute('aria-pressed')).toBe('false')
    act(() => {
      german.click()
    })
    expect(setLocale).toHaveBeenCalledWith('de')
  })

  it('offers Discard only when there are unsaved changes', () => {
    const onDiscard = vi.fn()
    renderHeader(false, vi.fn(), undefined, { onDiscard })
    expect(document.body.textContent).toContain('All changes saved')
    expect(Array.from(document.querySelectorAll('button')).some((b) => b.textContent === 'Discard')).toBe(false)
  })

  it('calls onDiscard when Discard is clicked', () => {
    const onDiscard = vi.fn()
    renderHeader(true, vi.fn(), undefined, { onDiscard })
    expect(document.body.textContent).toContain('Unsaved changes')
    const discard = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === 'Discard') as HTMLButtonElement
    act(() => {
      discard.click()
    })
    expect(onDiscard).toHaveBeenCalledTimes(1)
  })

  it('blocks back navigation when unsaved changes are not confirmed', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderHeader(true)
    const backLink = Array.from(document.querySelectorAll('a')).find((node) => node.textContent?.includes('Dashboard')) as HTMLAnchorElement
    const prevented = !backLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(confirmSpy).toHaveBeenCalledTimes(1)
    expect(prevented).toBe(true)
    confirmSpy.mockRestore()
  })

  it('opens reorder sheet from the header action', () => {
    const onOpenReorderSheet = vi.fn()
    renderHeader(false, vi.fn(), onOpenReorderSheet)
    const reorderButton = Array.from(document.querySelectorAll('button')).find((node) =>
      node.textContent?.includes('Reorder sections'),
    ) as HTMLButtonElement
    expect(reorderButton).toBeTruthy()
    act(() => {
      reorderButton.click()
    })
    expect(onOpenReorderSheet).toHaveBeenCalledTimes(1)
  })

  it('renders toggle button showing Live when isLocaleEnabled is true', () => {
    renderHeader(false, vi.fn(), undefined, { isLocaleEnabled: true })
    const toggleButton = Array.from(document.querySelectorAll('button')).find((node) => node.textContent === 'Live') as HTMLButtonElement
    expect(toggleButton).toBeTruthy()
    expect(toggleButton.getAttribute('aria-pressed')).toBe('true')
  })

  it('renders toggle button showing Hidden when isLocaleEnabled is false', () => {
    renderHeader(false, vi.fn(), undefined, { isLocaleEnabled: false })
    const toggleButton = Array.from(document.querySelectorAll('button')).find((node) => node.textContent === 'Hidden') as HTMLButtonElement
    expect(toggleButton).toBeTruthy()
    expect(toggleButton.getAttribute('aria-pressed')).toBe('false')
  })

  it('calls onToggleLocaleEnabled with new value when toggle is clicked', () => {
    const onToggleLocaleEnabled = vi.fn()
    renderHeader(false, vi.fn(), undefined, { isLocaleEnabled: true, onToggleLocaleEnabled })
    const toggleButton = Array.from(document.querySelectorAll('button')).find((node) => node.textContent === 'Live') as HTMLButtonElement
    act(() => {
      toggleButton.click()
    })
    expect(onToggleLocaleEnabled).toHaveBeenCalledTimes(1)
    expect(onToggleLocaleEnabled).toHaveBeenCalledWith(false)
  })

  it('shows Live or Hidden on every CV language', () => {
    renderHeader(false, vi.fn(), undefined, { disabledLocales: ['de'] })
    const german = document.querySelector('button[data-locale="de"]') as HTMLButtonElement
    expect(german.textContent).toContain('Hidden')
    const englishGroup = (document.querySelector('button[data-locale="en"]') as HTMLButtonElement).parentElement as HTMLElement
    expect(englishGroup.textContent).toContain('Live')
  })
})
