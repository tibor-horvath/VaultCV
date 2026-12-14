import { ToggleButton } from './ToggleButton'
import { IdCard } from 'lucide-react'
import type { LinkRow, PublicBasicsFlags } from './types'
import { ProfileImageUpload } from './ProfileImageUpload'
import { useI18n } from '../../lib/i18n'
import { LinksSection } from './LinksSection'
import { SectionTitle } from './SectionTitle'

export function BasicsSection(props: {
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
  onProfileImageChange: (hasImage: boolean) => void
  publicBasics: PublicBasicsFlags
  setPublicBasics: (updater: (cur: PublicBasicsFlags) => PublicBasicsFlags) => void
  publicBasicsErrors?: Partial<Record<keyof PublicBasicsFlags, string>>
  links: LinkRow[]
  setLinks: (updater: (cur: LinkRow[]) => LinkRow[]) => void
  isMobile: boolean
  linkRowErrors?: string[]
}) {
  const { t } = useI18n()
  const {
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
    onProfileImageChange,
    publicBasics,
    setPublicBasics,
    publicBasicsErrors,
    links,
    setLinks,
    isMobile,
    linkRowErrors,
  } = props

  return (
    <section className="space-y-4 rounded-card border border-line bg-surface p-5">
      <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b border-line bg-surface px-5 py-2 backdrop-blur md:static md:mx-0 md:border-b-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-0">
        <SectionTitle icon={<IdCard className="h-4 w-4 shrink-0" />}>{t('adminBasics')}</SectionTitle>
        <div className="text-[11px] font-semibold text-ink-subtle">{t('adminPerFieldPublicToggle')}</div>
      </div>
      <div className="grid grid-cols-1 gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex min-h-7 items-center justify-between gap-2">
            <label htmlFor="basics-name" className="text-xs font-medium text-ink-muted">
              {t('adminName')}
            </label>
            <ToggleButton pressed={publicBasics.name} onClick={() => setPublicBasics((cur) => ({ ...cur, name: !cur.name }))} />
          </div>
            <input
              id="basics-name"
              value={basicsName}
              onChange={(e) => setBasicsName(e.target.value)}
              aria-invalid={Boolean(publicBasicsErrors?.name)}
              className="w-full vc-field"
            />
            {publicBasicsErrors?.name ? (
              <div className="text-[11px] text-critical-soft-ink">{publicBasicsErrors.name}</div>
            ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex min-h-7 items-center justify-between gap-2">
            <label htmlFor="basics-headline" className="text-xs font-medium text-ink-muted">
              {t('adminHeadline')}
            </label>
            <ToggleButton
              pressed={publicBasics.headline}
              onClick={() => setPublicBasics((cur) => ({ ...cur, headline: !cur.headline }))}
            />
          </div>
            <input
              id="basics-headline"
              value={basicsHeadline}
              onChange={(e) => setBasicsHeadline(e.target.value)}
              aria-invalid={Boolean(publicBasicsErrors?.headline)}
              className="w-full vc-field"
            />
            {publicBasicsErrors?.headline ? (
              <div className="text-[11px] text-critical-soft-ink">{publicBasicsErrors.headline}</div>
            ) : null}
        </div>

        <div className="grid grid-cols-1 items-start gap-2">
          <label className="flex w-full flex-col gap-1 text-xs font-medium text-ink-muted">
            {t('adminEmail')}
            <input
              id="basics-email"
              value={basicsEmail}
              onChange={(e) => setBasicsEmail(e.target.value)}
              className="w-full vc-field"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 items-start gap-2">
          <label className="flex w-full flex-col gap-1 text-xs font-medium text-ink-muted">
            {t('adminMobile')}
            <input
              id="basics-mobile"
              value={basicsMobile}
              onChange={(e) => setBasicsMobile(e.target.value)}
              className="w-full vc-field"
            />
          </label>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex min-h-7 items-center justify-between gap-2">
            <label htmlFor="basics-location" className="text-xs font-medium text-ink-muted">
              {t('location')}
            </label>
            <ToggleButton
              pressed={publicBasics.location}
              onClick={() => setPublicBasics((cur) => ({ ...cur, location: !cur.location }))}
            />
          </div>
            <input
              id="basics-location"
              value={basicsLocation}
              onChange={(e) => setBasicsLocation(e.target.value)}
              aria-invalid={Boolean(publicBasicsErrors?.location)}
              className="w-full vc-field"
            />
            {publicBasicsErrors?.location ? (
              <div className="text-[11px] text-critical-soft-ink">{publicBasicsErrors.location}</div>
            ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex min-h-7 items-center justify-between gap-2">
            <label htmlFor="basics-summary" className="text-xs font-medium text-ink-muted">
              {t('adminSummary')}
            </label>
            <ToggleButton
              pressed={publicBasics.summary}
              onClick={() => setPublicBasics((cur) => ({ ...cur, summary: !cur.summary }))}
            />
          </div>
            <textarea
              id="basics-summary"
              rows={5}
              value={basicsSummary}
              onChange={(e) => setBasicsSummary(e.target.value)}
              aria-invalid={Boolean(publicBasicsErrors?.summary)}
              className="w-full vc-field"
            />
            {publicBasicsErrors?.summary ? (
              <div className="text-[11px] text-critical-soft-ink">{publicBasicsErrors.summary}</div>
            ) : null}
        </div>

        <div className="flex flex-col gap-2 text-xs font-medium text-ink-muted">
          <div className="flex min-h-7 items-center justify-between gap-2">
            {t('adminProfilePhoto')}
            <ToggleButton
              pressed={publicBasics.photo}
              onClick={() => setPublicBasics((cur) => ({ ...cur, photo: !cur.photo }))}
              title={t('adminShowPhotoOnPublicProfile')}
            />
          </div>
          <div className="flex flex-col gap-2">
            <ProfileImageUpload hasProfileImage={hasProfileImage} onChange={onProfileImageChange} />
            <label className="flex flex-col gap-1">
              {t('adminPhotoAltText')}
              <input
                id="basics-photo-alt"
                value={basicsPhotoAlt}
                onChange={(e) => setBasicsPhotoAlt(e.target.value)}
                aria-invalid={Boolean(publicBasicsErrors?.photo)}
                placeholder={t('adminPhotoAltPlaceholder')}
                className="w-full vc-field"
              />
              {publicBasicsErrors?.photo ? (
                <div className="text-[11px] text-critical-soft-ink">{publicBasicsErrors.photo}</div>
              ) : null}
            </label>
          </div>
        </div>

        <div className="pt-2">
          <LinksSection links={links} setLinks={setLinks} isMobile={isMobile} rowErrors={linkRowErrors} embedded />
        </div>
      </div>
    </section>
  )
}

