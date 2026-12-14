import { useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronLeft, Download, Search } from 'lucide-react'
import { getBrand } from '../lib/brand'
import { useI18n } from '../lib/i18n'
import {
  OTHER_FILTER,
  displayLicense,
  licenseFilters,
  matchesFilter,
  noticesUrl,
  parseThirdPartyNotices,
  type NoticeEntry,
} from '../lib/thirdPartyNotices'
import { LanguageSelector } from '../components/LanguageSelector'
import { ThemeToggle } from '../components/ThemeToggle'
import { Badge, type BadgeTone } from '../components/ui/Badge'
import { cn } from '../components/ui/cn'

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; entries: NoticeEntry[] }

function licenseTone(license: string): BadgeTone {
  if (license === 'MIT') return 'accent'
  if (license === 'ISC') return 'positive'
  return license ? 'caution' : 'neutral'
}

function useNotices(): LoadState {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(noticesUrl(), { headers: { accept: 'text/plain' } })
        const entries = res.ok ? parseThirdPartyNotices(await res.text()) : null
        if (!cancelled) setState(entries ? { status: 'ready', entries } : { status: 'error' })
      } catch {
        if (!cancelled) setState({ status: 'error' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])
  return state
}

function NoticeRow({ entry, open, onToggle, first }: { entry: NoticeEntry; open: boolean; onToggle: () => void; first: boolean }) {
  const { t } = useI18n()
  const panelId = useId()
  const isPackage = entry.kind === 'package'
  const subtitle = entry.kind === 'project' ? t('licensesThisApp') : entry.kind === 'asset' ? t('licensesFont') : entry.version

  return (
    <li className={cn(!first && 'border-t border-line')}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="vc-focusable flex min-h-[3.25rem] w-full items-center gap-3 px-4 py-2.5 text-left text-ink hover:bg-surface-muted focus-visible:bg-surface-muted sm:px-5"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className={cn('text-sm [overflow-wrap:anywhere]', isPackage ? 'font-mono font-medium' : 'font-semibold')}>
            {entry.name}
          </span>
          {subtitle ? <span className="text-xs text-ink-subtle">{subtitle}</span> : null}
        </span>
        {entry.license ? <Badge tone={licenseTone(entry.license)}>{displayLicense(entry.license)}</Badge> : null}
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150 motion-reduce:transition-none',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      <div id={panelId} hidden={!open} className="space-y-2.5 px-4 pb-4 sm:px-5 sm:pb-5">
        {entry.sourceUrl ? (
          <a
            href={entry.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="vc-focusable inline-block rounded text-xs text-accent-soft-ink [overflow-wrap:anywhere] hover:underline"
          >
            {entry.sourceUrl}
          </a>
        ) : null}
        {open ? (
          <pre
            tabIndex={0}
            aria-label={t('licensesTextLabel').replace('{name}', entry.name)}
            className="vc-focusable max-h-72 overflow-auto whitespace-pre-wrap rounded-field border border-line bg-surface-muted p-4 font-mono text-xs leading-relaxed text-ink-muted [overflow-wrap:anywhere] focus-visible:border-accent"
          >
            {entry.text || t('licensesNoText')}
          </pre>
        ) : null}
      </div>
    </li>
  )
}

function NoticeList({ entries, open, onToggle }: { entries: NoticeEntry[]; open: string | null; onToggle: (key: string) => void }) {
  return (
    <ul className="vc-card overflow-hidden">
      {entries.map((entry, index) => {
        const key = `${entry.kind}:${entry.name}@${entry.version}`
        return <NoticeRow key={key} entry={entry} first={index === 0} open={open === key} onToggle={() => onToggle(key)} />
      })}
    </ul>
  )
}

/**
 * `/licenses`: the third-party notices the build writes to `/third-party-notices.txt`, as a page.
 * The page reads that file at runtime, so the text never enters the JS bundle and the file stays the
 * one source (docs/third-party-licenses.md).
 */
export default function LicensesRoute() {
  const { t } = useI18n()
  const brand = getBrand()
  const state = useNotices()
  const searchId = useId()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => {
    const previous = document.title
    document.title = `${t('licensesTitle')} · ${brand.name}`
    return () => {
      document.title = previous
    }
  }, [t, brand.name])

  const entries = useMemo(() => (state.status === 'ready' ? state.entries : []), [state])
  const own = useMemo(() => entries.filter((e) => e.kind !== 'package'), [entries])
  const packages = useMemo(() => entries.filter((e) => e.kind === 'package'), [entries])
  const filters = useMemo(() => licenseFilters(packages), [packages])
  const needle = query.trim().toLowerCase()
  const shown = packages.filter((p) => matchesFilter(p, filter, filters) && (!needle || p.name.toLowerCase().includes(needle)))
  const toggle = (key: string) => setOpen((current) => (current === key ? null : key))

  const filterButtons = [{ id: null as string | null, label: t('licensesFilterAll'), count: packages.length }].concat(
    filters.map((f) => ({ id: f.id, label: f.id === OTHER_FILTER ? t('licensesFilterOther') : f.id, count: f.count })),
  )

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="vc-focusable -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-field px-2 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {t('licensesBack')}
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSelector />
          <ThemeToggle />
        </div>
      </div>

      <header className="mt-8 sm:mt-10">
        <p className="vc-eyebrow text-accent-soft-ink">{t('licensesEyebrow')}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{t('licensesTitle')}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">{t('licensesIntro')}</p>
      </header>

      <div className="vc-card mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <div className="flex flex-col">
          <span className="text-xs text-ink-subtle">{t('licensesComponents')}</span>
          <span className="text-lg font-semibold text-ink">{state.status === 'ready' ? entries.length : '–'}</span>
        </div>
        <span className="hidden w-px self-stretch bg-line sm:block" aria-hidden="true" />
        <div className="flex flex-col">
          <span className="text-xs text-ink-subtle">{t('licensesVersion')}</span>
          <span className="text-lg font-semibold text-ink">{brand.version}</span>
        </div>
        <span className="hidden w-px self-stretch bg-line sm:block" aria-hidden="true" />
        <div className="flex min-w-[12rem] flex-1 flex-col">
          <span className="text-xs text-ink-subtle">{t('licensesSource')}</span>
          <span className="text-sm text-ink-muted">{t('licensesGenerated')}</span>
        </div>
        <a
          href={noticesUrl()}
          className="vc-focusable inline-flex min-h-11 items-center gap-2 rounded-field border border-line bg-surface px-4 text-sm font-medium text-ink shadow-card hover:border-line-strong hover:bg-surface-muted"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {t('licensesPlainText')}
        </a>
      </div>

      {state.status === 'loading' ? (
        <p className="py-16 text-center text-sm text-ink-subtle" aria-busy="true">
          {t('loading')}
        </p>
      ) : state.status === 'error' ? (
        <div className="vc-card mt-8 px-5 py-6 text-sm leading-relaxed text-ink-muted">
          <p>{t('licensesLoadError')}</p>
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[16rem] flex-1">
              <label htmlFor={searchId} className="sr-only">
                {t('licensesSearch')}
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden="true" />
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('licensesSearch')}
                className="vc-field h-11 pl-10"
              />
            </div>
            <div role="group" aria-label={t('licensesFilterLabel')} className="flex flex-wrap gap-2">
              {filterButtons.map((f) => {
                const on = filter === f.id
                return (
                  <button
                    key={f.id ?? 'all'}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFilter(f.id)}
                    className={cn(
                      'vc-focusable inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium',
                      on
                        ? 'border-accent bg-accent-soft text-accent-soft-ink'
                        : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
                    )}
                  >
                    {f.label}
                    <span className={cn('text-xs', on ? 'text-accent-soft-ink' : 'text-ink-subtle')}>{f.count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <h2 className="vc-eyebrow mb-2.5 mt-9">{t('licensesThisSite')}</h2>
          <NoticeList entries={own} open={open} onToggle={toggle} />

          <div className="mb-2.5 mt-9 flex items-baseline justify-between gap-3">
            <h2 className="vc-eyebrow">{t('licensesPackages')}</h2>
            <span className="text-xs text-ink-subtle" aria-live="polite">
              {(filter || needle ? t('licensesShownCount') : t('licensesPackageCount')).replace(
                '{count}',
                String(filter || needle ? shown.length : packages.length),
              )}
            </span>
          </div>
          {shown.length ? (
            <NoticeList entries={shown} open={open} onToggle={toggle} />
          ) : (
            <p className="vc-card px-5 py-7 text-center text-sm text-ink-muted">{t('licensesNoMatch')}</p>
          )}

          <p className="mt-7 text-xs leading-relaxed text-ink-subtle">
            {t('licensesFootnote')}{' '}
            <a href={noticesUrl()} className="vc-focusable rounded font-mono text-accent-soft-ink hover:underline">
              /third-party-notices.txt
            </a>
          </p>
        </>
      )}
    </div>
  )
}
