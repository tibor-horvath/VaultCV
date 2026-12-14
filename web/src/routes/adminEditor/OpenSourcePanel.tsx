import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, ExternalLink, Plus, RefreshCw, Search, X } from 'lucide-react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { SiGithubIcon } from '../../components/icons/SimpleBrandIcons'
import { useI18n } from '../../lib/i18n'
import type { OpenSourceDraft } from './types'
import { isValidGithubLogin } from './openSourceDraft'
import { SortableRow } from './SortableRow'
import { DragHandle } from './DragHandle'

type AvailableRepo = { name: string; description?: string }

const fieldClass =
  'w-full rounded-field border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
const quietButton =
  'vc-focusable inline-flex min-h-9 items-center gap-1.5 rounded-field px-3 text-xs font-medium disabled:opacity-50'
const iconButton =
  'vc-focusable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-field text-ink-subtle hover:bg-surface-muted hover:text-ink'

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * Projects › Open source: pick which public GitHub repositories the CV shows. Only the choices are
 * saved; `/api/cv` reads the rest from GitHub and keeps it current.
 *
 * Two states: with no account yet it asks for one; once a username is set it shows that account as a
 * compact bar, the ordered picks (one open for editing at a time) and the account's repositories to add from.
 */
export function OpenSourcePanel(props: {
  openSource: OpenSourceDraft
  setOpenSource: (updater: (cur: OpenSourceDraft) => OpenSourceDraft) => void
}) {
  const { t } = useI18n()
  const { openSource, setOpenSource } = props
  const savedUser = openSource.githubUser.trim()

  const [available, setAvailable] = useState<AvailableRepo[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [editingAccount, setEditingAccount] = useState(() => !isValidGithubLogin(savedUser))
  const [userInput, setUserInput] = useState(savedUser)
  const [openName, setOpenName] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const autoLoaded = useRef(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor))

  const isPicked = (name: string) => openSource.repos.some((r) => sameName(r.name, name))
  const githubDescription = (name: string) => available?.find((r) => sameName(r.name, name))?.description

  async function loadRepos(user: string): Promise<boolean> {
    if (!isValidGithubLogin(user)) {
      setMessage(t('adminValidationGithubUser'))
      return false
    }
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/manage/github-repos?user=${encodeURIComponent(user)}`, { credentials: 'same-origin' })
      if (res.status === 404) {
        setMessage(t('adminGithubUserNotFound'))
        return false
      }
      if (!res.ok) throw new Error(String(res.status))
      const body = (await res.json()) as { repos?: AvailableRepo[] }
      const repos = Array.isArray(body.repos) ? body.repos.filter((r) => typeof r?.name === 'string') : []
      setAvailable(repos)
      if (!repos.length) setMessage(t('adminNoPublicRepos'))
      return true
    } catch {
      setMessage(t('adminReposLoadFailed'))
      return false
    } finally {
      setLoading(false)
    }
  }

  // A saved account lists its repositories straight away, so adding one never starts with a "Load" click.
  useEffect(() => {
    if (autoLoaded.current || editingAccount || !isValidGithubLogin(savedUser)) return
    autoLoaded.current = true
    void loadRepos(savedUser)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount, for the account saved at that point
  }, [])

  async function connect() {
    const user = userInput.trim()
    if (!(await loadRepos(user))) return
    autoLoaded.current = true
    setOpenSource((cur) => ({ ...cur, githubUser: user }))
    setEditingAccount(false)
    setQuery('')
  }

  function addRepo(name: string) {
    setOpenSource((cur) =>
      cur.repos.some((r) => sameName(r.name, name)) ? cur : { ...cur, repos: [...cur.repos, { name, nugetPackageId: '', description: '' }] },
    )
    setOpenName(name)
  }

  function removeRepo(name: string) {
    setOpenSource((cur) => ({ ...cur, repos: cur.repos.filter((r) => !sameName(r.name, name)) }))
    if (openName && sameName(openName, name)) setOpenName(null)
  }

  function updateRepo(name: string, patch: Partial<OpenSourceDraft['repos'][number]>) {
    setOpenSource((cur) => ({ ...cur, repos: cur.repos.map((r) => (sameName(r.name, name) ? { ...r, ...patch } : r)) }))
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setOpenSource((cur) => {
      const from = cur.repos.findIndex((r) => r.name === active.id)
      const to = cur.repos.findIndex((r) => r.name === over.id)
      return from === -1 || to === -1 ? cur : { ...cur, repos: arrayMove(cur.repos, from, to) }
    })
  }

  const q = query.trim().toLowerCase()
  const filtered = (available ?? []).filter(
    (r) => !q || r.name.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q),
  )
  const shown = !openSource.hidden

  return (
    <div className="rounded-card border border-line bg-surface shadow-card" data-testid="open-source-panel">
      <div className="flex items-start gap-4 px-5 pb-4 pt-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-field bg-ink text-ink-inverted">
          <SiGithubIcon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-ink">{t('adminOpenSourceTitle')}</h3>
          <p className="mt-0.5 text-xs text-ink-muted">{t('adminOpenSourceHelp')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={shown}
          aria-label={t('adminOpenSourceShow')}
          onClick={() => setOpenSource((cur) => ({ ...cur, hidden: !cur.hidden }))}
          className="vc-focusable -mr-1 inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-field px-1 text-xs font-medium text-ink-muted"
        >
          <span className="hidden sm:inline">{shown ? t('adminOpenSourceShown') : t('adminOpenSourceHidden')}</span>
          <span className={`relative h-6 w-10 rounded-full transition-colors ${shown ? 'bg-accent' : 'bg-line-strong'}`}>
            <span
              className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-card transition-[left] ${shown ? 'left-[19px]' : 'left-[3px]'}`}
            />
          </span>
        </button>
      </div>

      {editingAccount ? (
        <div className="mx-5 mb-5 flex flex-col items-center gap-4 rounded-card border border-dashed border-line-strong bg-surface-muted/40 px-4 py-7 text-center">
          <div className="max-w-md">
            <h4 className="text-sm font-semibold text-ink">{t('adminGithubConnectTitle')}</h4>
            <p className="mt-1 text-xs text-ink-muted">{t('adminGithubConnectHint')}</p>
          </div>
          <form
            className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
            onSubmit={(ev) => {
              ev.preventDefault()
              void connect()
            }}
          >
            <label className="relative flex-1">
              <span className="sr-only">{t('adminGithubUser')}</span>
              <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-subtle">
                github.com/
              </span>
              <input
                value={userInput}
                onChange={(ev) => setUserInput(ev.target.value)}
                className={`${fieldClass} h-11 pl-[5.75rem]`}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="vc-focusable inline-flex h-11 items-center justify-center gap-1.5 rounded-field bg-accent px-4 text-sm font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-60"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {loading ? t('adminLoadingRepos') : t('adminFindRepos')}
            </button>
          </form>
          {savedUser ? (
            <button
              type="button"
              className={`${quietButton} text-ink-muted hover:bg-surface-muted`}
              onClick={() => {
                setUserInput(savedUser)
                setMessage(null)
                setEditingAccount(false)
              }}
            >
              {t('adminCancel')}
            </button>
          ) : null}
          {message ? (
            <p role="status" className="text-xs text-critical-soft-ink">
              {message}
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mx-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-field bg-surface-muted px-3 py-2.5">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold uppercase text-accent-soft-ink"
            >
              {savedUser.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">@{savedUser}</div>
              <div role="status" className={`text-xs ${message ? 'text-critical-soft-ink' : 'text-ink-subtle'}`}>
                {loading
                  ? t('adminLoadingRepos')
                  : message ?? (available ? t('adminGithubRepoCount').replace('{count}', String(available.length)) : '')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadRepos(savedUser)}
              disabled={loading}
              className={`${quietButton} border border-line-strong bg-surface text-ink-muted hover:bg-surface-sunken`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {t('adminRefresh')}
            </button>
            <button
              type="button"
              onClick={() => {
                setUserInput(savedUser)
                setMessage(null)
                setEditingAccount(true)
              }}
              className={`${quietButton} text-accent-soft-ink hover:bg-accent-soft`}
            >
              {t('adminChangeAccount')}
            </button>
          </div>

          {!shown ? (
            <p role="status" className="mx-5 mt-4 rounded-field bg-caution-soft px-3 py-2.5 text-xs text-caution-soft-ink">
              {t('adminOpenSourceHiddenNote')}
            </p>
          ) : null}

          <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-5 pb-2 pt-5">
            <h4 className="text-xs font-semibold text-ink">
              {t('adminOpenSourceSelected')} <span className="font-medium text-ink-subtle">· {openSource.repos.length}</span>
            </h4>
            {openSource.repos.length > 1 ? <span className="text-xs text-ink-subtle">{t('adminOpenSourceOrderHint')}</span> : null}
          </div>

          <div className={`px-5 transition-opacity ${shown ? '' : 'opacity-60'}`}>
            {openSource.repos.length ? (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={openSource.repos.map((r) => r.name)} strategy={verticalListSortingStrategy}>
                  <ol className="space-y-2">
                    {openSource.repos.map((repo) => {
                      const open = openName !== null && sameName(openName, repo.name)
                      const fromGithub = githubDescription(repo.name)
                      const summary = repo.description.trim() || fromGithub
                      const bodyId = `open-source-repo-${repo.name}`
                      return (
                        <li key={repo.name}>
                          <SortableRow id={repo.name}>
                            <div
                              className={`rounded-card border bg-surface ${open ? 'border-accent/40 shadow-card' : 'border-line'}`}
                            >
                              <div className="flex items-center gap-2 py-1.5 pl-1.5 pr-1.5">
                                <DragHandle />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <span className="truncate text-sm font-semibold text-ink">{repo.name}</span>
                                    {repo.nugetPackageId.trim() ? (
                                      <span className="rounded-full bg-accent-soft px-2 py-px text-2xs font-medium text-accent-soft-ink">NuGet</span>
                                    ) : null}
                                    {repo.description.trim() ? (
                                      <span className="rounded-full bg-surface-muted px-2 py-px text-2xs font-medium text-ink-muted">
                                        {t('adminOwnDescription')}
                                      </span>
                                    ) : null}
                                  </div>
                                  {summary ? <div className="truncate text-xs text-ink-muted">{summary}</div> : null}
                                </div>
                                <button
                                  type="button"
                                  className={iconButton}
                                  aria-expanded={open}
                                  aria-controls={bodyId}
                                  aria-label={t('adminEditRepo').replace('{name}', repo.name)}
                                  onClick={() => setOpenName(open ? null : repo.name)}
                                >
                                  <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className={`${iconButton} hover:bg-critical-soft hover:text-critical-soft-ink`}
                                  aria-label={t('adminRemoveRepo').replace('{name}', repo.name)}
                                  onClick={() => removeRepo(repo.name)}
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              {open ? (
                                <div id={bodyId} className="grid gap-4 border-t border-line px-4 py-4 sm:grid-cols-2 sm:pl-9">
                                  <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted sm:col-span-2">
                                    {t('adminDescriptionOverride')}
                                    <textarea
                                      rows={2}
                                      value={repo.description}
                                      onChange={(ev) => updateRepo(repo.name, { description: ev.target.value })}
                                      className={`${fieldClass} resize-y py-2`}
                                      placeholder={fromGithub ?? t('adminDescriptionOverrideHint')}
                                    />
                                    {fromGithub ? <span className="font-normal text-ink-subtle">{t('adminDescriptionOverrideHint')}</span> : null}
                                  </label>
                                  <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                                    {t('adminNugetPackageId')}
                                    <input
                                      value={repo.nugetPackageId}
                                      onChange={(ev) => updateRepo(repo.name, { nugetPackageId: ev.target.value })}
                                      className={`${fieldClass} h-10`}
                                      autoComplete="off"
                                      spellCheck={false}
                                    />
                                  </label>
                                  <div className="flex items-end sm:justify-end">
                                    <a
                                      href={`https://github.com/${encodeURIComponent(savedUser)}/${encodeURIComponent(repo.name)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="vc-focusable inline-flex min-h-10 items-center gap-1.5 rounded-field text-xs font-medium text-accent-soft-ink hover:underline"
                                    >
                                      {t('adminViewOnGithub')}
                                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                    </a>
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          </SortableRow>
                        </li>
                      )
                    })}
                  </ol>
                </SortableContext>
              </DndContext>
            ) : (
              <p className="rounded-field border border-dashed border-line-strong px-4 py-5 text-center text-xs text-ink-subtle">
                {t('adminOpenSourceNoneSelected')}
              </p>
            )}
          </div>

          <div className="mt-5 rounded-b-card border-t border-line bg-surface-muted/40 px-5 pb-5 pt-4">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <h4 className="flex-1 text-xs font-semibold text-ink">{t('adminOpenSourceAddFrom').replace('{user}', savedUser)}</h4>
              {available?.length ? (
                <label className="relative w-full sm:w-64">
                  <span className="sr-only">{t('adminFilterRepos')}</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(ev) => setQuery(ev.target.value)}
                    placeholder={t('adminFilterReposPlaceholder')}
                    className={`${fieldClass} h-9 pl-8`}
                  />
                </label>
              ) : null}
            </div>
            {available === null ? (
              <p className="text-xs text-ink-subtle">{loading ? t('adminLoadingRepos') : t('adminOpenSourceLoadHint')}</p>
            ) : filtered.length ? (
              <ul className="grid gap-2 sm:grid-cols-2" aria-label={t('adminOpenSourceAvailable')}>
                {filtered.map((repo) => {
                  const added = isPicked(repo.name)
                  return (
                    <li key={repo.name} className="flex min-w-0 items-center gap-2 rounded-field border border-line bg-surface py-1.5 pl-3 pr-1.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-ink">{repo.name}</div>
                        {repo.description ? <div className="truncate text-xs text-ink-subtle">{repo.description}</div> : null}
                      </div>
                      {added ? (
                        <span className="inline-flex min-h-9 shrink-0 items-center gap-1 px-2 text-xs font-medium text-positive-soft-ink">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" /> {t('adminRepoAdded')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addRepo(repo.name)}
                          aria-label={t('adminAddRepo').replace('{name}', repo.name)}
                          className={`${quietButton} shrink-0 border border-line-strong bg-surface font-semibold text-accent-soft-ink hover:bg-accent-soft`}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {t('adminAdd')}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : available.length ? (
              <p className="py-3 text-center text-xs text-ink-subtle">{t('adminNoRepoMatches').replace('{query}', query.trim())}</p>
            ) : null}
            <p className="mt-3 text-xs text-ink-subtle">{t('adminOpenSourceForksNote')}</p>
          </div>
        </>
      )}
    </div>
  )
}
