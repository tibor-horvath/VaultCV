import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { Download } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { ModernPdfThumb, PrintPdfThumb } from '../components/cv/PdfThumbs'
import { Card } from '../components/ui/Card'
import { cn } from '../components/ui/cn'
import { enMessages, type MessageKey } from '../i18n/messages'
import { getUiDictionary } from '../i18n/localeRegistry'
import { fetchAuthMe, extractEmailFromPrincipal, readJsonOrNull, type ClientPrincipal } from '../lib/adminAuth'
import { isValidCvPayload } from '../lib/apiTypes'
import { withNormalizedExperience } from '../lib/experience'
import { redirectToLogin } from '../lib/authRedirect'
import { downloadCvPdf } from '../lib/downloadCvPdf'
import { useI18n, type Locale } from '../lib/i18n'
import { useLoadingIndicator } from '../lib/loadingIndicator'
import { DEFAULT_PDF_LAYOUT, DEFAULT_PDF_THEME } from '../lib/pdfThemes'
import { PDF_VARIANTS, type PdfVariant } from '../lib/pdfVariant'
import { parseSiteBranding, type SiteBranding } from '../lib/siteBranding'
import { useSiteBranding } from '../lib/siteBrandingContext'
import type { CvData } from '../types/cv'
import { AdminSaveControls, AdminTopBar } from './adminShared/AdminTopBar'
import { PdfStylePicker, type PdfStyle } from './adminPdf/PdfStylePicker'

const RETURN_PATH = '/admin/pdf'

const VARIANT_COPY: Record<PdfVariant, { title: MessageKey; hint: MessageKey; thumb: (style: PdfStyle) => ReactNode }> = {
  modern: { title: 'pdfVariantModern', hint: 'pdfVariantModernHint', thumb: (style) => <ModernPdfThumb theme={style.theme} layout={style.layout} /> },
  print: { title: 'pdfVariantPrint', hint: 'pdfVariantPrintHint', thumb: () => <PrintPdfThumb /> },
}

/** The PDF's labels follow the CV's language, not the admin UI's. */
function translatorFor(locale: Locale) {
  const dictionary = getUiDictionary(locale)
  return (key: MessageKey) => dictionary[key] ?? enMessages[key]
}

function styleOf(branding: SiteBranding | null): PdfStyle {
  return { layout: branding?.pdfLayout ?? DEFAULT_PDF_LAYOUT, theme: branding?.pdfTheme ?? DEFAULT_PDF_THEME }
}

/**
 * Admin › PDF: the Modern PDF's layout and color theme, and downloads of exactly the PDFs a share-link
 * visitor gets. The style is stored with the site branding (`/api/manage/branding`); saving here
 * writes the whole document back, so the favicon and brandmark are kept as they are.
 */
