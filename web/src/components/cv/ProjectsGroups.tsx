import type { ReactNode } from 'react'
import type { CvOpenSourceRepo, CvProject } from '../../types/cv'
import { useI18n } from '../../lib/i18n'
import { OpenSourceRepos } from './OpenSourceRepos'
import { ProjectsGrid } from './ProjectsGrid'

function GroupHeading({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <h3 className="whitespace-nowrap text-[13px] font-semibold text-ink">{children}</h3>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  )
}

/**
 * The Projects section body. With both groups present it shows "Open source" then "Other
 * projects", each under its own subheading; with one, just that list, as before.
 */
export function ProjectsGroups({ projects, repos }: { projects: CvProject[]; repos: CvOpenSourceRepo[] }) {
  const { t } = useI18n()
  if (!repos.length) return <ProjectsGrid items={projects} />
  if (!projects.length) return <OpenSourceRepos repos={repos} />
  return (
    <div className="space-y-6">
      <div>
        <GroupHeading>{t('openSource')}</GroupHeading>
        <OpenSourceRepos repos={repos} />
      </div>
      <div>
        <GroupHeading>{t('otherProjects')}</GroupHeading>
        <ProjectsGrid items={projects} />
      </div>
    </div>
  )
}
