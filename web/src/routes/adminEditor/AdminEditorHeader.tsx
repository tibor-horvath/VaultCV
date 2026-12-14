import type { MouseEvent } from 'react'
import { Check, Eye, GripVertical, Link2, LoaderCircle, LogOut, Plus, Shield, SquarePen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LanguageSelector } from '../../components/LanguageSelector'
import type { LocaleItem } from './types'
import { useI18n } from '../../lib/i18n'
import { MenuDisclosure } from './MenuDisclosure'

const menuItemClass =
  'vc-focusable flex h-10 w-full items-center gap-2 rounded-field px-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink'

function initialsOf(email: string | undefined) {
  const name = (email ?? '').split('@')[0] ?? ''
  const parts = name.split(/[._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
  return letters.toUpperCase() || '?'
}

/**
 * The editor's single top bar. It answers three questions: which CV language am I editing (and is it live), are my
 * changes saved, and where do I go next. Navigation and sign-out live in the account menu so they don't compete with
 * editing controls.
 */
export function AdminEditorHeader(props: {
  locale: string
  locales: LocaleItem[]
  addableLocales: LocaleItem[]
  setLocale: (locale: string) => void
  onAddLocale: (locale: string) => void
  isLocaleEnabled: boolean
  onToggleLocaleEnabled: (enabled: boolean) => void
  /** Locales hidden from the public CV; drives the Live/Hidden badge on languages other than the one being edited. */
  disabledLocales?: string[]
  hasUnsavedChanges: boolean
  loading: boolean
  saving: boolean
  signedInEmail?: string
  onSave: () => void
  onDiscard?: () => void
  onOpenReorderSheet?: () => void
  previewOpen?: boolean
  onTogglePreview?: () => void
}) {
  const {
    locale,
    locales,
    addableLocales,
    setLocale,
    onAddLocale,
    isLocaleEnabled,
    onToggleLocaleEnabled,
    disabledLocales,
    hasUnsavedChanges,
    loading,
    saving,
    signedInEmail,
    onSave,
    onDiscard,
    onOpenReorderSheet,
    previewOpen,
    onTogglePreview,
  } = props
  const { t } = useI18n()
  const confirmIfDirty = (event: MouseEvent<HTMLElement>) => {
    if (!hasUnsavedChanges) return
    const confirmed = window.confirm(t('adminUnsavedLeaveConfirm'))
    if (!confirmed) event.preventDefault()
  }
  const busy = loading || saving

  const statusBadgeClass = (live: boolean) =>
    [
      'rounded-full px-1.5 py-px text-[10px] font-semibold',
      live ? 'bg-positive-soft text-positive-soft-ink' : 'bg-surface-sunken text-ink-muted',
    ].join(' ')

  return (
    <header className="-mx-4 -mt-5 flex flex-col gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:-mt-6 sm:px-6 lg:sticky lg:top-0 lg:z-30 lg:-mx-8 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-field bg-accent text-accent-ink shadow-card"
        >
          <SquarePen className="h-4 w-4" />
        </span>
        <nav aria-label={t('adminBreadcrumb')} className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1.5 text-sm">
            <li>
              <Link to="/admin" onClick={confirmIfDirty} className="vc-focusable rounded text-ink-muted hover:text-ink">
                {t('adminBreadcrumbAdmin')}
              </Link>
            </li>
            <li aria-hidden="true" className="text-ink-subtle">
              /
            </li>
            <li className="min-w-0">
              <h1 aria-current="page" className="truncate text-sm font-semibold text-ink">
                {t('adminEditCv')}
              </h1>
            </li>
          </ol>
        </nav>
      </div>

      <div
        role="group"
        aria-label={t('adminCvLocale')}
        className="flex max-w-full flex-wrap items-center gap-1 self-start rounded-card border border-line bg-surface-muted p-1 lg:self-auto"
      >
        {locales.map((l) => {
          const active = l.locale === locale
          const live = active ? isLocaleEnabled : !(disabledLocales ?? []).includes(l.locale)
          const name = l.label ?? l.locale.toUpperCase()
          const statusLabel = live ? t('adminLocaleLive') : t('adminLocaleHidden')
          if (!active) {
            return (
              <button
                key={l.locale}
                type="button"
                aria-pressed={false}
                data-locale={l.locale}
                onClick={() => setLocale(l.locale)}
                className="vc-focusable inline-flex h-9 items-center gap-2 rounded-field px-3 text-sm font-medium text-ink-muted hover:text-ink"
              >
                {name}
                <span className={statusBadgeClass(live)}>{statusLabel}</span>
              </button>
            )
          }
          // The language being edited: its badge is the switch that publishes or hides it.
          return (
            <span key={l.locale} className="inline-flex h-9 items-center gap-1 rounded-field bg-surface pl-3 pr-1 shadow-card">
              <button
                type="button"
                aria-pressed
                data-locale={l.locale}
                onClick={() => setLocale(l.locale)}
                className="vc-focusable rounded text-sm font-semibold text-ink"
              >
                {name}
              </button>
              <button
                type="button"
                aria-pressed={live}
                title={t('adminLocaleVisibilityTitle')}
                onClick={() => onToggleLocaleEnabled(!isLocaleEnabled)}
                className={`vc-focusable inline-flex min-h-7 items-center rounded-full px-1 ${live ? 'hover:bg-positive-soft' : 'hover:bg-surface-muted'}`}
              >
                <span className={statusBadgeClass(live)}>{statusLabel}</span>
              </button>
            </span>
          )
        })}
        {addableLocales.length ? (
          <MenuDisclosure
            align="start"
            summaryLabel={t('adminAddLanguage')}
            summaryClassName="vc-focusable inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-field text-ink-muted hover:bg-surface hover:text-ink"
            summary={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            <div role="menu" aria-label={t('adminAddLanguage')}>
              <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                {t('adminAddLanguage')}
              </div>
              {addableLocales.map((l) => (
                <button
                  key={l.locale}
                  type="button"
                  role="menuitem"
                  data-menu-close
                  className={menuItemClass}
                  onClick={() => onAddLocale(l.locale)}
                >
                  {l.label ? `${l.label} (${l.locale})` : l.locale}
                </button>
              ))}
            </div>
          </MenuDisclosure>
        ) : null}
      </div>

      <div className="hidden flex-1 lg:block" />

      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {onOpenReorderSheet ? (
          <button
            type="button"
            onClick={onOpenReorderSheet}
            className="vc-focusable inline-flex h-9 items-center gap-2 rounded-field border border-line bg-surface px-3 text-xs font-semibold text-ink-muted hover:bg-surface-muted lg:hidden"
          >
            <GripVertical className="h-3.5 w-3.5 shrink-0" /> {t('adminReorderSections')}
          </button>
        ) : null}

        <span role="status" aria-live="polite" className="hidden items-center gap-1.5 text-xs font-medium md:inline-flex">
          {saving ? null : hasUnsavedChanges ? (
            <span className="inline-flex items-center gap-1.5 text-caution-soft-ink">
              <span className="h-2 w-2 rounded-full bg-caution" aria-hidden="true" /> {t('adminUnsavedChanges')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-positive-soft-ink">
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> {t('adminAllChangesSaved')}
            </span>
          )}
        </span>
        {onTogglePreview ? (
          <button
            type="button"
            aria-pressed={Boolean(previewOpen)}
            onClick={onTogglePreview}
            className={[
              'vc-focusable inline-flex h-9 items-center gap-1.5 rounded-field border px-3 text-xs font-semibold',
              previewOpen
                ? 'border-accent/40 bg-accent-soft text-accent-soft-ink'
                : 'border-line bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink',
            ].join(' ')}
          >
            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {t('adminPreview')}
          </button>
        ) : null}
        {hasUnsavedChanges && onDiscard ? (
          <button
            type="button"
            disabled={busy}
            onClick={onDiscard}
            className="vc-focusable hidden h-9 items-center rounded-field px-3 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink disabled:opacity-55 md:inline-flex"
          >
            {t('adminDiscard')}
          </button>
        ) : null}
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="vc-focusable hidden h-9 items-center gap-1.5 rounded-field bg-accent px-4 text-xs font-semibold text-accent-ink shadow-card hover:bg-accent-hover disabled:opacity-55 md:inline-flex"
        >
          {saving ? <LoaderCircle className="h-4 w-4 shrink-0 motion-safe:animate-spin" /> : null}
          {saving ? t('adminSaving') : t('adminSaveChanges')}
        </button>

        <MenuDisclosure
          summaryLabel={t('adminAccountMenu')}
          summaryClassName="vc-focusable inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-line bg-accent-soft text-xs font-semibold text-accent-soft-ink"
          summary={<span aria-hidden="true">{initialsOf(signedInEmail)}</span>}
        >
          <div className="space-y-1">
            {signedInEmail ? (
              <div className="border-b border-line px-2.5 pb-2 pt-1.5 text-xs text-ink-muted">
                {t('adminSignedInAsPrefix')}
                <div className="truncate font-mono text-ink">{signedInEmail}</div>
              </div>
            ) : null}
            <Link to="/admin" onClick={confirmIfDirty} data-menu-close className={menuItemClass}>
              <Shield className="h-4 w-4 shrink-0" /> {t('adminDashboard')}
            </Link>
            <Link to="/admin/share" onClick={confirmIfDirty} data-menu-close className={menuItemClass}>
              <Link2 className="h-4 w-4 shrink-0" /> {t('adminShareCv')}
            </Link>
            <div className="px-1.5 py-1">
              <LanguageSelector />
            </div>
            <a href="/.auth/logout" onClick={confirmIfDirty} data-menu-close className={menuItemClass}>
              <LogOut className="h-4 w-4 shrink-0" /> {t('adminSignOut')}
            </a>
          </div>
        </MenuDisclosure>
      </div>
    </header>
  )
}
