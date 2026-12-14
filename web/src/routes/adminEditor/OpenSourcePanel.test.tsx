import { act, useEffect, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocaleProvider } from '../../lib/i18n'
import { OpenSourcePanel } from './OpenSourcePanel'
import type { OpenSourceDraft } from './types'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null
let latest: OpenSourceDraft | null = null

const REPOS = [
  { name: 'result-kit', description: 'Result types for C#' },
  { name: 'csv-stream', description: 'Streaming CSV reader' },
]

function Harness({ initial }: { initial: OpenSourceDraft }) {
  const [draft, setDraft] = useState(initial)
  useEffect(() => {
    latest = draft
  }, [draft])
  return <OpenSourcePanel openSource={draft} setOpenSource={(fn) => setDraft((cur) => fn(cur))} />
}

async function render(initial: OpenSourceDraft) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root!.render(
      <LocaleProvider>
        <Harness initial={initial} />
      </LocaleProvider>,
    )
  })
}

const byText = (text: string) =>
  Array.from(container!.querySelectorAll('button')).find((b) => b.textContent?.includes(text) || b.getAttribute('aria-label') === text)

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ repos: REPOS }), { status: 200, headers: { 'Content-Type': 'application/json' } })),
  )
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
  latest = null
  vi.unstubAllGlobals()
})

describe('OpenSourcePanel', () => {
  it('asks for an account first, then saves it once its repositories load', async () => {
    await render({ githubUser: '', hidden: false, repos: [] })
    expect(container!.textContent).toContain('Which GitHub account is yours?')

    const input = container!.querySelector('input')!
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      setter.call(input, 'jane-dev')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => {
      container!.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(latest!.githubUser).toBe('jane-dev')
    expect(container!.textContent).toContain('@jane-dev')
    expect(container!.textContent).toContain('2 public repositories')
  })

  it('lists a saved account straight away and adds and removes picks', async () => {
    await render({ githubUser: 'jane-dev', hidden: false, repos: [] })
    const repoCalls = vi.mocked(globalThis.fetch).mock.calls.filter(([url]) => String(url).includes('/api/manage/github-repos'))
    expect(repoCalls).toHaveLength(1)

    await act(async () => byText('Add result-kit')!.click())
    expect(latest!.repos.map((r) => r.name)).toEqual(['result-kit'])
    expect(byText('Add result-kit')).toBeUndefined()
    expect(container!.querySelector('textarea')).not.toBeNull()

    await act(async () => byText('Remove result-kit')!.click())
    expect(latest!.repos).toEqual([])
  })

  it('switches the group off without losing picks', async () => {
    await render({ githubUser: 'jane-dev', hidden: false, repos: [{ name: 'csv-stream', nugetPackageId: '', description: '' }] })
    const toggle = container!.querySelector('[role="switch"]') as HTMLButtonElement
    expect(toggle.getAttribute('aria-checked')).toBe('true')

    await act(async () => toggle.click())
    expect(latest!.hidden).toBe(true)
    expect(latest!.repos).toHaveLength(1)
    expect(toggle.getAttribute('aria-checked')).toBe('false')
  })
})
