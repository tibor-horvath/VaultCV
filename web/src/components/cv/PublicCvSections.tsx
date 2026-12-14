import { Award, BriefcaseBusiness, GraduationCap, Languages, LayoutGrid, LibraryBig, ShieldCheck, TentTree } from 'lucide-react'
import { AwardsList } from './AwardsList'
import { EducationList } from './EducationList'
import { ExperienceList } from './ExperienceList'
import { ProjectsGrid } from './ProjectsGrid'
import { SkillsChips } from './SkillsChips'
import { GroupedCredentials } from './GroupedCredentials'
import { Section } from './Section'
import { useI18n } from '../../lib/i18n'
import { normalizeSectionOrder } from '../../lib/sectionOrder'
import type { CvData } from '../../types/cv'

/**
 * The public CV's sections in the owner's order. Pass data already run through `toPublicLandingCv`. Used by the public
 * landing page and by the editor's live preview.
 */
export function PublicCvSections({ publicCv }: { publicCv: Partial<CvData> }) {
  const { t } = useI18n()
  const credentials = publicCv.credentials ?? []
  const education = publicCv.education ?? []
  return (
    <>
      {normalizeSectionOrder(publicCv.sectionOrder).map((key) => {
        if (key === 'credentials' && credentials.length) {
          return (
            <Section key="credentials" title={t('credentials')} icon={<ShieldCheck className="h-4 w-4" />}>
              <GroupedCredentials credentials={credentials} t={t} showDates={false} />
            </Section>
          )
        }
        if (key === 'skillsLanguages') {
          if (!publicCv.skills?.length && !publicCv.languages?.length) return null
          return (
            <div key="skillsLanguages" className="space-y-5">
              {publicCv.skills?.length ? (
                <Section title={t('skills')} icon={<LibraryBig className="h-4 w-4" />}>
                  <SkillsChips items={publicCv.skills} />
                </Section>
              ) : null}
              {publicCv.languages?.length ? (
                <Section title={t('languages')} icon={<Languages className="h-4 w-4" />}>
                  <SkillsChips items={publicCv.languages} />
                </Section>
              ) : null}
            </div>
          )
        }
        if (key === 'experience' && publicCv.experience?.length) {
          return (
            <Section key="experience" title={t('experience')} icon={<BriefcaseBusiness className="h-4 w-4" />}>
              <ExperienceList items={publicCv.experience} />
            </Section>
          )
        }
        if (key === 'projects' && publicCv.projects?.length) {
          return (
            <Section key="projects" title={t('projects')} icon={<LayoutGrid className="h-4 w-4" />}>
              <ProjectsGrid items={publicCv.projects} />
            </Section>
          )
        }
        if (key === 'education' && education.length) {
          return (
            <Section key="education" title={t('education')} icon={<GraduationCap className="h-4 w-4" />}>
              <EducationList items={education} />
            </Section>
          )
        }
        if (key === 'hobbiesInterests' && publicCv.hobbiesInterests?.length) {
          return (
            <Section key="hobbiesInterests" title={t('hobbiesInterests')} icon={<TentTree className="h-4 w-4" />}>
              <SkillsChips items={publicCv.hobbiesInterests} />
            </Section>
          )
        }
        if (key === 'honorsAwards' && publicCv.awards?.length) {
          return (
            <Section key="honorsAwards" title={t('honorsAwards')} icon={<Award className="h-4 w-4" />}>
              <AwardsList items={publicCv.awards} />
            </Section>
          )
        }
        return null
      })}
    </>
  )
}
