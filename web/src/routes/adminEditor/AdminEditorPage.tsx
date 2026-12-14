import { Link } from 'react-router-dom'
import { ExternalLink, KeyRound, LoaderCircle, Save, Shield } from 'lucide-react'
import { useCallback, useState } from 'react'
import { CollapsibleSection } from './CollapsibleSection'
import { PublicPreviewPanel } from './PublicPreviewPanel'
import { LoadingSpinner } from '../../components/LoadingSpinner'
import { useLoadingIndicator } from '../../lib/loadingIndicator'
import { AdminEditorHeader } from './AdminEditorHeader'
import { BasicsSection } from './BasicsSection'
import { CredentialsSection } from './CredentialsSection'
import { EducationSection } from './EducationSection'
import { ExperienceSection } from './ExperienceSection'
import { ProjectsSection } from './ProjectsSection'
import { HobbiesInterestsSection } from './HobbiesInterestsSection'
import { HonorsAwardsSection } from './HonorsAwardsSection'
import { SkillsLanguagesSection } from './SkillsLanguagesSection'
import { SectionOrderSidebar, type SectionStatus } from './SectionOrderSidebar'
import { SectionOrderSheet } from './SectionOrderSheet'
import type { SectionKey } from '../../lib/sectionOrder'
import type {
  AwardRow,
  CredentialRow,
  EducationRow,
  ExperienceRow,
  LinkRow,
  LocaleItem,
  OpenSourceDraft,
  ProjectRow,
  PublicBasicsFlags,
  PublicEducationFlags,
  PublicExperienceFlags,
  PublicProjectFlags,
  PublicSectionsFlags,
} from './types'

const COLLAPSED_SECTIONS_STORAGE_KEY = 'vaultcv.adminEditor.collapsedSections'
/** First visit: everything but Basics starts collapsed, so the page opens as a short overview. */
const DEFAULT_COLLAPSED_SECTIONS = ['credentials', 'skillsLanguages', 'experience', 'projects', 'education', 'hobbiesInterests', 'honorsAwards']

function readCollapsedSections(): Set<string> {
  try {
    const raw = window.localStorage.getItem(COLLAPSED_SECTIONS_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed)) return new Set(parsed.filter((x): x is string => typeof x === 'string'))
  } catch {
    // Storage can be unavailable (private mode) or hold junk; fall back to the default.
  }
  return new Set(DEFAULT_COLLAPSED_SECTIONS)
}

function writeCollapsedSections(keys: Set<string>) {
  try {
    window.localStorage.setItem(COLLAPSED_SECTIONS_STORAGE_KEY, JSON.stringify([...keys]))
  } catch {
    // Not remembering the layout is harmless.
  }
}

const PREVIEW_OPEN_STORAGE_KEY = 'vaultcv.adminEditor.previewOpen'

/** The preview starts open where there is room for it beside the form, and closed where it would cover the form. */
function readPreviewOpen(): boolean {
  try {
    const stored = window.localStorage.getItem(PREVIEW_OPEN_STORAGE_KEY)
    if (stored === '1' || stored === '0') return stored === '1'
  } catch {
    // Fall through to the screen-size default.
  }
  return typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 1280px)').matches
}

function writePreviewOpen(open: boolean) {
  try {
    window.localStorage.setItem(PREVIEW_OPEN_STORAGE_KEY, open ? '1' : '0')
  } catch {
    // Not remembering the choice is harmless.
  }
}

export type ClientPrincipal = {
  userDetails?: string
  userRoles?: string[]
}

