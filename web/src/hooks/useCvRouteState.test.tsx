import { act, useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CvRouteState } from './useCvRouteState'

const { fetchCv, exchangeAccessCode } = vi.hoisted(() => ({
  fetchCv: vi.fn(),
  exchangeAccessCode: vi.fn(),
}))

vi.mock('../lib/api', () => ({ fetchCv, exchangeAccessCode }))

import { useCvRouteState } from './useCvRouteState'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null
let latest: CvRouteState | null = null

function Probe({ accessCode, locale }: { accessCode: string; locale: string }) {
  const state = useCvRouteState(accessCode, locale)
  useEffect(() => {
    latest = state
  }, [state])
  return null
}

async function render(accessCode: string, locale: string) {
  await act(async () => {
    root!.render(<Probe accessCode={accessCode} locale={locale} />)
  })
}

function cvName() {
  return latest?.kind === 'ready' ? latest.cv.basics.name : null
}

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  fetchCv.mockImplementation(async (locale: string) => ({
    ok: true,
    data: { basics: { name: `Sample ${locale}` } },
    sessionExpiresAt: '2099-01-01T00:00:00.000Z',
  }))
  exchangeAccessCode.mockResolvedValue({ ok: true, data: {} })
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  latest = null
  vi.clearAllMocks()
})

describe('useCvRouteState', () => {
  it('loads the CV again when the language changes after the access code was used up', async () => {
    await render('code', 'en')
    expect(cvName()).toBe('Sample en')

    // Once the CV is open the page clears the stored code, so later renders pass an empty one.
    await render('', 'en')
    expect(fetchCv).toHaveBeenCalledTimes(1)

    await render('', 'de')
    expect(fetchCv).toHaveBeenLastCalledWith('de')
    expect(cvName()).toBe('Sample de')
    expect(exchangeAccessCode).toHaveBeenCalledTimes(1)
  })
})