export function AdminPdfRoute() {
  const { t, locale: uiLocale, localeOptions } = useI18n()
  const { setBranding } = useSiteBranding()
  const [me, setMe] = useState<ClientPrincipal | null>(null)
  const [meLoading, setMeLoading] = useState(true)
  const isAdmin = useMemo(() => (me?.userRoles ?? []).includes('admin'), [me])
  const [saved, setSaved] = useState<SiteBranding | null>(null)
  const [style, setStyle] = useState<PdfStyle>(styleOf(null))
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [cvLocale, setCvLocale] = useState<Locale>(uiLocale)
  const [downloading, setDownloading] = useState<PdfVariant | null>(null)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const ids = { theme: useId(), download: useId() }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const principal = await fetchAuthMe()
      if (cancelled) return
      setMe(principal)
      setMeLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/manage/branding', {
          credentials: 'same-origin',
          headers: { accept: 'application/json', 'x-cv-admin': '1' },
        })
        if (res.status === 401) {
          redirectToLogin(RETURN_PATH)
          return
        }
        if (!res.ok) throw new Error()
        const branding = parseSiteBranding(await readJsonOrNull(res))
        if (cancelled) return
        setSaved(branding)
        setStyle(styleOf(branding))
      } catch {
        if (!cancelled) setLoadError(t('adminPdfLoadFailed'))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isAdmin, t])

  useEffect(() => {
    if (!meLoading && !me) redirectToLogin(RETURN_PATH)
  }, [me, meLoading])

  const savedStyle = styleOf(saved)
  const isDirty = saved !== null && (style.layout !== savedStyle.layout || style.theme !== savedStyle.theme)

  function pick(next: PdfStyle) {
    setStyle(next)
    setSaveError(null)
  }

  async function save() {
    if (!saved) return
    setSaving(true)
    setSaveError(null)
    try {
      const body: SiteBranding = { ...saved, pdfTheme: style.theme, pdfLayout: style.layout }
      if (style.theme === DEFAULT_PDF_THEME) delete body.pdfTheme
      if (style.layout === DEFAULT_PDF_LAYOUT) delete body.pdfLayout
      const res = await fetch('/api/manage/branding', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', accept: 'application/json', 'x-cv-admin': '1' },
        body: JSON.stringify(body),
      })
      if (res.status === 401) {
        redirectToLogin(RETURN_PATH)
        return
      }
      const result = await readJsonOrNull<{ error?: string }>(res)
      if (!res.ok) throw new Error(result?.error || t('adminPdfSaveFailed'))
      const next = parseSiteBranding(result)
      setSaved(next)
      setStyle(styleOf(next))
      setBranding(next)
    } catch (e: unknown) {
      setSaveError(e instanceof Error && e.message ? e.message : t('adminPdfSaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function download(variant: PdfVariant) {
    setDownloading(variant)
    setDownloadError(null)
    try {
      const res = await fetch(`/api/manage/cv?locale=${encodeURIComponent(cvLocale)}`, {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      if (res.status === 401) {
        redirectToLogin(RETURN_PATH)
        return
      }
      if (res.status === 404) {
        setDownloadError(t('adminPdfNoCv'))
        return
      }
      const data = res.ok ? await readJsonOrNull<unknown>(res) : null
      if (!isValidCvPayload(data)) throw new Error()
      const cv = withNormalizedExperience(data) as CvData
      const name = cv.basics.name?.trim().replace(/\s+/g, '-') || 'cv'
      await downloadCvPdf({ cv, t: translatorFor(cvLocale), locale: cvLocale, variant, theme: style.theme, layout: style.layout, fileBaseName: name })
    } catch {
      setDownloadError(t('adminPdfDownloadFailed'))
    } finally {
      setDownloading(null)
    }
  }

  const showSessionLoader = useLoadingIndicator(meLoading || (isAdmin && saved === null && !loadError))

  if (meLoading) {
    return showSessionLoader ? <LoadingSpinner label={t('adminSessionChecking')} className="py-10" /> : null
  }
  if (!me) return null
  // The dashboard explains a missing admin role.
  if (!isAdmin) return <Navigate to="/admin" replace />

  return (
    <div className="w-full space-y-6 pb-2">
      <AdminTopBar
        page="pdf"
        signedInEmail={extractEmailFromPrincipal(me)}
        hasUnsavedChanges={isDirty}
        actions={
          saved === null ? null : (
            <AdminSaveControls
              isDirty={isDirty}
              saving={saving}
              saveLabel={t('adminPdfSave')}
              onSave={() => void save()}
              onDiscard={() => pick(savedStyle)}
            />
          )
        }
      />
      <p className="max-w-2xl text-sm text-ink-muted">{t('adminPdfIntro')}</p>

      {saveError ? (
        <p role="alert" className="rounded-field border border-critical/25 bg-critical-soft px-4 py-3 text-sm text-critical-soft-ink">
          {saveError}
        </p>
      ) : null}

      {loadError ? (
        <p role="alert" className="rounded-field border border-critical/25 bg-critical-soft px-4 py-3 text-sm text-critical-soft-ink">
          {loadError}
        </p>
      ) : null}

      {saved === null ? (
        showSessionLoader && !loadError ? <LoadingSpinner label={t('adminWorking')} className="py-10" /> : null
      ) : (
        <div className="flex max-w-4xl flex-col gap-5">
          <Card as="section" aria-labelledby={`${ids.theme}-title`} className="space-y-4">
            <div>
              <h2 id={`${ids.theme}-title`} className="text-base font-semibold text-ink">
                {t('adminPdfThemeTitle')}
              </h2>
              <p className="mt-1 text-sm text-ink-subtle">{t('adminPdfThemeDescription')}</p>
            </div>
            <PdfStylePicker value={style} onChange={pick} name={ids.theme} />
          </Card>

          <Card as="section" aria-labelledby={`${ids.download}-title`} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-xl">
                <h2 id={`${ids.download}-title`} className="text-base font-semibold text-ink">
                  {t('adminPdfDownloadTitle')}
                </h2>
                <p className="mt-1 text-sm text-ink-subtle">{t('adminPdfDownloadDescription')}</p>
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink">
                {t('adminPdfDownloadLanguage')}
                <select className="vc-field h-10 min-w-40" value={cvLocale} onChange={(event) => setCvLocale(event.target.value)}>
                  {localeOptions.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PDF_VARIANTS.map((variant) => {
                const copy = VARIANT_COPY[variant]
                const busy = downloading === variant
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => void download(variant)}
                    disabled={downloading !== null}
                    aria-busy={busy || undefined}
                    className={cn(
                      'vc-focusable group flex items-center gap-3.5 rounded-field border border-line bg-surface p-3 text-left',
                      'hover:border-line-strong hover:bg-surface-muted disabled:cursor-wait disabled:opacity-70',
                    )}
                  >
                    {copy.thumb(style)}
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-[15px] font-semibold text-ink">{t(copy.title)}</span>
                      <span className="text-[13px] leading-snug text-ink-muted">{t(copy.hint)}</span>
                    </span>
                    {busy ? (
                      <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden="true" />
                    ) : (
                      <Download className="h-5 w-5 shrink-0 text-ink-subtle group-hover:text-ink" aria-hidden="true" />
                    )}
                    <span className="sr-only">{busy ? t('generatingPdf') : t('downloadPdf')}</span>
                  </button>
                )
              })}
            </div>
            {downloadError ? (
              <p role="alert" className="text-sm text-critical-soft-ink">
                {downloadError}
              </p>
            ) : null}
          </Card>
        </div>
      )}

    </div>
  )
}
