import { describe, expect, it } from 'vitest'
import { emptyOpenSourceDraft, isValidGithubLogin, parseOpenSourceDraft, serializeOpenSource } from './openSourceDraft'

describe('open source draft', () => {
  it('round-trips the stored choices', () => {
    const stored = {
      githubUser: 'tibor-horvath',
      hidden: true,
      repos: [{ name: 'RapidRepo', nugetPackageId: 'RapidRepo', description: 'Saját leírás' }, { name: 'VaultCV' }],
    }
    expect(serializeOpenSource(parseOpenSourceDraft(stored))).toEqual(stored)
  })

  it('stores nothing when nothing is set', () => {
    expect(serializeOpenSource(emptyOpenSourceDraft())).toBeUndefined()
    expect(parseOpenSourceDraft('garbage')).toEqual(emptyOpenSourceDraft())
  })

  it('trims and drops blank optional fields', () => {
    expect(
      serializeOpenSource({ githubUser: ' o ', hidden: false, repos: [{ name: ' a ', nugetPackageId: ' ', description: '' }] }),
    ).toEqual({ githubUser: 'o', repos: [{ name: 'a' }] })
  })

  it('validates GitHub usernames', () => {
    expect(isValidGithubLogin('tibor-horvath')).toBe(true)
    expect(isValidGithubLogin('-bad')).toBe(false)
  })
})
