import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocaleProvider } from '../lib/i18n'
import { ThemeProvider } from '../lib/themeContext'
import { enMessages } from '../i18n/messages'

vi.mock('../lib/downloadCvPdf', () => ({ downloadCvPdf: vi.fn(async () => undefined) }))

import { downloadCvPdf } from '../lib/downloadCvPdf'
import { AdminPdfRoute } from './AdminPdfRoute'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const SVG = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg"></svg>')}`
const CV = { locale: 'en', basics: { name: 'Jane Doe', headline: 'Engineer' } }

function jsonResponse(body: unknown, status = 200) {
  const text = JSON.stringify(body)
  return { ok: status >= 200 && status < 300, status, text: async () => text, json: async () => body }
}

let root: Root | null = null
let container: HTMLDivElement | null = null
let stored: Record<string, unknown> = {}
let cvStatus = 200
let fetchMock: ReturnType<typeof vi.fn>

async function flush() {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      await Promise.resolve()
    })
  }
}

async function renderRoute() {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <MemoryRouter>
        <LocaleProvider>
          <ThemeProvider>
            <AdminPdfRoute />
          </ThemeProvider>
        </LocaleProvider>
      </MemoryRouter>,
    )
  })
  await flush()
  return container
}

function buttonByText(text: string) {
  return Array.from(container!.querySelectorAll('button')).find((b) => b.textContent?.trim() === text)
}

function radio(theme: string) {
  return container!.querySelector<HTMLInputElement>(`input[type="radio"][value="${theme}"]`)
}

beforeEach(() => {
  stored = {}
  cvStatus = 200
  fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/.auth/me')) {
      return jsonResponse({ clientPrincipal: { userDetails: 'admin@example.com', userRoles: ['admin'] } })
    }
    if (url.endsWith('/api/manage/branding')) {
      if (init?.method === 'PUT') stored = JSON.parse(String(init.body))
      return jsonResponse(stored)
    }
    if (url.includes('/api/manage/cv?')) return cvStatus === 200 ? jsonResponse(CV) : jsonResponse({ error: 'x' }, cvStatus)
    return jsonResponse({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  vi.unstubAllGlobals()
  vi.mocked(downloadCvPdf).mockClear()
})

describe('AdminPdfRoute', () => {
  it('loads the stored theme, with indigo as the default', async () => {
    await renderRoute()
    expect(radio('indigo')?.checked).toBe(true)

    act(() => root!.unmount())
    container!.remove()
    stored = { pdfTheme: 'graphite', pdfLayout: 'banner' }
    await renderRoute()
    expect(radio('graphite')?.checked).toBe(true)
    expect(radio('banner')?.checked).toBe(true)
  })

  it('loads the sidebar layout by default and saves a new layout with the theme', async () => {
    stored = { favicon: SVG, pdfTheme: 'teal' }
    await renderRoute()
    expect(radio('sidebar')?.checked).toBe(true)
    act(() => radio('timeline')!.click())
    await act(async () => {
      buttonByText(enMessages.adminPdfSave)!.click()
    })
    await flush()
    expect(stored).toEqual({ favicon: SVG, pdfTheme: 'teal', pdfLayout: 'timeline' })

    act(() => radio('sidebar')!.click())
    await act(async () => {
      buttonByText(enMessages.adminPdfSave)!.click()
    })
    await flush()
    expect(stored).toEqual({ favicon: SVG, pdfTheme: 'teal' })
  })

  it('saves the theme without touching the rest of the branding, and leaves the default out', async () => {
    stored = { favicon: SVG }
    const el = await renderRoute()
    act(() => radio('forest')!.click())
    expect(el.textContent).toContain(enMessages.adminBrandingUnsaved)

    await act(async () => {
      buttonByText(enMessages.adminPdfSave)!.click()
    })
    await flush()
    expect(stored).toEqual({ favicon: SVG, pdfTheme: 'forest' })
    expect(el.textContent).toContain(enMessages.adminAllChangesSaved)

    act(() => radio('indigo')!.click())
    await act(async () => {
      buttonByText(enMessages.adminPdfSave)!.click()
    })
    await flush()
    expect(stored).toEqual({ favicon: SVG })
  })

  it('discards an unsaved theme', async () => {
    stored = { pdfTheme: 'teal' }
    const el = await renderRoute()
    act(() => radio('burgundy')!.click())
    act(() => buttonByText(enMessages.adminBrandingDiscard)!.click())
    expect(radio('teal')?.checked).toBe(true)
    expect(el.textContent).not.toContain(enMessages.adminBrandingUnsaved)
  })

  it('downloads the visitor PDF with the selected, unsaved theme', async () => {
    await renderRoute()
    act(() => radio('burgundy')!.click())
    act(() => radio('timeline')!.click())
    const modern = Array.from(container!.querySelectorAll('button')).find((b) => b.textContent?.includes(enMessages.pdfVariantModern))!
    await act(async () => {
      modern.click()
    })
    await flush()

    expect(fetchMock.mock.calls.some(([url]) => String(url) === '/api/manage/cv?locale=en')).toBe(true)
    expect(downloadCvPdf).toHaveBeenCalledWith(
      expect.objectContaining({ cv: CV, locale: 'en', variant: 'modern', theme: 'burgundy', layout: 'timeline', fileBaseName: 'Jane-Doe' }),
    )
    expect(stored).toEqual({})
  })

  it('says so when the chosen language has no CV yet', async () => {
    cvStatus = 404
    const el = await renderRoute()
    const print = Array.from(container!.querySelectorAll('button')).find((b) => b.textContent?.includes(enMessages.pdfVariantPrint))!
    await act(async () => {
      print.click()
    })
    await flush()
    expect(downloadCvPdf).not.toHaveBeenCalled()
    expect(el.querySelector('[role="alert"]')?.textContent).toBe(enMessages.adminPdfNoCv)
  })
})
