import { CalendarDays, Package, Scale } from 'lucide-react'
import type { CvOpenSourceRepo } from '../../types/cv'
import { formatPercent, formatRepoSince, languageColor, safeRepoHref } from '../../lib/openSource'
import { useI18n } from '../../lib/i18n'
import { SiGithubIcon } from '../icons/SimpleBrandIcons'
import { LinkPill } from './LinkPill'
import { SkillsChips } from './SkillsChips'

/** Neutral slice for languages without a known colour and for "Other". */
const FALLBACK_LANGUAGE_COLOR = 'rgb(var(--vc-line-strong))'

function LanguageBar({ repo }: { repo: CvOpenSourceRepo }) {
  const { t } = useI18n()
  const languages = repo.languages ?? []
  if (!languages.length) return null
  const label = (name: string) => (name === 'Other' ? t('other') : name)
  const summary = languages.map((l) => `${label(l.name)} ${formatPercent(l.percent)}`).join(', ')
  return (
    <div className="space-y-2">
      <div role="img" aria-label={`${t('languages')}: ${summary}`} className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-surface-muted">
        {languages.map((l) => (
          <span
            key={l.name}
            className="block h-full"
            style={{ width: `${l.percent}%`, backgroundColor: languageColor(l.name) ?? FALLBACK_LANGUAGE_COLOR }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted" aria-hidden="true">
        {languages.map((l) => (
          <li key={l.name} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: languageColor(l.name) ?? FALLBACK_LANGUAGE_COLOR }} />
            <span className="font-medium text-ink">{label(l.name)}</span>
            {formatPercent(l.percent)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Projects › Open source: one row per picked GitHub repository. Everything here is GitHub's own
 * data, refreshed on the server; only the description may be the owner's translation.
 */
export function OpenSourceRepos({ repos }: { repos: CvOpenSourceRepo[] }) {
  const { t, locale } = useI18n()
  return (
    <div className="divide-y divide-line">
      {repos.map((repo) => {
        const github = safeRepoHref(repo.url, 'github')
        const nuget = safeRepoHref(repo.nugetUrl, 'nuget')
        const since = formatRepoSince(repo.createdAt, locale)
        return (
          <article
            key={`${repo.owner}/${repo.name}`}
            className="grid gap-x-8 gap-y-3.5 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_15rem]"
          >
            <div className="min-w-0 space-y-2.5">
              <h4 className="text-base font-medium text-ink-subtle">
                {repo.owner}/<span className="font-bold text-ink">{repo.name}</span>
              </h4>
              {repo.description ? <p className="text-sm leading-relaxed text-ink-muted">{repo.description}</p> : null}
              {repo.topics?.length ? <SkillsChips items={repo.topics} /> : null}
            </div>
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap gap-2">
                {github ? (
                  <LinkPill href={github} icon={SiGithubIcon} label="GitHub" ariaLabel={`${repo.name}: GitHub (${t('opensInNewTab')})`} />
                ) : null}
                {nuget ? (
                  <LinkPill href={nuget} icon={Package} label="NuGet" ariaLabel={`${repo.name}: NuGet (${t('opensInNewTab')})`} />
                ) : null}
              </div>
              <LanguageBar repo={repo} />
              {repo.license || since ? (
                <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-ink-muted">
                  {repo.license ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {repo.license}
                    </span>
                  ) : null}
                  {since ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t('repoSince').replace('{date}', since)}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </article>
        )
      })}
    </div>
  )
}
