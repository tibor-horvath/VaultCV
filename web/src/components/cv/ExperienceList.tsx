import type { CvExperience, CvLink, CvRole } from '../../types/cv'
import { highlightChildKey, stableExperienceKey, stableRoleKey } from '../../lib/cvKeys'
import { companySpan } from '../../lib/experience'
import { Calendar, ExternalLink, Globe, MapPin } from 'lucide-react'
import { SiLinkedinIcon } from '../icons/SimpleBrandIcons'
import { LinkPill } from './LinkPill'
import { SkillsChips } from './SkillsChips'
import { useI18n } from '../../lib/i18n'
import { inferLinkKind } from '../../lib/cvPresentation'

function usableLinks(links: CvLink[] | undefined): CvLink[] {
  return (links ?? []).filter((link) => (link.label ?? '').trim() && (link.url ?? '').trim())
}

function CompanyLinkPills({ company, links }: { company: string; links: CvLink[] }) {
  return (
    <>
      {links.map((link) => {
        const kind = inferLinkKind(link)
        const Icon = kind === 'linkedin' ? SiLinkedinIcon : kind === 'web' ? Globe : ExternalLink
        return (
          <LinkPill
            key={`${company}:${link.label}:${link.url}`}
            href={link.url}
            icon={Icon}
            label={link.label}
            ariaLabel={`${company} ${link.label}`}
          />
        )
      })}
    </>
  )
}

function DateRange({ start, end }: { start: string; end?: string }) {
  const { t } = useI18n()
  return (
    <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-ink-subtle">
      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {start} – {end ?? t('present')}
    </span>
  )
}

function Location({ value }: { value?: string }) {
  if (!value) return null
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {value}
    </span>
  )
}

/** Highlights, then the role's skills: the body every role has, grouped or not. */
function RoleBody({ x, rowKey }: { x: CvRole; rowKey: string }) {
  const { t } = useI18n()
  return (
    <>
      {x.highlights?.length ? (
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-ink-muted">
          {x.highlights.map((h, i) => (
            <li key={highlightChildKey(rowKey, i)} className="relative pl-4">
              {/* A small dot rather than a list marker: it aligns with the text baseline and
                  survives the wrap of a long highlight. */}
              <span className="absolute left-0 top-[0.5625rem] h-1 w-1 rounded-full bg-line-strong" aria-hidden="true" />
              {h}
            </li>
          ))}
        </ul>
      ) : null}

      {x.skills?.length ? (
        <div className="mt-3">
          <p className="vc-eyebrow mb-2">{t('skills')}</p>
          <SkillsChips items={x.skills} />
        </div>
      ) : null}
    </>
  )
}

/**
 * One role at a company of its own: title line, then a metadata row of dates, location and company
 * links, then the highlights.
 */
function ExperienceItem({ x }: { x: CvExperience }) {
  const links = usableLinks(x.links)
  const role = x.roles[0]!
  const rowKey = stableRoleKey(stableExperienceKey(x), role)
  return (
    <article className="py-4 first:pt-0 last:pb-0">
      <h3 className="text-sm font-semibold text-ink">
        {role.role}
        <span className="text-ink-subtle"> · </span>
        <span className="font-medium text-ink-muted">{x.company}</span>
      </h3>

      {/*
        Dates sit with the other metadata rather than floated to the opposite edge: on a wide
        column a right-aligned date ends up a long way from the role it belongs to.
      */}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <DateRange start={role.start} end={role.end} />
        <Location value={x.location} />
        {links.length ? <CompanyLinkPills company={x.company} links={links} /> : null}
      </div>

      <RoleBody x={role} rowKey={rowKey} />
    </article>
  )
}

/**
 * Several roles at one company: the company once, with the span of all its roles, then each role
 * on a short rail, newest first. Each role keeps its own title and dates as text, so a parser
 * still reads every role.
 */
function CompanyGroup({ x }: { x: CvExperience }) {
  const span = companySpan(x.roles)
  const links = usableLinks(x.links)
  const companyKey = stableExperienceKey(x)
  return (
    <article className="py-4 first:pt-0 last:pb-0">
      <h3 className="text-sm font-semibold text-ink">{x.company}</h3>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <DateRange start={span.start} end={span.end} />
        <Location value={x.location} />
        {links.length ? <CompanyLinkPills company={x.company} links={links} /> : null}
      </div>

      <ol className="ml-1 mt-4 space-y-5 pl-5">
        {x.roles.map((role, i) => {
          const rowKey = stableRoleKey(companyKey, role)
          return (
            <li key={rowKey} className="relative">
              {/* The rail joins one ring to the next: from this ring's centre to the next one's (the
                  list gap is space-y-5), so it neither starts above the first role nor trails past
                  the last. Drawn before the ring, whose surface-coloured halo sits on top of it. */}
              {i < x.roles.length - 1 ? (
                <span className="absolute -bottom-[1.875rem] -left-[1.3125rem] top-2.5 w-px -translate-x-1/2 bg-line" aria-hidden="true" />
              ) : null}
              {/* Every role gets the same ring: a filled dot would read as "current job" even for a past one. */}
              <span
                className="absolute -left-[1.5625rem] top-1.5 h-2 w-2 rounded-full border-2 border-accent bg-surface ring-4 ring-surface"
                aria-hidden="true"
              />
              <h4 className="text-sm font-semibold text-ink">{role.role}</h4>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
                <DateRange start={role.start} end={role.end} />
              </div>
              <RoleBody x={role} rowKey={rowKey} />
            </li>
          )
        })}
      </ol>
    </article>
  )
}

export function ExperienceList({ items }: { items: CvExperience[] }) {
  return (
    <div className="divide-y divide-line">
      {items
        .filter((x) => x.roles.length)
        .map((x) =>
          x.roles.length > 1 ? (
            <CompanyGroup key={stableExperienceKey(x)} x={x} />
          ) : (
            <ExperienceItem key={stableExperienceKey(x)} x={x} />
          ),
        )}
    </div>
  )
}
