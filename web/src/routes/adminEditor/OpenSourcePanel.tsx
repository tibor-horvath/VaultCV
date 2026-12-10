import { useState } from 'react'
import { ArrowDown, ArrowUp, RefreshCw, Trash2 } from 'lucide-react'
import { SiGithubIcon } from '../../components/icons/SimpleBrandIcons'
import { useI18n } from '../../lib/i18n'
import type { OpenSourceDraft } from './types'
import { isValidGithubLogin } from './openSourceDraft'

type AvailableRepo = { name: string; description?: string }

/**
 * Projects › Open source: pick which public GitHub repositories the CV shows. Only the choices are
 * saved; `/api/cv` reads the rest from GitHub and keeps it current.
 */
export function OpenSourcePanel(props: {
  openSource: OpenSourceDraft
  setOpenSource: (updater: (cur: OpenSourceDraft) => OpenSourceDraft) => void
}) {
  const { t } = useI18n()
  const { openSource, setOpenSource } = props
  const [available, setAvailable] = useState<AvailableRepo[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const selectedNames = new Set(openSource.repos.map((r) => r.name.toLowerCase()))
  const githubDescription = (name: string) => available?.find((r) => r.name === name)?.description

  async function loadRepos() {
    const user = openSource.githubUser.trim()
    if (!isValidGithubLogin(user)) {
      setMessage(t('adminValidationGithubUser'))
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/manage/github-repos?user=${encodeURIComponent(user)}`, { credentials: 'same-origin' })
      if (res.status === 404) {
        setAvailable(null)
        setMessage(t('adminGithubUserNotFound'))
        return
      }
      if (!res.ok) throw new Error(String(res.status))
      const body = (await res.json()) as { repos?: AvailableRepo[] }
      const repos = Array.isArray(body.repos) ? body.repos.filter((r) => typeof r?.name === 'string') : []
      setAvailable(repos)
      if (!repos.length) setMessage(t('adminNoPublicRepos'))
    } catch {
      setMessage(t('adminReposLoadFailed'))
    } finally {
      setLoading(false)
    }
  }

  function toggleRepo(name: string) {
    setOpenSource((cur) =>
      cur.repos.some((r) => r.name.toLowerCase() === name.toLowerCase())
        ? { ...cur, repos: cur.repos.filter((r) => r.name.toLowerCase() !== name.toLowerCase()) }
        : { ...cur, repos: [...cur.repos, { name, nugetPackageId: '', description: '' }] },
    )
  }

  function moveRepo(idx: number, delta: -1 | 1) {
    setOpenSource((cur) => {
      const next = [...cur.repos]
      const target = idx + delta
      if (target < 0 || target >= next.length) return cur
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return { ...cur, repos: next }
    })
  }

  function updateRepo(idx: number, patch: Partial<OpenSourceDraft['repos'][number]>) {
    setOpenSource((cur) => ({ ...cur, repos: cur.repos.map((r, i) => (i === idx ? { ...r, ...patch } : r)) }))
  }

  const inputClass = 'w-full rounded-field border border-line bg-surface px-3 py-2 text-sm'
  const smallButton =
    'inline-flex items-center gap-1 rounded-field border border-line px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface-muted disabled:opacity-50'

  return (
    <div className="space-y-4 rounded-field border border-line p-4" data-testid="open-source-panel">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
          <SiGithubIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {t('adminOpenSourceTitle')}
        </div>
        <p className="text-xs text-ink-muted">{t('adminOpenSourceHelp')}</p>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
        <input
          type="checkbox"
          checked={!openSource.hidden}
          onChange={(ev) => setOpenSource((cur) => ({ ...cur, hidden: !ev.target.checked }))}
        />
        {t('adminOpenSourceShow')}
      </label>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs font-medium text-ink-muted">
          {t('adminGithubUser')}
          <input
            value={openSource.githubUser}
            onChange={(ev) => setOpenSource((cur) => ({ ...cur, githubUser: ev.target.value }))}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') {
                ev.preventDefault()
                void loadRepos()
              }
            }}
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button
          type="button"
          onClick={() => void loadRepos()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-field border border-line px-3 py-2 text-xs font-medium text-ink-muted hover:bg-surface-muted disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {loading ? t('adminLoadingRepos') : t('adminLoadRepos')}
        </button>
      </div>
      {message ? (
        <p role="status" className="text-xs text-critical-soft-ink">
          {message}
        </p>
      ) : null}

      {available?.length ? (
        <fieldset className="space-y-1.5">
          <legend className="mb-1 text-xs font-semibold text-ink-muted">{t('adminOpenSourceAvailable')}</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {available.map((repo) => (
              <label key={repo.name} className="flex min-w-0 items-start gap-2 rounded-field border border-line px-3 py-2 text-xs">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={selectedNames.has(repo.name.toLowerCase())}
                  onChange={() => toggleRepo(repo.name)}
                />
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{repo.name}</span>
                  {repo.description ? <span className="line-clamp-2 text-ink-muted">{repo.description}</span> : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="space-y-2">
        <div className="text-xs font-semibold text-ink-muted">{t('adminOpenSourceSelected')}</div>
        {!openSource.repos.length ? <p className="text-xs text-ink-subtle">{t('adminOpenSourceNoneSelected')}</p> : null}
        {openSource.repos.map((repo, idx) => (
          <div key={repo.name} className="space-y-2 rounded-field border border-line p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 truncate text-sm font-semibold text-ink">{repo.name}</div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  className={smallButton}
                  onClick={() => moveRepo(idx, -1)}
                  disabled={idx === 0}
                  aria-label={t('adminMoveItemUp').replace('{index}', String(idx + 1))}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={smallButton}
                  onClick={() => moveRepo(idx, 1)}
                  disabled={idx === openSource.repos.length - 1}
                  aria-label={t('adminMoveItemDown').replace('{index}', String(idx + 1))}
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-field border border-red-300/70 px-2 py-1 text-[11px] font-medium text-critical-soft-ink hover:bg-critical-soft"
                  onClick={() => toggleRepo(repo.name)}
                  aria-label={t('adminRemoveRepo').replace('{name}', repo.name)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              {t('adminNugetPackageId')}
              <input
                value={repo.nugetPackageId}
                onChange={(ev) => updateRepo(idx, { nugetPackageId: ev.target.value })}
                className={inputClass}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
              {t('adminDescriptionOverride')}
              <textarea
                rows={3}
                value={repo.description}
                onChange={(ev) => updateRepo(idx, { description: ev.target.value })}
                className={inputClass}
                placeholder={githubDescription(repo.name) ?? t('adminDescriptionOverrideHint')}
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  )
}
