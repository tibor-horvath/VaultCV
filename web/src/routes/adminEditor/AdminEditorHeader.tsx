import { Eye, GripVertical, Plus } from 'lucide-react'
import type { LocaleItem } from './types'
import { useI18n } from '../../lib/i18n'
import { AdminSaveControls, AdminTopBar } from '../adminShared/AdminTopBar'
import { MenuDisclosure } from './MenuDisclosure'

const menuItemClass =
  'vc-focusable flex h-10 w-full items-center gap-2 rounded-field px-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink'

/**
 * The editor's top bar: the shared admin bar with the CV languages in the middle (which one am I editing, and is it
 * live) and the save state and Preview on the right.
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

  const statusBadgeClass = (live: boolean) =>
    [
      'rounded-full px-1.5 py-px text-[10px] font-semibold',
      live ? 'bg-positive-soft text-positive-soft-ink' : 'bg-surface-sunken text-ink-muted',
    ].join(' ')

  return (
    <AdminTopBar
      page="editor"
      signedInEmail={signedInEmail}
      hasUnsavedChanges={hasUnsavedChanges}
      middle={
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
      }
      actions={
        <>
          {onOpenReorderSheet ? (
            <button
              type="button"
              onClick={onOpenReorderSheet}
              className="vc-focusable inline-flex h-9 items-center gap-2 rounded-field border border-line bg-surface px-3 text-xs font-semibold text-ink-muted hover:bg-surface-muted lg:hidden"
            >
              <GripVertical className="h-3.5 w-3.5 shrink-0" /> {t('adminReorderSections')}
            </button>
          ) : null}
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
          <AdminSaveControls
            isDirty={hasUnsavedChanges}
            saving={saving}
            disabled={loading}
            saveLabel={t('adminSaveChanges')}
            onSave={onSave}
            onDiscard={onDiscard ?? (() => {})}
            hideButtonsOnPhone
            allowSaveWhenClean
          />
        </>
      }
    />
  )
}
