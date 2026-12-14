import { useEffect, useMemo, useState } from 'react'
import { Eye, Maximize2, Minimize2, X } from 'lucide-react'
import { BasicsCard } from '../../components/cv/BasicsCard'
import { PublicCvSections } from '../../components/cv/PublicCvSections'
import { normalizeCvDataFromPublicPayload } from '../../lib/publicProfile'
import { toPublicLandingCv } from '../../lib/publicLandingCv'
import { useI18n } from '../../lib/i18n'

/** True when the payload would show nothing beyond the section order. */
function isEmptyPayload(payload: Record<string, unknown>) {
  return Object.keys(payload).every((key) => key === 'sectionOrder')
}

/**
 * The public CV as it would look if the draft were saved now, rendered with the same components as the public page.
 * Beside the form from `xl` up; a full-height sheet over the editor on narrower screens. Expand shows it at full page
 * width over the editor, which is the closest a draft can get to its real page: a separate route or tab could only show
 * what is already saved.
 */
export function PublicPreviewPanel(props: { payload: Record<string, unknown>; locale: string; onClose: () => void }) {
  const { payload, locale, onClose } = props
  const { t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const publicCv = useMemo(() => toPublicLandingCv(normalizeCvDataFromPublicPayload(payload)), [payload])
  const empty = isEmptyPayload(payload)
  const showPhoto = Boolean(publicCv.basics.photoAlt?.trim() || publicCv.basics.photoUrl?.trim())

  // Whenever the panel covers the editor (expanded, or a sheet on narrow screens), Escape backs out of it.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (expanded) setExpanded(false)
      else if (!window.matchMedia('(min-width: 1280px)').matches) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [expanded, onClose])

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-ink/30 ${expanded ? '' : 'xl:hidden'}`}
        aria-hidden="true"
        onClick={expanded ? () => setExpanded(false) : onClose}
      />
      <aside
        aria-label={t('adminPublicPreview')}
        className={
          expanded
            ? 'fixed inset-x-0 inset-y-4 z-50 mx-auto flex w-[calc(100%-2rem)] max-w-5xl flex-col rounded-card border border-line bg-canvas shadow-raised'
            : 'fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-line bg-canvas shadow-raised xl:sticky xl:top-20 xl:z-auto xl:max-h-[calc(100vh-6rem)] xl:w-[28rem] xl:max-w-none xl:shrink-0 xl:rounded-card xl:border xl:shadow-none 2xl:w-[34rem]'
        }
      >
        <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-3 xl:rounded-t-card">
          <Eye className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-ink">
              {t('adminPublicPreview')} <span className="font-normal text-ink-subtle">· {locale.toUpperCase()}</span>
            </div>
            <div className="text-[11px] text-ink-muted">{t('adminPublicPreviewHint')}</div>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((cur) => !cur)}
            aria-label={expanded ? t('adminCollapsePreview') : t('adminExpandPreview')}
            title={expanded ? t('adminCollapsePreview') : t('adminExpandPreview')}
            className="vc-focusable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-field text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('adminClosePreview')}
            className="vc-focusable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-field text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto ${expanded ? 'p-6' : 'p-4'}`}>
          {empty ? (
            <p className="rounded-field border border-dashed border-line-strong p-4 text-sm text-ink-muted">
              {t('adminPublicPreviewEmpty')}
            </p>
          ) : (
            // `inert` keeps the preview's own links and buttons out of the tab order: it is a picture, not a page.
            // In the side panel the CV is drawn smaller rather than squeezed: its layout follows the window width, so
            // at full size the panel's narrow column would wrap it into a shape the real page never has.
            <div className="pointer-events-none space-y-5" style={expanded ? undefined : { zoom: 0.62 }} inert>
              <BasicsCard basics={publicCv.basics} links={publicCv.links} showPhoto={showPhoto} />
              <PublicCvSections publicCv={publicCv} />
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
