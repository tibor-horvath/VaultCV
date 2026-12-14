import type { MouseEvent, ReactNode } from 'react'
import { Check, ChevronDown, FileText, Link2, LoaderCircle, LogOut, Palette, Shield, SquarePen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LanguageSelector } from '../../components/LanguageSelector'
import { cn } from '../../components/ui/cn'
import type { MessageKey } from '../../i18n/messages'
import { useI18n } from '../../lib/i18n'
import { useTheme } from '../../lib/themeContext'
import { MenuDisclosure } from '../adminEditor/MenuDisclosure'

export type AdminPageId = 'dashboard' | 'editor' | 'share' | 'branding' | 'pdf'

const ADMIN_PAGES: { id: AdminPageId; to: string; label: MessageKey; icon: typeof Shield }[] = [
  { id: 'dashboard', to: '/admin', label: 'adminDashboard', icon: Shield },
  { id: 'editor', to: '/admin/editor', label: 'adminEditCv', icon: SquarePen },
  { id: 'share', to: '/admin/share', label: 'adminShareCv', icon: Link2 },
  { id: 'branding', to: '/admin/branding', label: 'adminBranding', icon: Palette },
  { id: 'pdf', to: '/admin/pdf', label: 'adminPdf', icon: FileText },
]

const PAGE_TITLE: Record<AdminPageId, MessageKey> = {
  dashboard: 'adminBreadcrumbAdmin',
  editor: 'adminEditCv',
  share: 'adminShareCv',
  branding: 'adminBranding',
  pdf: 'adminPdf',
}

const menuItemClass =
  'vc-focusable flex h-10 w-full items-center gap-2.5 rounded-field px-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink'

/** Light text button used for secondary actions in the bar (Refresh, Preview, Discard). */
export const adminBarButtonClass =
  'vc-focusable inline-flex h-9 items-center gap-1.5 rounded-field border border-line bg-surface px-3 text-xs font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink disabled:pointer-events-none disabled:opacity-55'

