import { ModernPdfThumb } from '../../components/cv/PdfThumbs'
import { cn } from '../../components/ui/cn'
import type { MessageKey } from '../../i18n/messages'
import { useI18n } from '../../lib/i18n'
import { DEFAULT_PDF_THEME, MODERN_PALETTES, PDF_THEMES, type PdfThemeId } from '../../lib/pdfThemes'

const PDF_THEME_COPY: Record<PdfThemeId, { name: MessageKey; hint: MessageKey }> = {
  indigo: { name: 'adminPdfThemeIndigo', hint: 'adminPdfThemeIndigoHint' },
  teal: { name: 'adminPdfThemeTeal', hint: 'adminPdfThemeTealHint' },
  graphite: { name: 'adminPdfThemeGraphite', hint: 'adminPdfThemeGraphiteHint' },
  burgundy: { name: 'adminPdfThemeBurgundy', hint: 'adminPdfThemeBurgundyHint' },
  forest: { name: 'adminPdfThemeForest', hint: 'adminPdfThemeForestHint' },
}

/** Sidebar, accent and tint of a theme, side by side. Paper colors, so the same in dark mode. */
function ThemeSwatch({ theme }: { theme: PdfThemeId }) {
  const p = MODERN_PALETTES[theme]
  return (
    <span className="flex h-8 w-12 shrink-0 overflow-hidden rounded-[0.45rem] border border-line" aria-hidden="true">
      <span className="w-[40%]" style={{ backgroundColor: p.sidebar }} />
      <span className="w-[30%]" style={{ backgroundColor: p.accent }} />
      <span className="w-[30%]" style={{ backgroundColor: p.tint }} />
    </span>
  )
}

/** Radio list of the Modern PDF themes, with a miniature of the selected one beside it. */
export function PdfThemePicker({
  value,
  onChange,
  name,
  labelledBy,
}: {
  value: PdfThemeId
  onChange: (theme: PdfThemeId) => void
  /** Radio group name; unique per page. */
  name: string
  labelledBy: string
}) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div role="radiogroup" aria-labelledby={labelledBy} className="grid min-w-0 flex-1 grid-cols-1 gap-2.5 md:grid-cols-2">
        {PDF_THEMES.map((theme) => {
          const active = value === theme
          return (
            <label
              key={theme}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-field border p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent',
                active ? 'border-accent bg-accent-soft ring-1 ring-accent' : 'border-line bg-surface hover:border-line-strong',
              )}
            >
              <input type="radio" name={name} value={theme} checked={active} onChange={() => onChange(theme)} className="sr-only" />
              <ThemeSwatch theme={theme} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {t(PDF_THEME_COPY[theme].name)}
                  {theme === DEFAULT_PDF_THEME ? (
                    <span className="text-xs font-normal text-ink-subtle">· {t('adminPdfThemeDefault')}</span>
                  ) : null}
                </span>
                <span className="text-xs text-ink-subtle">{t(PDF_THEME_COPY[theme].hint)}</span>
              </span>
            </label>
          )
        })}
      </div>
      <div className="flex shrink-0 items-end justify-center self-center rounded-field bg-surface-muted px-10 pt-6 sm:self-start" aria-hidden="true">
        <span className="origin-bottom scale-[1.75] [margin-top:62px]">
          <ModernPdfThumb theme={value} />
        </span>
      </div>
    </div>
  )
}
