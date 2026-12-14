import { AlertCircle, ChevronDown } from 'lucide-react'
import { useI18n } from '../../lib/i18n'

/**
 * The always-visible header of a collapsible entry card: what the entry is, when, how much of it is public,
 * and whether it needs fixing. Rendered inside a `<summary>`, so it must not contain interactive elements.
 */
export function EntrySummary(props: {
  title: string
  subtitle?: string
  publicCount: number
  total: number
  error?: string
}) {
  const { t } = useI18n()
  const { title, subtitle, publicCount, total, error } = props
  const allPublic = total > 0 && publicCount === total
  const visibilityLabel =
    publicCount === 0
      ? t('adminVisibilityNonePublic')
      : allPublic
        ? t('adminVisibilityAllPublic')
        : t('adminVisibilitySomePublic').replace('{count}', String(publicCount)).replace('{total}', String(total))

  return (
    <span className="flex min-h-11 items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{title || t('adminUntitled')}</span>
        {subtitle ? <span className="mt-0.5 block truncate text-xs text-ink-muted">{subtitle}</span> : null}
      </span>
      {error ? (
        <span className="hidden shrink-0 items-center gap-1 rounded-full bg-critical-soft px-2 py-0.5 text-[11px] font-semibold text-critical-soft-ink sm:inline-flex">
          <AlertCircle className="h-3 w-3" aria-hidden="true" /> {t('adminNeedsFix')}
        </span>
      ) : null}
      {error ? <AlertCircle className="h-4 w-4 shrink-0 text-critical sm:hidden" aria-label={t('adminNeedsFix')} /> : null}
      <span
        className={[
          'shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium',
          allPublic ? 'bg-positive-soft text-positive-soft-ink' : 'bg-surface-muted text-ink-muted',
        ].join(' ')}
      >
        {visibilityLabel}
      </span>
      <ChevronDown
        className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-open/entry:rotate-180"
        aria-hidden="true"
      />
    </span>
  )
}
