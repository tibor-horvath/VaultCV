import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { LocaleProvider } from '../../lib/i18n'
import type { CvOpenSourceRepo, CvProject } from '../../types/cv'
import { ProjectsGroups } from './ProjectsGroups'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null

afterEach(() => {
  if (root && container) {
    const toUnmount = root
    const el = container
    act(() => toUnmount.unmount())
    el.remove()
  }
  root = null
  container = null
})

function render(projects: CvProject[], repos: CvOpenSourceRepo[]) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(
      <LocaleProvider>
        <ProjectsGroups projects={projects} repos={repos} />
      </LocaleProvider>,
    )
  })
  return container
}

const withNuget: CvOpenSourceRepo = {
  owner: 'o',
  name: 'RapidRepo',
  url: 'https://github.com/o/RapidRepo',
  description: 'Unit of Work for .NET.',
  topics: ['dotnet'],
  languages: [{ name: 'C#', percent: 100 }],
  license: 'MIT',
  createdAt: '2024-10-16T16:04:31Z',
  nugetUrl: 'https://www.nuget.org/packages/RapidRepo',
}

const githubOnly: CvOpenSourceRepo = {
  owner: 'o',
  name: 'ci-toolkit',
  url: 'https://github.com/o/ci-toolkit',
  topics: [],
  languages: [],
}

const project: CvProject = { name: 'Client app', description: 'Private work.', links: [] }

describe('ProjectsGroups', () => {
  it('shows GitHub on every repo and NuGet only where a package is set', () => {
    const el = render([], [withNuget, githubOnly])
    const articles = el.querySelectorAll('article')
    expect(articles).toHaveLength(2)
    const hrefs = (a: Element) => [...a.querySelectorAll('a')].map((x) => x.getAttribute('href'))
    expect(hrefs(articles[0])).toEqual(['https://github.com/o/RapidRepo', 'https://www.nuget.org/packages/RapidRepo'])
    expect(hrefs(articles[1])).toEqual(['https://github.com/o/ci-toolkit'])
  })

  it('shows language, license and since only when GitHub has them', () => {
    const el = render([], [withNuget, githubOnly])
    const [first, second] = el.querySelectorAll('article')
    expect(first.querySelector('[role="img"][aria-label]')?.getAttribute('aria-label')).toBe('Languages: C# 100%')
    expect(first.textContent).toContain('MIT')
    expect(first.textContent).toContain('Since Oct 2024')
    expect(second.querySelector('[role="img"][aria-label]')).toBeNull()
  })

  it('adds subheadings only when both groups have entries', () => {
    expect(render([project], [withNuget]).querySelectorAll('h3')[0]?.textContent).toBe('Open source')
    act(() => root!.unmount())
    container!.remove()
    root = null
    const single = render([], [withNuget])
    expect(single.textContent).not.toContain('Open source')
    expect(single.textContent).not.toContain('Other projects')
  })
})