export function AdminEditorPage(props: {
  t: (key: Parameters<ReturnType<typeof import('../../lib/i18n').useI18n>['t']>[0]) => string
  meLoading: boolean
  me: ClientPrincipal | null
  isAdmin: boolean

  locale: string
  locales: LocaleItem[]
  addableLocales: LocaleItem[]
  onLocaleChange: (nextLocale: string) => void
  onAddLocale: (nextLocale: string) => void
  isLocaleEnabled: boolean
  onToggleLocaleEnabled: (enabled: boolean) => void
  disabledLocales?: string[]

  hasUnsavedChanges: boolean
  loading: boolean
  saving: boolean
  hasLoadedOnce: boolean
  errorBannerRef: React.RefObject<HTMLDivElement | null>
  error: string | null
  status: string | null

  basicsName: string
  setBasicsName: (v: string) => void
  basicsHeadline: string
  setBasicsHeadline: (v: string) => void
  basicsEmail: string
  setBasicsEmail: (v: string) => void
  basicsMobile: string
  setBasicsMobile: (v: string) => void
  basicsLocation: string
  setBasicsLocation: (v: string) => void
  basicsSummary: string
  setBasicsSummary: (v: string) => void
  basicsPhotoAlt: string
  setBasicsPhotoAlt: (v: string) => void
  hasProfileImage: boolean
  setHasProfileImage: (v: boolean) => void
  publicBasics: PublicBasicsFlags
  setPublicBasics: React.Dispatch<React.SetStateAction<PublicBasicsFlags>>
  publicBasicsErrors: Partial<Record<keyof PublicBasicsFlags, string>>

  skills: string[]
  setSkills: (v: string[]) => void
  languages: string[]
  setLanguages: (v: string[]) => void
  sectionOrder: SectionKey[]
  setSectionOrder: (order: SectionKey[]) => void
  publicSections: PublicSectionsFlags
  setPublicSections: React.Dispatch<React.SetStateAction<PublicSectionsFlags>>
  sectionErrors: Partial<Record<keyof PublicSectionsFlags, string>>

  links: LinkRow[]
  setLinks: (updater: (cur: LinkRow[]) => LinkRow[]) => void
  linkRowErrors?: string[]

  credentials: CredentialRow[]
  setCredentials: (updater: (cur: CredentialRow[]) => CredentialRow[]) => void
  credentialRowErrors?: string[]

  experience: ExperienceRow[]
  setExperience: (updater: (cur: ExperienceRow[]) => ExperienceRow[]) => void
  publicExperience: PublicExperienceFlags[]
  setPublicExperience: (updater: (cur: PublicExperienceFlags[]) => PublicExperienceFlags[]) => void
  experienceRowErrors?: string[]

  education: EducationRow[]
  setEducation: (updater: (cur: EducationRow[]) => EducationRow[]) => void
  publicEducation: PublicEducationFlags[]
  setPublicEducation: (updater: (cur: PublicEducationFlags[]) => PublicEducationFlags[]) => void
  educationRowErrors?: string[]

  projects: ProjectRow[]
  setProjects: (updater: (cur: ProjectRow[]) => ProjectRow[]) => void
  publicProjects: PublicProjectFlags[]
  setPublicProjects: (updater: (cur: PublicProjectFlags[]) => PublicProjectFlags[]) => void
  projectRowErrors?: string[]
  openSource: OpenSourceDraft
  setOpenSource: (updater: (cur: OpenSourceDraft) => OpenSourceDraft) => void

  hobbiesInterests: string[]
  setHobbiesInterests: (v: string[]) => void
  awards: AwardRow[]
  setAwards: (updater: (cur: AwardRow[]) => AwardRow[]) => void
  awardRowErrors?: string[]

  isMobile: boolean
  onSave: () => void
  onDiscard?: () => void
  publicPreviewPayload?: Record<string, unknown>
}) {
  const [isReorderSheetOpen, setIsReorderSheetOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(readPreviewOpen)
  const setPreviewOpen = useCallback((open: boolean) => {
    setIsPreviewOpen(open)
    writePreviewOpen(open)
  }, [])
  const closePreview = useCallback(() => setPreviewOpen(false), [setPreviewOpen])
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(readCollapsedSections)
  const setSectionCollapsed = useCallback((key: string, collapsed: boolean) => {
    setCollapsedSections((cur) => {
      if (cur.has(key) === collapsed) return cur
      const next = new Set(cur)
      if (collapsed) next.add(key)
      else next.delete(key)
      writeCollapsedSections(next)
      return next
    })
  }, [])
  const collapseProps = (key: string) => ({
    sectionKey: key,
    // A section with something to fix never stays collapsed, so the error is always in view.
    collapsed: collapsedSections.has(key) && !sectionStatus[key as keyof typeof sectionStatus]?.errors,
    onToggle: () => setSectionCollapsed(key, !collapsedSections.has(key)),
    onExpand: () => setSectionCollapsed(key, false),
  })

  const {
    t,
    meLoading,
    me,
    isAdmin,
    locale,
    locales,
    addableLocales,
    onLocaleChange,
    onAddLocale,
    isLocaleEnabled,
    onToggleLocaleEnabled,
    disabledLocales,
    hasUnsavedChanges,
    loading,
    saving,
    hasLoadedOnce,
    errorBannerRef,
    error,
    status,
    basicsName,
    setBasicsName,
    basicsHeadline,
    setBasicsHeadline,
    basicsEmail,
    setBasicsEmail,
    basicsMobile,
    setBasicsMobile,
    basicsLocation,
    setBasicsLocation,
    basicsSummary,
    setBasicsSummary,
    basicsPhotoAlt,
    setBasicsPhotoAlt,
    hasProfileImage,
    setHasProfileImage,
    publicBasics,
    setPublicBasics,
    publicBasicsErrors,
    skills,
    setSkills,
    languages,
    setLanguages,
    sectionOrder,
    setSectionOrder,
    publicSections,
    setPublicSections,
    sectionErrors,
    links,
    setLinks,
    linkRowErrors,
    credentials,
    setCredentials,
    credentialRowErrors,
    experience,
    setExperience,
    publicExperience,
    setPublicExperience,
    experienceRowErrors,
    education,
    setEducation,
    publicEducation,
    setPublicEducation,
    educationRowErrors,
    projects,
    setProjects,
    publicProjects,
    setPublicProjects,
    projectRowErrors,
    openSource,
    setOpenSource,
    hobbiesInterests,
    setHobbiesInterests,
    awards,
    setAwards,
    awardRowErrors,
    isMobile,
    onSave,
    onDiscard,
    publicPreviewPayload,
  } = props

  function renderOrderedSection(key: SectionKey) {
    switch (key) {
      case 'skillsLanguages':
        return (
          <CollapsibleSection key="skillsLanguages" {...collapseProps('skillsLanguages')}>
            <SkillsLanguagesSection
              skills={skills}
              setSkills={setSkills}
              languages={languages}
              setLanguages={setLanguages}
              publicSections={publicSections}
              setPublicSections={setPublicSections}
              sectionErrors={sectionErrors}
            />
          </CollapsibleSection>
        )
      case 'credentials':
        return (
          <CollapsibleSection key="credentials" {...collapseProps('credentials')}>
            <CredentialsSection
              credentials={credentials}
              setCredentials={setCredentials}
              isMobile={isMobile}
              rowErrors={credentialRowErrors}
            />
          </CollapsibleSection>
        )
      case 'experience':
        return (
          <CollapsibleSection key="experience" {...collapseProps('experience')}>
            <ExperienceSection
              experience={experience}
              setExperience={setExperience}
              publicExperience={publicExperience}
              setPublicExperience={setPublicExperience}
              isMobile={isMobile}
              rowErrors={experienceRowErrors}
            />
          </CollapsibleSection>
        )
      case 'education':
        return (
          <CollapsibleSection key="education" {...collapseProps('education')}>
            <EducationSection
              education={education}
              setEducation={setEducation}
              publicEducation={publicEducation}
              setPublicEducation={setPublicEducation}
              isMobile={isMobile}
              rowErrors={educationRowErrors}
            />
          </CollapsibleSection>
        )
      case 'projects':
        return (
          <CollapsibleSection key="projects" {...collapseProps('projects')}>
            <ProjectsSection
              projects={projects}
              setProjects={setProjects}
              publicProjects={publicProjects}
              setPublicProjects={setPublicProjects}
              isMobile={isMobile}
              rowErrors={projectRowErrors}
              openSource={openSource}
              setOpenSource={setOpenSource}
            />
          </CollapsibleSection>
        )
      case 'hobbiesInterests':
        return (
          <CollapsibleSection key="hobbiesInterests" {...collapseProps('hobbiesInterests')}>
            <HobbiesInterestsSection
              hobbiesInterests={hobbiesInterests}
              setHobbiesInterests={setHobbiesInterests}
              publicSections={publicSections}
              setPublicSections={setPublicSections}
              sectionErrors={sectionErrors}
            />
          </CollapsibleSection>
        )
      case 'honorsAwards':
        return (
          <CollapsibleSection key="honorsAwards" {...collapseProps('honorsAwards')}>
            <HonorsAwardsSection
              awards={awards}
              setAwards={setAwards}
              publicSections={publicSections}
              setPublicSections={setPublicSections}
              isMobile={isMobile}
              rowErrors={awardRowErrors}
              sectionErrors={sectionErrors}
            />
          </CollapsibleSection>
        )
      default:
        return null
    }
  }

  const countErrors = (errors?: string[]) => (errors ?? []).filter(Boolean).length
  const sectionStatus: Record<SectionKey | 'basics', SectionStatus> = {
    basics: { errors: Object.keys(publicBasicsErrors).length + countErrors(linkRowErrors) },
    credentials: { count: credentials.length, errors: countErrors(credentialRowErrors) },
    skillsLanguages: {
      count: skills.length + languages.length,
      errors: (sectionErrors.skills ? 1 : 0) + (sectionErrors.languages ? 1 : 0),
      hidden: !publicSections.skills && !publicSections.languages,
    },
    experience: { count: experience.length, errors: countErrors(experienceRowErrors) },
    projects: { count: projects.length, errors: countErrors(projectRowErrors) },
    education: { count: education.length, errors: countErrors(educationRowErrors) },
    hobbiesInterests: {
      count: hobbiesInterests.length,
      errors: sectionErrors.hobbiesInterests ? 1 : 0,
      hidden: !publicSections.hobbiesInterests,
    },
    honorsAwards: {
      count: awards.length,
      errors: countErrors(awardRowErrors) + (sectionErrors.honorsAwards ? 1 : 0),
      hidden: !publicSections.honorsAwards,
    },
  }

  const showSessionLoader = useLoadingIndicator(meLoading)

  if (meLoading) {
    // Render nothing until the loader is due, so a warm session never flashes a spinner. Falling
    // through here would flash the signed-out page instead.
    return showSessionLoader ? <LoadingSpinner label={t('adminSessionChecking')} className="py-10" /> : null
  }

  if (!me) {
    return (
      <div className="w-full space-y-6 py-10">
        <div className="rounded-card border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center gap-2 text-ink">
            <Shield className="h-5 w-5" />
            <div className="text-lg font-semibold">{t('adminEditor')}</div>
          </div>
          <div className="mt-2 text-sm text-ink-muted">{t('adminEditorSignInHint')}</div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <a
              className="vc-focusable inline-flex h-11 items-center justify-center gap-2 rounded-field bg-accent px-5 text-sm font-semibold text-accent-ink shadow-card hover:bg-accent-hover active:translate-y-px"
              href="/.auth/login/aad"
            >
              <KeyRound className="h-4 w-4" /> {t('adminSignIn')} <ExternalLink className="h-4 w-4 opacity-80" />
            </a>
            <Link className="text-xs font-medium text-ink-muted underline underline-offset-4" to="/">
              {t('adminBackToSite')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="w-full space-y-6 py-10">
        <div className="rounded-card border border-line bg-surface p-6 shadow-card">
          <div className="flex items-center gap-2 text-ink">
            <Shield className="h-5 w-5" />
            <div className="text-lg font-semibold">{t('adminEditor')}</div>
          </div>
          <div className="mt-2 text-sm text-ink-muted">
            {t('adminNoRole').replace('{email}', me.userDetails ?? t('adminUnknownUser'))}
          </div>
          <div className="vc-card-muted mt-4 p-4 text-xs text-ink-muted">
            {t('adminRoleAssignmentHint')}
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <a
              className="vc-focusable inline-flex h-11 items-center justify-center gap-2 rounded-field bg-accent px-5 text-sm font-semibold text-accent-ink shadow-card hover:bg-accent-hover active:translate-y-px"
              href="/.auth/me"
              target="_blank"
              rel="noreferrer"
            >
              {t('adminOpenAuthMe')} <ExternalLink className="h-4 w-4 opacity-80" />
            </a>
            <button
              type="button"
              onClick={() => {
                window.location.href = '/.auth/logout'
              }}
              className="text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              {t('adminSignOut')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 pb-28 md:pb-10">
      <AdminEditorHeader
        locale={locale}
        locales={locales}
        addableLocales={addableLocales}
        setLocale={onLocaleChange}
        onAddLocale={onAddLocale}
        isLocaleEnabled={isLocaleEnabled}
        onToggleLocaleEnabled={onToggleLocaleEnabled}
        disabledLocales={disabledLocales}
        hasUnsavedChanges={hasUnsavedChanges}
        loading={loading}
        saving={saving}
        signedInEmail={me.userDetails}
        onSave={onSave}
        onDiscard={onDiscard}
        previewOpen={Boolean(publicPreviewPayload) && isPreviewOpen}
        onTogglePreview={publicPreviewPayload ? () => setPreviewOpen(!isPreviewOpen) : undefined}
        onOpenReorderSheet={() => setIsReorderSheetOpen(true)}
      />

      <div className="lg:flex lg:items-start lg:gap-6">
        <SectionOrderSidebar
          sectionOrder={sectionOrder}
          setSectionOrder={setSectionOrder}
          status={sectionStatus}
          onSelect={(key) => setSectionCollapsed(key, false)}
        />
        <div className="min-w-0 flex-1 space-y-6">
          {error ? (
            <div
              ref={errorBannerRef}
              tabIndex={-1}
              role="alert"
              aria-live="assertive"
              className="rounded-field border border-critical/25 bg-critical-soft px-4 py-3 text-sm text-critical-soft-ink outline-none"
            >
              {error}
            </div>
          ) : null}
          {status ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-field border border-positive/25 bg-positive-soft px-4 py-3 text-sm text-positive-soft-ink"
            >
              {status}
            </div>
          ) : null}
          {saving ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-field border border-line bg-surface px-4 py-3 text-sm text-ink-muted"
            >
              <span className="inline-flex items-center gap-2">
                <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" /> {t('adminSavingProfile')}
              </span>
            </div>
          ) : null}
          {loading && !hasLoadedOnce ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-field border border-line bg-surface px-4 py-3 text-sm text-ink-muted"
            >
              <span className="inline-flex items-center gap-2">
                <LoaderCircle className="h-4 w-4 motion-safe:animate-spin" /> {t('adminLoadingProfileEditor')}
              </span>
            </div>
          ) : null}

          {!hasLoadedOnce ? null : (
            <div className="space-y-6">
              <CollapsibleSection {...collapseProps('basics')}>
                <BasicsSection
                  basicsName={basicsName}
                  setBasicsName={setBasicsName}
                  basicsHeadline={basicsHeadline}
                  setBasicsHeadline={setBasicsHeadline}
                  basicsEmail={basicsEmail}
                  setBasicsEmail={setBasicsEmail}
                  basicsMobile={basicsMobile}
                  setBasicsMobile={setBasicsMobile}
                  basicsLocation={basicsLocation}
                  setBasicsLocation={setBasicsLocation}
                  basicsSummary={basicsSummary}
                  setBasicsSummary={setBasicsSummary}
                  basicsPhotoAlt={basicsPhotoAlt}
                  setBasicsPhotoAlt={setBasicsPhotoAlt}
                  hasProfileImage={hasProfileImage}
                  onProfileImageChange={setHasProfileImage}
                  publicBasics={publicBasics}
                  setPublicBasics={setPublicBasics}
                  publicBasicsErrors={publicBasicsErrors}
                  links={links}
                  setLinks={setLinks}
                  isMobile={isMobile}
                  linkRowErrors={linkRowErrors}
                />
              </CollapsibleSection>

              {sectionOrder.map((key) => renderOrderedSection(key))}
            </div>
          )}
        </div>
        {publicPreviewPayload && isPreviewOpen && hasLoadedOnce ? (
          <PublicPreviewPanel payload={publicPreviewPayload} locale={locale} onClose={closePreview} />
        ) : null}
      </div>

      {hasLoadedOnce ? (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
            <div className="flex items-center gap-3">
              <span
                role="status"
                className={`min-w-0 flex-1 truncate text-xs font-medium ${hasUnsavedChanges ? 'text-caution-soft-ink' : 'text-positive-soft-ink'}`}
              >
                {hasUnsavedChanges ? t('adminUnsavedChanges') : t('adminAllChangesSaved')}
              </span>
              <button
                type="button"
                disabled={loading || saving}
                onClick={onSave}
                className="vc-focusable inline-flex h-11 items-center justify-center gap-2 rounded-field bg-accent px-6 text-sm font-semibold text-accent-ink shadow-card hover:bg-accent-hover active:translate-y-px disabled:pointer-events-none disabled:opacity-55"
              >
                {saving ? <LoaderCircle className="h-4 w-4 shrink-0 motion-safe:animate-spin" /> : <Save className="h-4 w-4 shrink-0" />}
                {saving ? t('adminSaving') : t('adminSave')}
              </button>
            </div>
          </div>
        </>
      ) : null}

      <SectionOrderSheet
        isOpen={isReorderSheetOpen}
        onClose={() => setIsReorderSheetOpen(false)}
        sectionOrder={sectionOrder}
        setSectionOrder={setSectionOrder}
      />
    </div>
  )
}

