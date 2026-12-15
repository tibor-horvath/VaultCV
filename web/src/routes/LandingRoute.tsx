import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BasicsCard } from '../components/cv/BasicsCard'
import { PublicCvSections } from '../components/cv/PublicCvSections'
import { fetchPublicCvProfile } from '../lib/publicProfile'
import { useDocumentFavicon } from '../lib/favicon'
import { useAppView } from '../lib/appView'
import { useI18n } from '../lib/i18n'
import { LanguageSelector } from '../components/LanguageSelector'
import { CvLoadingScreen } from '../components/CvLoadingScreen'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { useLoadingIndicator } from '../lib/loadingIndicator'
import { ThemeToggle } from '../components/ThemeToggle'
import { AccessCard } from '../components/AccessCard'
import { setStoredAccessCode } from '../lib/accessSession'
import { fetchCv } from '../lib/api'
import { fetchProfileScopedLocales } from '../lib/profileLocaleAvailability'
import type { CvData } from '../types/cv'
import { toPublicLandingCv } from '../lib/publicLandingCv'

const EMPTY_LOCALES: readonly string[] = []

function getPublicText(value: string | undefined, fallback: string) {
  const normalized = value?.trim()
  return normalized ? normalized : fallback
}

export function LandingRoute() {
  const { locale, t } = useI18n()
  const { openCv, lockReason } = useAppView()
  const [params, setSearchParams] = useSearchParams()
  const urlShare = params.get('s') ?? ''
  // Back from the CV view with a reason means the URL's share id was already tried. Its removal
  // from the URL may still be pending (the demo refuses a code instantly), and reading it again
  // would bounce between the two views until the browser throttles navigation.
  const initialUrlAccess = lockReason ? '' : urlShare.trim()
  const [shareLinkAccessLoading, setShareLinkAccessLoading] = useState(() => Boolean(initialUrlAccess))
  const urlTokenValidating = shareLinkAccessLoading
  const setUrlTokenValidating = setShareLinkAccessLoading
  const [sessionProbePending, setSessionProbePending] = useState(() => !initialUrlAccess)
  const [availablePublicLocales, setAvailablePublicLocales] = useState<string[] | null>(null)
  const [publicCv, setPublicCv] = useState<Partial<CvData>>(() => ({
    basics: { name: '', headline: '' },
  }))
  const [publicLoading, setPublicLoading] = useState(true)
  useEffect(() => {
    let cancelled = false

    async function loadPublicData() {
      const payload = await fetchPublicCvProfile(locale)
      if (cancelled) return
      setPublicCv(payload)

      if (!cancelled) setPublicLoading(false)
    }

    loadPublicData()
    return () => {
      cancelled = true
    }
  }, [locale])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const locales = await fetchProfileScopedLocales('public')
      if (cancelled) return
      setAvailablePublicLocales(locales)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const publicName = getPublicText(import.meta.env.VITE_PUBLIC_NAME as string | undefined, publicCv.basics?.name ?? 'CV')

  useEffect(() => {
    document.title = publicName
  }, [publicName])

  useDocumentFavicon(publicName)

  useEffect(() => {
    const trimmed = initialUrlAccess
    queueMicrotask(() => {
      if (trimmed) {
        setUrlTokenValidating(true)
        setSessionProbePending(false)
      } else {
        setUrlTokenValidating(false)
      }
    })
  }, [initialUrlAccess])

  useEffect(() => {
    const trimmed = initialUrlAccess
    if (!trimmed) return

    // IMPORTANT: do not "pre-validate" by calling `/api/auth` here.
    // `CvRoute` exchanges the token; doing it here too doubles share-link view counts.
    setStoredAccessCode(trimmed)
    // Remove the share ID from the URL so it cannot be accidentally reshared.
    setSearchParams({}, { replace: true })
    openCv()
  }, [initialUrlAccess, openCv, setSearchParams])

  useEffect(() => {
    if (initialUrlAccess) return
    let cancelled = false
    queueMicrotask(() => {
      setSessionProbePending(true)
    })
    async function checkExistingSession() {
      const cvRes = await fetchCv(locale)
      if (cancelled) return
      if (cvRes.ok) {
        openCv()
        return
      }
      setSessionProbePending(false)
    }
    checkExistingSession()
    return () => {
      cancelled = true
    }
  }, [initialUrlAccess, locale, openCv])

  // A warm session resolves in a few ms; without this the probe would flash a loader every visit.
  const showAccessLoader = useLoadingIndicator(urlTokenValidating || sessionProbePending)

  if (urlTokenValidating || sessionProbePending) {
    // Render nothing until the loader is due. Gating this branch on `showAccessLoader` instead
    // would fall through and flash the whole landing page for the length of the delay.
    if (!showAccessLoader) return null

    // A share link is about to open the full CV, so preview its shape. The session probe is a
    // short check that would only flash a skeleton, so it keeps the bare spinner.
    return urlTokenValidating ? (
      <CvLoadingScreen label={t('loadingCv')} />
    ) : (
      <LoadingSpinner label={t('checkingAccess')} />
    )
  }

  const landingCv = toPublicLandingCv(publicCv)
  const { basics, links } = landingCv
  const showPublicPhoto = Boolean(basics.photoAlt?.trim() || basics.photoUrl?.trim())

  return (
    <div className="mx-auto w-full space-y-5">
      {/* Page chrome: who this belongs to on the left, the two global controls on the right. */}
      <div className="flex items-center justify-between gap-3">
        <p className="vc-eyebrow truncate">{publicName}</p>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSelector allowedLocales={availablePublicLocales ?? EMPTY_LOCALES} />
          <ThemeToggle />
        </div>
      </div>

      {/*
        The public profile is always on screen; the access card sits beside it from `lg` up and
        under the profile header on narrower screens, so a visitor sees whose CV it is before the
        form. The card itself says why the full CV is closed (first visit, expired, refused code).
      */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <AccessCard
          reason={lockReason ?? 'locked'}
          onSubmit={(code) => {
            setStoredAccessCode(code)
            openCv()
          }}
          className="row-start-2 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        />

        {!publicLoading ? (
          <>
            <div className="row-start-1 min-w-0 motion-safe:animate-fade-in lg:col-start-1">
              <BasicsCard basics={basics} links={links} showPhoto={showPublicPhoto} />
            </div>

            <div className="row-start-3 min-w-0 space-y-5 motion-safe:animate-fade-in lg:col-start-1 lg:row-start-2">
              <PublicCvSections publicCv={landingCv} />
            </div>
          </>
        ) : (
          <div className="row-start-1 min-w-0 lg:col-start-1 lg:row-span-2">
            <CvLoadingScreen label={t('loadingPublicPreview')} fullPage={false} />
          </div>
        )}
      </div>
    </div>
  )
}
