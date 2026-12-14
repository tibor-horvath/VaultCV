import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { SiGithubIcon, SiLinkedinIcon } from './icons/SimpleBrandIcons'
import { getBrand } from '../lib/brand'
import { useI18n } from '../lib/i18n'
import { sanitizeBrandmarkHtml, type Brandmark as BrandmarkData } from '../lib/siteBranding'
import type { ThemePreference } from '../lib/theme'
import { cn } from './ui/cn'

/** The html of an html brandmark in the active theme's variant, sanitized; empty for an image mark. */
function useSafeBrandmarkHtml(brandmark: BrandmarkData | undefined, theme: ThemePreference) {
  const html = brandmark?.type === 'html' ? (theme === 'dark' && brandmark.htmlDark) || brandmark.html : ''
  return useMemo(() => (html ? sanitizeBrandmarkHtml(html) : ''), [html])
}

/** The admin's footer mark, in the variant for the active theme (falling back to the light one). */
export function Brandmark({ brandmark, theme }: { brandmark: BrandmarkData; theme: ThemePreference }) {
  const safeHtml = useSafeBrandmarkHtml(brandmark, theme)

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
 * disclose. Escape or a click outside closes it. `bare` drops the chip's outline on a phone, where it
 * sits in a line of plain text rather than beside other buttons.
 */
export function CookieNotice({ bare = false, className }: { bare?: boolean; className?: string }) {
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
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={detailId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'vc-focusable inline-flex min-h-11 items-center gap-2 rounded-full border bg-surface px-3.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink',
          open ? 'border-line-strong text-ink' : 'border-line',
          bare && 'max-sm:-ml-1.5 max-sm:border-transparent max-sm:bg-transparent max-sm:px-1.5 max-sm:text-ink',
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

/** On a phone each link is a 44px outlined icon button; from `sm` up it is plain text in the bar. */
const footerLinkClass =
  'vc-focusable inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-field border border-line bg-surface text-xs font-medium text-ink-muted hover:text-ink sm:border-transparent sm:bg-transparent'

/**
 * From `sm` up, one bar under a hairline: who made it on the left (the admin's brandmark and the
 * copyright), what the site does with your data and where it comes from on the right.
 *
 * On a phone it is a compact grid. With a brandmark: the mark and the icon links share the top row,
 * then a hairline, then the cookie notice beside the version, then the copyright. Without one, the
 * cookie chip takes the mark's place beside the links, and the copyright and version close it off.
 * One set of elements serves both layouts, placed by the grid on a phone and by flex order above.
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
  // An html brandmark can sanitize to nothing; lay the footer out by what will actually render.
  const safeHtml = useSafeBrandmarkHtml(brandmark, theme)
  const hasMark = brandmark ? (brandmark.type === 'html' ? Boolean(safeHtml) : Boolean(brandmark.src)) : false

  return (
    <footer className={className}>
      <div
        className={cn(
          'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-line pt-5',
          'sm:flex sm:flex-wrap sm:gap-x-2 sm:gap-y-3',
          hasMark ? 'gap-y-3.5' : 'gap-y-3',
        )}
      >
        {hasMark && brandmark ? (
          <div className="col-start-1 row-start-1 min-w-0 justify-self-start sm:order-1 sm:mr-3 [&_img]:max-w-full">
            <Brandmark brandmark={brandmark} theme={theme} />
          </div>
        ) : null}
        <p
          className={cn(
            'col-span-2 text-xs text-ink-subtle sm:order-2',
            hasMark ? 'row-start-4 -mt-2.5 sm:mt-0 sm:border-l sm:border-line sm:py-1.5 sm:pl-5' : 'row-start-3',
          )}
        >
          &copy; {currentYear} {brand.copyrightName}. {t('footerRights')}{' '}
          <span aria-hidden="true">·</span>{' '}
          <a className="vc-focusable rounded underline-offset-2 hover:text-ink hover:underline" href={`${import.meta.env.BASE_URL}licenses`}>
            {t('footerLicenses')}
          </a>
        </p>
        <CookieNotice
          bare={hasMark}
          className={cn('col-start-1 justify-self-start sm:order-3 sm:ml-auto', hasMark ? 'row-start-3 -mt-1.5 sm:mt-0' : 'row-start-1')}
        />
        <span className="col-span-2 row-start-2 h-px bg-line sm:hidden" aria-hidden="true" />
        {/* The links stay one group, so a narrow screen never strands the LinkedIn icon alone. */}
        <div className="col-start-2 row-start-1 flex items-center gap-x-2 sm:order-4">
          <span className="mx-1.5 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
          <a className={cn(footerLinkClass, 'sm:px-2.5')} href={brand.repoUrl} target="_blank" rel="noreferrer">
            <SiGithubIcon className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{brand.name}</span>
            <span className="hidden rounded-md border border-line px-1.5 py-px font-mono text-2xs text-ink-subtle sm:inline">
              v{brand.version}
            </span>
          </a>
          <a className={footerLinkClass} href={brand.linkedInUrl} target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <SiLinkedinIcon className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
        {/* On a phone the version leaves the icon-only source link and sits on its own. */}
        <span
          className={cn(
            'font-mono text-2xs text-ink-subtle sm:hidden',
            hasMark ? 'col-start-2 row-start-3 -mt-1.5 justify-self-end' : 'col-span-2 row-start-4 -mt-1.5',
          )}
        >
          {brand.name} v{brand.version}
        </span>
      </div>
    </footer>
  )
}