function initialsOf(email: string | undefined) {
  const name = (email ?? '').split('@')[0] ?? ''
  const parts = name.split(/[._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
  return letters.toUpperCase() || '?'
}

function ThemeChoice() {
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  return (
    <div className="flex items-center justify-between gap-3 px-2.5 py-1">
      <span id="admin-menu-theme" className="text-sm text-ink-muted">
        {t('adminMenuTheme')}
      </span>
      <div role="group" aria-labelledby="admin-menu-theme" className="flex rounded-field border border-line bg-surface-muted p-0.5">
        {(['light', 'dark'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => setTheme(value)}
            className={cn(
              'vc-focusable h-8 rounded-[0.45rem] px-3 text-xs font-semibold',
              theme === value ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink',
            )}
          >
            {t(value === 'light' ? 'themeLight' : 'themeDark')}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * The one top bar of every admin page. The left side (page icon and the Admin / Page breadcrumb)
 * and the account menu on the right are the same everywhere; `middle` and `actions` belong to the
 * page. With `hasUnsavedChanges`, leaving through the bar asks first.
 */
export function AdminTopBar(props: {
  page: AdminPageId
  signedInEmail?: string
  hasUnsavedChanges?: boolean
  middle?: ReactNode
  actions?: ReactNode
}) {
  const { page, signedInEmail, hasUnsavedChanges = false, middle, actions } = props
  const { t } = useI18n()
  const current = ADMIN_PAGES.find((p) => p.id === page)!
  const PageIcon = current.icon
  const confirmIfDirty = (event: MouseEvent<HTMLElement>) => {
    if (!hasUnsavedChanges) return
    if (!window.confirm(t('adminUnsavedLeaveConfirm'))) event.preventDefault()
  }

  return (
    // The background and rule reach both window edges (pseudo-element); the content stays on the page's grid.
    <header className="relative z-30 -mx-4 -mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 before:absolute before:inset-y-0 before:-inset-x-[100vmax] before:-z-10 before:border-b before:border-line before:bg-surface/95 before:backdrop-blur before:content-[''] sm:-mx-6 sm:-mt-6 sm:px-6 lg:sticky lg:top-0 lg:-mx-8 lg:px-8">
      {/* Phones: where you are and the account menu on the first row, the page's controls below. */}
      <div className="order-1 flex min-w-0 flex-1 items-center gap-3 lg:flex-none">
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-field bg-accent text-accent-ink shadow-card"
        >
          <PageIcon className="h-4 w-4" />
        </span>
        <nav aria-label={t('adminBreadcrumb')} className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1.5 text-sm">
            {page === 'dashboard' ? null : (
              <>
                <li>
                  <Link to="/admin" onClick={confirmIfDirty} className="vc-focusable rounded text-ink-muted hover:text-ink">
                    {t('adminBreadcrumbAdmin')}
                  </Link>
                </li>
                <li aria-hidden="true" className="text-ink-subtle">
                  /
                </li>
              </>
            )}
            <li className="min-w-0">
              <h1 aria-current="page" className="truncate text-sm font-semibold text-ink">
                {t(PAGE_TITLE[page])}
              </h1>
            </li>
          </ol>
        </nav>
      </div>

      <div className="order-2 lg:order-5">
        <AccountMenu page={page} signedInEmail={signedInEmail} confirmIfDirty={confirmIfDirty} />
      </div>

      {middle ? <div className="order-3 w-full lg:order-2 lg:w-auto">{middle}</div> : null}

      <div className="hidden flex-1 lg:order-3 lg:block" />

      {actions ? <div className="order-4 flex w-full flex-wrap items-center gap-2 lg:w-auto lg:justify-end">{actions}</div> : null}
    </header>
  )
}

function AccountMenu({
  page,
  signedInEmail,
  confirmIfDirty,
}: {
  page: AdminPageId
  signedInEmail?: string
  confirmIfDirty: (event: MouseEvent<HTMLElement>) => void
}) {
  const { t } = useI18n()
  return (
    <MenuDisclosure
      summaryLabel={t('adminAccountMenu')}
      summaryClassName={cn(
        'vc-focusable group inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-surface py-0 pl-[3px] pr-2.5 shadow-card hover:bg-surface-muted',
        '[[open]>&]:border-accent [[open]>&]:bg-accent-soft [[open]>&]:ring-2 [[open]>&]:ring-accent/30',
      )}
      summary={
        <>
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-soft-ink [[open]>summary>&]:bg-accent [[open]>summary>&]:text-accent-ink"
          >
            {initialsOf(signedInEmail)}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="h-3.5 w-3.5 text-ink-muted transition-transform [[open]>summary>&]:rotate-180 [[open]>summary>&]:text-accent-soft-ink"
          />
        </>
      }
      panelClassName="w-72"
    >
      <div className="space-y-0.5">
        {signedInEmail ? (
          <div className="mb-1 border-b border-line px-2.5 pb-2 pt-1.5 text-xs text-ink-muted">
            {t('adminSignedInAsPrefix')}
            <div className="truncate font-mono text-ink">{signedInEmail}</div>
          </div>
        ) : null}
        {ADMIN_PAGES.map(({ id, to, label, icon: Icon }) => {
          const active = id === page
          return (
            <Link
              key={id}
              to={to}
              onClick={active ? undefined : confirmIfDirty}
              aria-current={active ? 'page' : undefined}
              data-menu-close
              className={cn(menuItemClass, active && 'bg-accent-soft font-semibold text-accent-soft-ink hover:bg-accent-soft hover:text-accent-soft-ink')}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{t(label)}</span>
              {active ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
            </Link>
          )
        })}
        <div className="my-1.5 border-t border-line" />
        <div className="px-1.5 py-1">
          <LanguageSelector />
        </div>
        <ThemeChoice />
        <div className="my-1.5 border-t border-line" />
        {__DEMO_MODE__ ? (
          // The demo has no sign-in to leave: this goes back to the public site.
          <Link to="/" onClick={confirmIfDirty} data-menu-close className={menuItemClass}>
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> {t('demoLeaveAdmin')}
          </Link>
        ) : (
          <a href="/.auth/logout" onClick={confirmIfDirty} data-menu-close className={menuItemClass}>
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> {t('adminSignOut')}
          </a>
        )}
      </div>
    </MenuDisclosure>
  )
}

/**
 * Save status plus Discard and Save, for the right side of the bar. "All changes saved" when
 * clean, so the bar does not change shape; Save stays visible but disabled.
 */
export function AdminSaveControls(props: {
  isDirty: boolean
  saving: boolean
  saveLabel: string
  onSave: () => void
  onDiscard: () => void
  /** The editor shows its own save buttons on phones in a bottom bar, so it hides these there. */
  hideButtonsOnPhone?: boolean
  /** Keeps Save clickable with nothing to save (the editor's Save also validates). */
  allowSaveWhenClean?: boolean
  /** Disables the buttons, e.g. while the page loads. */
  disabled?: boolean
}) {
  const { isDirty, saving, saveLabel, onSave, onDiscard, hideButtonsOnPhone = false, allowSaveWhenClean = false, disabled = false } = props
  const { t } = useI18n()
  const phone = hideButtonsOnPhone ? 'hidden md:inline-flex' : 'inline-flex'
  return (
    <>
      <span role="status" aria-live="polite" className={cn('items-center gap-1.5 text-xs font-medium', hideButtonsOnPhone ? 'hidden md:inline-flex' : 'inline-flex flex-1 lg:flex-none')}>
        {saving ? null : isDirty ? (
          <span className="inline-flex items-center gap-1.5 text-caution-soft-ink">
            <span className="h-2 w-2 rounded-full bg-caution" aria-hidden="true" /> {t('adminUnsavedChanges')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-positive-soft-ink">
            <Check className="h-3.5 w-3.5" aria-hidden="true" /> {t('adminAllChangesSaved')}
          </span>
        )}
      </span>
      {isDirty ? (
        <button type="button" disabled={disabled || saving} onClick={onDiscard} className={cn(adminBarButtonClass, phone, 'border-transparent bg-transparent')}>
          {t('adminDiscard')}
        </button>
      ) : null}
      <button
        type="button"
        disabled={disabled || saving || (!isDirty && !allowSaveWhenClean)}
        onClick={onSave}
        className={cn(
          'vc-focusable h-9 items-center gap-1.5 rounded-field bg-accent px-4 text-xs font-semibold text-accent-ink shadow-card hover:bg-accent-hover disabled:opacity-55',
          phone,
        )}
      >
        {saving ? <LoaderCircle className="h-4 w-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" /> : null}
        {saving ? t('adminSaving') : saveLabel}
      </button>
    </>
  )
}
