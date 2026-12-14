import { Text, View } from '@react-pdf/renderer'
import type { CvAward, CvCredential, CvEducation, CvExperience, CvOpenSourceRepo, CvProject, CvRole } from '../../../../types/cv'
import { repoMetaLine } from '../../../../lib/openSource'
import { highlightChildKey, stableEducationKey, stableExperienceKey, stableRoleKey } from '../../../../lib/cvKeys'
import { companySpan } from '../../../../lib/experience'
import { s } from '../../../../lib/pdf/styles'
import {
  PdfBullets,
  PdfDatedEntry,
  PdfLabel,
  PdfLabeledBlock,
  PdfListRow,
  PdfSectionHeading,
  type PdfT,
} from './primitives'
import { hasText, joinDot } from '../../../../lib/pdf/text'
import { pt } from '../../../../lib/pdf/tokens'
import { credentialDates, credentialKey, dateRange, issuerDetail, orderCredentials } from './format'

/**
 * Links are deliberately absent from every section: the printed CV is read on paper, where a URL
 * is noise. They remain on the web CV.
 */

export function PdfSummary({ summary, t }: { summary: string; t: PdfT }) {
  return (
    <View style={s.section}>
      <PdfLabeledBlock label={t('profile')}>
        <Text style={s.bodyText}>{summary}</Text>
      </PdfLabeledBlock>
    </View>
  )
}

export function PdfSkillsLanguages({ skills, languages, t }: { skills: string[]; languages: string[]; t: PdfT }) {
  const skillLine = joinDot(skills)
  const languageLine = joinDot(languages)
  if (!skillLine && !languageLine) return null
  return (
    <View style={s.section} wrap={false}>
      {skillLine ? (
        <PdfLabeledBlock label={t('skills')}>
          <Text style={s.bodyText}>{skillLine}</Text>
        </PdfLabeledBlock>
      ) : null}
      {languageLine ? (
        <PdfLabeledBlock label={t('languages')} spaced={Boolean(skillLine)}>
          <Text style={s.bodyText}>{languageLine}</Text>
        </PdfLabeledBlock>
      ) : null}
    </View>
  )
}

export function PdfInlineSection({ title, items }: { title: string; items: string[] }) {
  const line = joinDot(items)
  if (!line) return null
  return (
    <View style={s.section} wrap={false}>
      <PdfLabeledBlock label={title}>
        <Text style={s.bodyText}>{line}</Text>
      </PdfLabeledBlock>
    </View>
  )
}

function PdfRoleBody({ role, rowKey }: { role: CvRole; rowKey: string }) {
  const tags = joinDot(role.skills ?? [])
  return (
    <>
      <PdfBullets items={role.highlights ?? []} keyFor={(idx) => highlightChildKey(rowKey, idx)} />
      {tags ? <Text style={s.tagLine}>{tags}</Text> : null}
    </>
  )
}

/**
 * A company with several roles prints the company once, with the span of all its roles, and the
 * roles indented beneath it. Every role keeps its own title and dates as text.
 */
export function PdfExperience({ experience, t }: { experience: CvExperience[]; t: PdfT }) {
  return (
    <View style={s.section}>
      <PdfSectionHeading>{t('experience')}</PdfSectionHeading>
      {experience
        .filter((x) => x.roles.length)
        .map((x) => {
          const companyKey = stableExperienceKey(x)
          if (x.roles.length === 1) {
            const role = x.roles[0]!
            return (
              <PdfDatedEntry
                key={companyKey}
                dates={dateRange(role.start, role.end, t)}
                place={x.location}
                title={
                  <>
                    <Text style={s.entryTitleStrong}>{role.role}</Text>
                    {hasText(x.company) ? ` · ${x.company.trim()}` : ''}
                  </>
                }
              >
                <PdfRoleBody role={role} rowKey={stableRoleKey(companyKey, role)} />
              </PdfDatedEntry>
            )
          }
          const span = companySpan(x.roles)
          return (
            <View key={companyKey} style={s.entry}>
              <View minPresenceAhead={pt(96)}>
                <Text style={s.groupCompany}>{x.company.trim()}</Text>
                <Text style={s.entryMeta}>
                  <Text style={s.entryDates}>{dateRange(span.start, span.end, t)}</Text>
                  {hasText(x.location) ? ` · ${x.location.trim()}` : ''}
                </Text>
              </View>
              <View style={s.groupRoles}>
                {x.roles.map((role, i) => {
                  const rowKey = stableRoleKey(companyKey, role)
                  return (
                    <View key={rowKey} style={i === 0 ? [s.groupRole, s.groupRoleFirst] : s.groupRole}>
                      <View minPresenceAhead={pt(48)}>
                        <Text style={[s.entryTitle, s.entryTitleStrong]}>{role.role}</Text>
                      </View>
                      <Text style={s.entryMeta}>
                        <Text style={s.entryDates}>{dateRange(role.start, role.end, t)}</Text>
                      </Text>
                      <PdfRoleBody role={role} rowKey={rowKey} />
                    </View>
                  )
                })}
              </View>
            </View>
          )
        })}
    </View>
  )
}

function PdfProjectItem({ project: p, first }: { project: CvProject; first: boolean }) {
  const tags = joinDot(p.tags ?? [])
  return (
    <View style={first ? [s.project, s.projectFirst] : s.project} wrap={false}>
      <Text style={s.projectTitle}>{p.name}</Text>
      {hasText(p.description) ? <Text style={s.entryDetail}>{p.description}</Text> : null}
      {tags ? <Text style={s.tagLine}>{tags}</Text> : null}
    </View>
  )
}

