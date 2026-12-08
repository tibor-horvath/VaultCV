import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { SiGithubIcon, SiLinkedinIcon } from './icons/SimpleBrandIcons'
import { getBrand } from '../lib/brand'
import { useI18n } from '../lib/i18n'
import { sanitizeBrandmarkHtml, type Brandmark as BrandmarkData } from '../lib/siteBranding'
import type { ThemePreference } from '../lib/theme'
import { cn } from './ui/cn'

/** The admin's footer mark, in the variant for the active theme (falling back to the light one). */
export function Brandmark({ brandmark, theme }: { brandmark: BrandmarkData; theme: ThemePreference }) {
  const html = brandmark.type === 'html' ? (theme === 'dark' && brandmark.htmlDark) || brandmark.html : ''
  const safeHtml = useMemo(() => (html ? sanitizeBrandmarkHtml(html) : ''), [html])

  if (brandmark.type === 'html') {
    if (!safeHtml) return null
    // Sanitized above: no scripts, handlers, styles or forms survive, and links open in a new tab.
    return (
      <div
        className="flex max-w-full justify-center overflow-hidden [&_a]:inline-block [&_a]:rounded-xl [&_img]:max-w-full [&_svg]:h-auto [&_svg]:max-w-full"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    )
  }

  const src = (theme === 'dark' && brandmark.srcDark) || brandmark.src
  const image = <img src={src} alt={brandmark.alt ?? ''} className="block h-auto max-h-16 w-auto max-w-[15rem]" />
  if (!brandmark.href) return image
  return (
    <a className="vc-focusable inline-block rounded-xl" href={brandmark.href} target="_blank" rel="noopener noreferrer">
      {image}
    </a>
  )
}

/**
 * The cookie notice as a quiet chip that states the gist, opening the full explanation in a popover
 * above it. The site sets one strictly necessary cookie, so there is nothing to consent to — only to
 * disclose. Escape or a click outside closes it.
 */
export function CookieNotice() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const detailId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [before, after = ''] = t('cookieNoticeDetail').split('{cookie}')

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={detailId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'vc-focusable inline-flex min-h-11 items-center gap-2 rounded-full border bg-surface px-3.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink',
          open ? 'border-line-strong text-ink' : 'border-line',
        )}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-positive-soft-ink" aria-hidden="true" />
        <span>{t('cookieNoticeChip')}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform duration-150 motion-reduce:transition-none',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      <div
        id={detailId}
        hidden={!open}
        className="absolute bottom-full left-0 z-20 mb-2 w-[min(22rem,calc(100vw-2rem))] rounded-field border border-line-strong bg-surface-muted px-4 py-3 text-left shadow-overlay sm:left-auto sm:right-0"
      >
        <p className="text-xs font-semibold text-ink">{t('cookieNoticeSummary')}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          {before}
          <code className="rounded border border-line bg-surface px-1 py-px font-mono text-2xs text-ink">
            cv_session
          </code>
          {after}
        </p>
      </div>
    </div>
  )
}

const footerLinkClass =
  'vc-focusable inline-flex min-h-11 items-center gap-2 rounded-field text-xs font-medium text-ink-muted hover:text-ink'

/**
 * One bar under a hairline: who made it on the left (the admin's brandmark and the copyright), what
 * the site does with your data and where it comes from on the right. On a phone the two halves stack.
 */
export function SiteFooter({
  brandmark,
  theme,
  className,
}: {
  brandmark?: BrandmarkData
  theme: ThemePreference
  className?: string
}) {
  const { t } = useI18n()
  const brand = getBrand()
  const currentYear = new Date().getFullYear()

  return (
    <footer className={className}>
      <div className="flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
          {/* An html brandmark can sanitize to nothing, so the divider keys off what actually rendered. */}
          <div className="max-w-full empty:hidden">
            {brandmark ? <Brandmark brandmark={brandmark} theme={theme} /> : null}
          </div>
          <p className="text-xs text-ink-subtle sm:[div:not(:empty)+&]:border-l sm:[div:not(:empty)+&]:border-line sm:[div:not(:empty)+&]:py-1.5 sm:[div:not(:empty)+&]:pl-5">
            &copy; {currentYear} {brand.copyrightName}. {t('footerRights')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <CookieNotice />
          {/* The links wrap as one group, so a narrow screen never strands the LinkedIn icon alone. */}
          <div className="flex items-center gap-x-1 sm:gap-x-2">
            <span className="mx-1.5 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
            <a className={cn(footerLinkClass, 'px-2.5')} href={brand.repoUrl} target="_blank" rel="noreferrer">
              <SiGithubIcon className="h-4 w-4" aria-hidden="true" />
              <span>{brand.name}</span>
              <span className="rounded-md border border-line px-1.5 py-px font-mono text-2xs text-ink-subtle">
                v{brand.version}
              </span>
            </a>
            <a
              className={cn(footerLinkClass, 'w-11 justify-center')}
              href={brand.linkedInUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
            >
              <SiLinkedinIcon className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
