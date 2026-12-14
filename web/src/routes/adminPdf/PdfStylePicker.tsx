import { ModernPdfThumb } from '../../components/cv/PdfThumbs'
import { cn } from '../../components/ui/cn'
import type { MessageKey } from '../../i18n/messages'
import { useI18n } from '../../lib/i18n'
import {
  DEFAULT_PDF_THEME,
  MODERN_PALETTES,
  PDF_MODERN_LAYOUTS,
  PDF_THEMES,
  type PdfModernLayout,
  type PdfThemeId,
} from '../../lib/pdfThemes'

const PDF_THEME_COPY: Record<PdfThemeId, { name: MessageKey; hint: MessageKey }> = {
  indigo: { name: 'adminPdfThemeIndigo', hint: 'adminPdfThemeIndigoHint' },
  teal: { name: 'adminPdfThemeTeal', hint: 'adminPdfThemeTealHint' },
  graphite: { name: 'adminPdfThemeGraphite', hint: 'adminPdfThemeGraphiteHint' },
  burgundy: { name: 'adminPdfThemeBurgundy', hint: 'adminPdfThemeBurgundyHint' },
  forest: { name: 'adminPdfThemeForest', hint: 'adminPdfThemeForestHint' },
}

const PDF_LAYOUT_COPY: Record<PdfModernLayout, { name: MessageKey; hint: MessageKey }> = {
  sidebar: { name: 'adminPdfLayoutSidebar', hint: 'adminPdfLayoutSidebarHint' },
  banner: { name: 'adminPdfLayoutBanner', hint: 'adminPdfLayoutBannerHint' },
  timeline: { name: 'adminPdfLayoutTimeline', hint: 'adminPdfLayoutTimelineHint' },
}

export type PdfStyle = { layout: PdfModernLayout; theme: PdfThemeId }

/**
 * The Modern PDF's style in one control: a layout switch, theme swatches, and a miniature of the
 * page that follows both. Native radios underneath, so arrow keys move within each group.
 */
export function PdfStylePicker({
  value,
  onChange,
  name,
}: {
  value: PdfStyle
  onChange: (style: PdfStyle) => void
  /** Prefix for the radio group names and label ids; unique per page. */
  name: string
}) {
  const { t } = useI18n()
  const layoutLabel = `${name}-layout`
  const themeLabel = `${name}-theme`
  const themeCopy = PDF_THEME_COPY[value.theme]
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-stretch">
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span id={layoutLabel} className="text-sm font-semibold text-ink">
            {t('adminPdfLayout')}
          </span>
          <div
            role="radiogroup"
            aria-labelledby={layoutLabel}
            className="flex self-start rounded-[0.8rem] border border-line bg-surface-muted p-1 max-sm:self-stretch"
          >
            {PDF_MODERN_LAYOUTS.map((layout) => {
              const active = value.layout === layout
              return (
                <label
                  key={layout}
                  className={cn(
                    'flex h-11 cursor-pointer items-center justify-center rounded-[0.6rem] px-4 text-sm font-semibold max-sm:flex-1',
                    'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent',
                    active ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  <input
                    type="radio"
                    name={layoutLabel}
                    value={layout}
                    checked={active}
                    onChange={() => onChange({ ...value, layout })}
                    className="sr-only"
                  />
                  {t(PDF_LAYOUT_COPY[layout].name)}
                </label>
              )
            })}
          </div>
          <p className="max-w-md text-[13px] leading-snug text-ink-muted">{t(PDF_LAYOUT_COPY[value.layout].hint)}</p>
        </div>

        <div className="flex flex-col gap-2">
          <span id={themeLabel} className="text-sm font-semibold text-ink">
            {t('adminPdfColorTheme')}
            <span className="font-medium text-ink-muted">
              {' · '}
              {t(themeCopy.name)}
              {value.theme === DEFAULT_PDF_THEME ? ` (${t('adminPdfThemeDefault')})` : ''}
            </span>
          </span>
          <div role="radiogroup" aria-labelledby={themeLabel} className="flex flex-wrap gap-2.5">
            {PDF_THEMES.map((theme) => {
              const active = value.theme === theme
              const p = MODERN_PALETTES[theme]
              return (
                <label
                  key={theme}
                  title={t(PDF_THEME_COPY[theme].name)}
                  className={cn(
                    'flex h-11 w-11 cursor-pointer rounded-full bg-surface p-[3px]',
                    'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2',
                    active ? 'border-2 border-accent' : 'border border-line hover:border-line-strong',
                  )}
                >
                  <input
                    type="radio"
                    name={themeLabel}
                    value={theme}
                    checked={active}
                    onChange={() => onChange({ ...value, theme })}
                    aria-label={t(PDF_THEME_COPY[theme].name)}
                    className="sr-only"
                  />
                  {/* Paper colors: the same in dark mode. */}
                  <span className="flex flex-1 overflow-hidden rounded-full" aria-hidden="true">
                    <span className="flex-1" style={{ backgroundColor: p.sidebar }} />
                    <span className="flex-1" style={{ backgroundColor: p.accent }} />
                  </span>
                </label>
              )
            })}
          </div>
          <p className="text-[13px] leading-snug text-ink-muted">{t(themeCopy.hint)}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-center rounded-field bg-surface-muted px-12 py-6" aria-hidden="true">
        {/* Scaled from its phone size; the margin reserves the room the scale adds. */}
        <span className="my-[42px] scale-[2]">
          <ModernPdfThumb theme={value.theme} layout={value.layout} />
        </span>
      </div>
    </div>
  )
}