function PdfRepoItem({ repo, first, meta }: { repo: CvOpenSourceRepo; first: boolean; meta: string }) {
  return (
    <View style={first ? [s.project, s.projectFirst] : s.project} wrap={false}>
      <Text style={s.projectTitle}>{repo.name}</Text>
      {hasText(repo.description) ? <Text style={s.entryDetail}>{repo.description}</Text> : null}
      {meta ? <Text style={s.tagLine}>{meta}</Text> : null}
    </View>
  )
}

/**
 * Projects, with the Open source group (GitHub repositories) first. Subheadings appear only when
 * both groups have entries.
 */
export function PdfProjects({
  projects,
  repos = [],
  locale = 'en',
  t,
}: {
  projects: CvProject[]
  repos?: CvOpenSourceRepo[]
  locale?: string
  t: PdfT
}) {
  const grouped = repos.length > 0 && projects.length > 0
  const metaOpts = { locale, otherLabel: t('other'), sinceTemplate: t('repoSince') }
  // A group label shares one unbreakable block with its first entry, so a page break never leaves
  // the label alone at the bottom of a page.
  const repoItems = repos.map((r, i) => {
    const item = <PdfRepoItem key={`${r.owner}/${r.name}`} repo={r} first={i === 0} meta={repoMetaLine(r, metaOpts)} />
    return grouped && i === 0 ? (
      <View key={`${r.owner}/${r.name}`} wrap={false}>
        <Text style={s.projectGroupLabel}>{t('openSource')}</Text>
        {item}
      </View>
    ) : (
      item
    )
  })
  const projectItems = projects.map((p, i) => {
    const item = <PdfProjectItem key={`${p.name}:${i}`} project={p} first={i === 0} />
    return grouped && i === 0 ? (
      <View key={`${p.name}:${i}`} style={s.projectGroup} wrap={false}>
        <Text style={s.projectGroupLabel}>{t('otherProjects')}</Text>
        {item}
      </View>
    ) : (
      item
    )
  })
  const [firstItem, ...restItems] = [...repoItems, ...projectItems]
  return (
    <View style={s.section}>
      {/* The heading travels with the first entry, as in Education: `minPresenceAhead` alone
          still let react-pdf strand it at the foot of a page. */}
      <View wrap={false}>
        <PdfLabel>{t('projects')}</PdfLabel>
        {firstItem}
      </View>
      {restItems}
    </View>
  )
}

export function PdfEducation({ education, t }: { education: CvEducation[]; t: PdfT }) {
  return (
    <View style={s.section}>
      {education.map((e, i) => {
        const rowKey = stableEducationKey(e)
        const qualification = [e.degree, e.field].filter(hasText).map((v) => v.trim()).join(' ')
        const detail = joinDot([e.program, hasText(e.gpa) ? `${t('adminGpa')} ${e.gpa.trim()}` : null, e.honors])
        const entry = (
          <PdfDatedEntry
            key={rowKey}
            dates={dateRange(e.start, e.end, t)}
            place={e.location}
            title={
              qualification ? (
                <>
                  <Text style={s.entryTitleStrong}>{qualification}</Text>
                  {` · ${e.school}`}
                </>
              ) : (
                <Text style={s.entryTitleStrong}>{e.school}</Text>
              )
            }
          >
            {detail ? <Text style={s.entryDetail}>{detail}</Text> : null}
            {hasText(e.thesisTitle) ? (
              <Text style={s.entryDetail}>
                {t('educationThesis')}: {e.thesisTitle.trim()}
                {hasText(e.advisor) ? ` · ${t('educationAdvisor')}: ${e.advisor.trim()}` : ''}
              </Text>
            ) : null}
            <PdfBullets items={e.highlights ?? []} keyFor={(idx) => highlightChildKey(rowKey, idx)} />
          </PdfDatedEntry>
        )
        // The heading travels with the first (short) entry: `minPresenceAhead` alone still let
        // react-pdf strand it at the foot of a page.
        return i === 0 ? (
          <View key={rowKey} wrap={false}>
            <PdfSectionHeading>{t('education')}</PdfSectionHeading>
            {entry}
          </View>
        ) : (
          entry
        )
      })}
    </View>
  )
}

/** Expects already-filtered (unexpired) credentials; see `printableCredentials`. */
export function PdfCredentials({ credentials, t }: { credentials: CvCredential[]; t: PdfT }) {
  const ordered = orderCredentials(credentials)
  return (
    <View style={s.section}>
      <PdfLabeledBlock label={t('credentials')}>
        {ordered.map((c, i) => (
          <PdfListRow
            key={credentialKey(c, i)}
            strong={c.label}
            detail={issuerDetail(c.issuer)}
            date={credentialDates(c, t)}
            first={i === 0}
            last={i === ordered.length - 1}
          />
        ))}
      </PdfLabeledBlock>
    </View>
  )
}

export function PdfAwards({ awards, t }: { awards: CvAward[]; t: PdfT }) {
  const awardKey = (a: CvAward, i: number) => a.id ?? `${a.title}:${a.issuer ?? ''}:${a.year ?? ''}:${i}`
  return (
    <View style={s.section}>
      <PdfLabeledBlock label={t('honorsAwards')}>
        {awards.map((a, i) => (
          <PdfListRow
            key={awardKey(a, i)}
            strong={a.title}
            detail={a.issuer}
            date={a.year}
            first={i === 0}
            last={i === awards.length - 1}
          />
        ))}
      </PdfLabeledBlock>
    </View>
  )
}
