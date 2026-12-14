import { Fragment, type ReactNode } from "react";
import { Link, Text, View } from "@react-pdf/renderer";
import type {
  CvAward,
  CvEducation,
  CvExperience,
  CvLink,
  CvOpenSourceRepo,
  CvProject,
  CvRole,
} from "../../../../types/cv";
import { repoFacts, safeRepoHref } from "../../../../lib/openSource";
import { parseBasicsHeadline } from "../../../../lib/cvPresentation";
import {
  highlightChildKey,
  stableEducationKey,
  stableExperienceKey,
  stableRoleKey,
} from "../../../../lib/cvKeys";
import { companySpan } from "../../../../lib/experience";
import { displayUrl, pdfWebHref } from "../../../../lib/pdf/links";
import { useModernLayout, useModernStyles } from "./modernStylesContext";
import { pt } from "../../../../lib/pdf/tokens";
import { hasText } from "../../../../lib/pdf/text";
import { dateRange } from "../document/format";
import type { PdfT } from "../document/primitives";

/**
 * Unlike the print layout, every URL the CV carries becomes a link here: this PDF is read on a
 * screen, where clicking through to a profile or a credential is the point.
 */

/** Room for a heading plus the first lines of its first entry, so a heading is never stranded. */
const SECTION_HEADING_MIN_AHEAD = pt(140);

function SectionHeading({ children }: { children: string }) {
  const m = useModernStyles();
  return (
    <View style={m.sectionHead} minPresenceAhead={SECTION_HEADING_MIN_AHEAD}>
      <Text style={m.sectionTitle}>{children}</Text>
      <View style={m.sectionRule} />
    </View>
  );
}

/**
 * `atomic` keeps a short section on one page. `minPresenceAhead` alone does not hold a heading to
 * a grid of `wrap={false}` cards: react-pdf moved the cards and left the heading behind.
 */
export function ModernSection({
  title,
  atomic = false,
  lead,
  children,
}: {
  title: string;
  atomic?: boolean;
  /**
   * The first entry, when it is an unbreakable block: it shares one block with the heading, the
   * only way react-pdf keeps the two together (`minPresenceAhead` lets it move the entry alone).
   */
  lead?: ReactNode;
  children?: ReactNode;
}) {
  const m = useModernStyles();
  return (
    <View style={m.section} wrap={!atomic}>
      {lead ? (
        <View wrap={false}>
          <SectionHeading>{title}</SectionHeading>
          {lead}
        </View>
      ) : (
        <SectionHeading>{title}</SectionHeading>
      )}
      {children}
    </View>
  );
}

/** The company's own site is the most useful single link; otherwise the first usable one. */
function primaryHref(links: CvLink[] | undefined): string | undefined {
  const usable = (links ?? []).filter((l) => pdfWebHref(l.url));
  const website = usable.find((l) => /web|site|home/i.test(l.label));
  return pdfWebHref((website ?? usable[0])?.url);
}

function Tags({ items }: { items: string[] }) {
  const m = useModernStyles();
  const visible = items.filter(hasText).map((v) => v.trim());
  if (!visible.length) return null;
  return (
    <View style={m.tags}>
      {visible.map((tag, i) => (
        <View key={`${tag}:${i}`} style={m.tag}>
          <Text style={m.tagText}>{tag}</Text>
        </View>
      ))}
    </View>
  );
}

function Bullets({
  items,
  keyFor,
}: {
  items: string[];
  keyFor: (index: number) => string;
}) {
  const m = useModernStyles();
  const visible = items.filter(hasText);
  if (!visible.length) return null;
  return (
    <View style={m.bulletList}>
      {visible.map((item, i) => (
        // Atomic at bullet granularity only: `wrap={false}` clips anything taller than a page.
        <View key={keyFor(i)} style={m.bulletRow} wrap={false}>
          <Text style={m.bulletDot}>•</Text>
          <Text style={m.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** One stop on the timeline: a dot, the rail down to the next entry, and the entry itself. */
function TimelineEntry({
  title,
  dates,
  org,
  orgHref,
  place,
  last,
  children,
}: {
  title: string;
  dates: string;
  org?: string;
  orgHref?: string;
  place?: string;
  last: boolean;
  children?: ReactNode;
}) {
  const m = useModernStyles();
  return (
    <View style={m.entry}>
      <View style={m.entryRail}>
        <View style={m.entryDot} />
        {last ? null : <View style={m.entryLine} />}
      </View>
      <View style={last ? [m.entryBody, m.entryBodyLast] : m.entryBody}>
        <View minPresenceAhead={pt(48)}>
          <View style={m.entryRow}>
            <Text style={m.entryTitle}>{title}</Text>
            {hasText(dates) ? <Text style={m.entryDates}>{dates}</Text> : null}
          </View>
          {hasText(org) || hasText(place) ? (
            <View style={m.entryOrgRow}>
              <Text style={m.entryOrg}>
                {hasText(org) && orgHref ? (
                  <Link src={orgHref} style={m.entryOrgLink}>
                    {`${org.trim()} ↗`}
                  </Link>
                ) : (
                  (org?.trim() ?? "")
                )}
              </Text>
              {hasText(place) ? (
                <Text style={m.entryPlace}>{place.trim()}</Text>
              ) : null}
            </View>
          ) : null}
        </View>
        {children}
      </View>
    </View>
  );
}

export function ModernHeader({
  name,
  headline,
  summary,
}: {
  name: string;
  headline: string;
  summary?: string;
}) {
  const m = useModernStyles();
  const { role, chip } = parseBasicsHeadline(headline);
  return (
    <View>
      <Text style={m.name}>{name}</Text>
      {hasText(role) ? (
        <View style={m.headlineRow}>
          <Text style={m.role}>{role}</Text>
          {hasText(chip) ? <Text style={m.headlineChip}>{chip}</Text> : null}
        </View>
      ) : null}
      {hasText(summary) ? (
        <Text style={m.summary}>{summary.trim()}</Text>
      ) : null}
    </View>
  );
}

/**
 * A company with several roles: a filled stop on the main rail with the company once (the span of
 * all its roles, its place), then its roles on an inner branch with smaller rings. The main rail
 * runs on to the next company, so roles never look like companies of their own.
 */
function CompanyGroup({
  x,
  last,
  t,
}: {
  x: CvExperience;
  last: boolean;
  t: PdfT;
}) {
  const m = useModernStyles();
  const href = primaryHref(x.links);
  const span = companySpan(x.roles);
  const companyKey = stableExperienceKey(x);
  return (
    <View style={m.entry}>
      <View style={m.entryRail}>
        <View style={[m.entryDot, m.entryDotFilled]} />
        {last ? null : <View style={m.entryLine} />}
      </View>
      <View style={last ? [m.entryBody, m.entryBodyLast] : m.entryBody}>
        {/* Never alone at the foot of a page: the first role comes with it. */}
        <View minPresenceAhead={pt(96)}>
          <View style={m.entryRow}>
            <Text style={m.groupCompany}>
              {href ? (
                <Link src={href} style={m.groupCompanyLink}>
                  {`${x.company.trim()} ↗`}
                </Link>
              ) : (
                x.company.trim()
              )}
            </Text>
            <Text style={m.entryDates}>
              {dateRange(span.start, span.end, t)}
            </Text>
          </View>
          {hasText(x.location) ? (
            <Text style={m.entryPlace}>{x.location.trim()}</Text>
          ) : null}
        </View>
        <View style={m.groupRoles}>
          {x.roles.map((role, ri) => {
            const rowKey = stableRoleKey(companyKey, role);
            const lastRole = ri === x.roles.length - 1;
            return (
              <View key={rowKey} style={m.roleEntry}>
                <View style={m.roleRail}>
                  <View style={m.roleDot} />
                  {lastRole ? null : <View style={m.roleLine} />}
                </View>
                <View
                  style={lastRole ? [m.roleBody, m.roleBodyLast] : m.roleBody}
                >
                  <View minPresenceAhead={pt(48)}>
                    <View style={m.entryRow}>
                      <Text style={m.roleTitle}>{role.role}</Text>
                      {hasText(dateRange(role.start, role.end, t)) ? (
                        <Text style={m.entryDates}>
                          {dateRange(role.start, role.end, t)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <Bullets
                    items={role.highlights ?? []}
                    keyFor={(idx) => highlightChildKey(rowKey, idx)}
                  />
                  <Tags items={role.skills ?? []} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function RoleEntry({
  role,
  rowKey,
  org,
  orgHref,
  place,
  last,
  t,
}: {
  role: CvRole;
  rowKey: string;
  org?: string;
  orgHref?: string;
  place?: string;
  last: boolean;
  t: PdfT;
}) {
  return (
    <TimelineEntry
      title={role.role}
      dates={dateRange(role.start, role.end, t)}
      org={org}
      orgHref={orgHref}
      place={place}
      last={last}
    >
      <Bullets
        items={role.highlights ?? []}
        keyFor={(idx) => highlightChildKey(rowKey, idx)}
      />
      <Tags items={role.skills ?? []} />
    </TimelineEntry>
  );
}

export function ModernExperience({
  experience,
  t,
}: {
  experience: CvExperience[];
  t: PdfT;
}) {
  const companies = experience.filter((x) => x.roles.length);
  return (
    <ModernSection title={t("experience")}>
      {companies.map((x, ci) => {
        const lastCompany = ci === companies.length - 1;
        const companyKey = stableExperienceKey(x);
        if (x.roles.length === 1) {
          const role = x.roles[0]!;
          return (
            <RoleEntry
              key={companyKey}
              role={role}
              rowKey={stableRoleKey(companyKey, role)}
              org={x.company}
              orgHref={primaryHref(x.links)}
              place={x.location}
              last={lastCompany}
              t={t}
            />
          );
        }
        return <CompanyGroup key={companyKey} x={x} last={lastCompany} t={t} />;
      })}
    </ModernSection>
  );
}

export function ModernEducation({
  education,
  t,
}: {
  education: CvEducation[];
  t: PdfT;
}) {
  const m = useModernStyles();
  return (
    <ModernSection title={t("education")}>
      {education.map((e, i) => {
        const rowKey = stableEducationKey(e);
        const qualification = [e.degree, e.field]
          .filter(hasText)
          .map((v) => v.trim())
          .join(", ");
        const badges = [
          hasText(e.gpa) ? `${t("adminGpa")} ${e.gpa.trim()}` : null,
          e.honors,
        ].filter(hasText);
        return (
          <TimelineEntry
            key={rowKey}
            title={qualification || e.school}
            dates={dateRange(e.start, e.end, t)}
            org={qualification ? e.school : undefined}
            orgHref={pdfWebHref(e.schoolUrl)}
            place={e.location}
            last={i === education.length - 1}
          >
            {hasText(e.program) ? (
              <Text style={m.entryDetail}>{e.program.trim()}</Text>
            ) : null}
            {hasText(e.thesisTitle) ? (
              <Text style={m.entryDetail}>
                {t("educationThesis")}: {e.thesisTitle.trim()}
                {hasText(e.advisor)
                  ? ` · ${t("educationAdvisor")}: ${e.advisor.trim()}`
                  : ""}
              </Text>
            ) : null}
            <Bullets
              items={e.highlights ?? []}
              keyFor={(idx) => highlightChildKey(rowKey, idx)}
            />
            <Tags items={badges} />
          </TimelineEntry>
        );
      })}
    </ModernSection>
  );
}

/** GitHub allows 20 topics; a CV row shows the first few. */
const MAX_REPO_TOPICS = 5;

type LedgerLink = { label: string; href: string };

/**
 * One Projects entry as a ledger row: facts in a narrow left column, name, links, description and
 * tags beside it, a hairline under each row. `leadFact` puts the first fact in the accent.
 */
function LedgerRow({
  first,
  facts,
  leadFact,
  title,
  links,
  description,
  tags = [],
}: {
  first: boolean;
  facts: string[];
  leadFact: boolean;
  title: string;
  links: LedgerLink[];
  description?: string;
  tags?: string[];
}) {
  const m = useModernStyles();
  const single = useModernLayout() !== "sidebar";
  if (single) {
    // One column: title, links, description, then the facts as a line of text with separators.
    return (
      <View
        style={first ? [m.ledgerRow, m.ledgerRowFirst] : m.ledgerRow}
        wrap={false}
      >
        <Text style={m.entryTitle}>{title}</Text>
        {hasText(description) ? (
          <Text style={m.entryDetail}>{description.trim()}</Text>
        ) : null}
        {facts.length ? (
          <Text style={m.ledgerFactLine}>
            {leadFact ? (
              <Text style={m.ledgerFactLead}>{facts[0]}</Text>
            ) : (
              facts[0]
            )}
            {facts.length > 1 ? ` · ${facts.slice(1).join(" · ")}` : ""}
          </Text>
        ) : null}
        {links.length ? (
          <Text style={m.ledgerFactLine}>
            {links.map((l, i) => (
              <Fragment key={`${l.label}:${l.href}`}>
                {i > 0 ? " · " : ""}
                <Link src={l.href} style={m.ledgerLink}>
                  {displayUrl(l.href)}
                </Link>
              </Fragment>
            ))}
          </Text>
        ) : null}
        <Tags items={tags} />
      </View>
    );
  }
  return (
    <View
      style={first ? [m.ledgerRow, m.ledgerRowFirst] : m.ledgerRow}
      wrap={false}
    >
      <View style={m.ledgerFacts}>
        {facts.map((fact, i) => (
          <Text
            key={`${fact}:${i}`}
            style={i === 0 && leadFact ? m.ledgerFactLead : m.ledgerFact}
          >
            {fact}
          </Text>
        ))}
      </View>
      <View style={m.ledgerBody}>
        <View style={m.entryRow}>
          <Text style={m.entryTitle}>{title}</Text>
          {links.length ? (
            <View style={m.ledgerLinks}>
              {links.map((l) => (
                <Link
                  key={`${l.label}:${l.href}`}
                  src={l.href}
                  style={m.ledgerLink}
                >
                  {`${l.label} ↗`}
                </Link>
              ))}
            </View>
          ) : null}
        </View>
        {hasText(description) ? (
          <Text style={m.entryDetail}>{description.trim()}</Text>
        ) : null}
        <Tags items={tags} />
      </View>
    </View>
  );
}

function repoLinks(repo: CvOpenSourceRepo): LedgerLink[] {
  return [
    { label: "GitHub", href: pdfWebHref(safeRepoHref(repo.url, "github")) },
    { label: "NuGet", href: pdfWebHref(safeRepoHref(repo.nugetUrl, "nuget")) },
  ].filter((l): l is LedgerLink => Boolean(l.href));
}

function projectLinks(project: CvProject): LedgerLink[] {
  return (project.links ?? []).flatMap((l) => {
    const href = pdfWebHref(l.url);
    return href && hasText(l.label) ? [{ label: l.label.trim(), href }] : [];
  });
}

/**
 * Projects as one ledger, with the Open source group (GitHub repositories) first. A repo's facts
 * column holds its main language, license and start; a project's holds its tags, its stack.
 * Subheadings appear only when both groups have entries.
 */
export function ModernProjects({
  projects,
  repos = [],
  locale = "en",
  t,
}: {
  projects: CvProject[];
  repos?: CvOpenSourceRepo[];
  locale?: string;
  t: PdfT;
}) {
  const m = useModernStyles();
  const grouped = repos.length > 0 && projects.length > 0;
  const factOpts = {
    locale,
    otherLabel: t("other"),
    sinceTemplate: t("repoSince"),
  };
  const rows = projectRows({ projects, repos, grouped, factOpts, t, m });
  return (
    <ModernSection title={t("projects")} lead={rows[0]}>
      {rows.slice(1)}
    </ModernSection>
  );
}

function projectRows({
  projects,
  repos,
  grouped,
  factOpts,
  t,
  m,
}: {
  projects: CvProject[];
  repos: CvOpenSourceRepo[];
  grouped: boolean;
  factOpts: Parameters<typeof repoFacts>[1];
  t: PdfT;
  m: ReturnType<typeof useModernStyles>;
}): ReactNode[] {
  // A group label shares one unbreakable block with its first row, so a page break never leaves
  // the label alone at the bottom of a page.
  return [
    ...repos.map((r, i) => {
      const key = `${r.owner}/${r.name}`;
      const row = (
        <LedgerRow
          key={key}
          first={i === 0}
          facts={repoFacts(r, factOpts)}
          leadFact={Boolean(r.languages?.length)}
          title={r.name}
          links={repoLinks(r)}
          description={r.description}
          tags={(r.topics ?? []).filter(hasText).slice(0, MAX_REPO_TOPICS)}
        />
      );
      return grouped && i === 0 ? (
        <View key={key} wrap={false}>
          <Text style={m.groupLabel}>{t("openSource")}</Text>
          {row}
        </View>
      ) : (
        row
      );
    }),
    ...projects.map((p, i) => {
      const key = `${p.name}:${i}`;
      const row = (
        <LedgerRow
          key={key}
          first={i === 0}
          facts={(p.tags ?? []).filter(hasText).map((tag) => tag.trim())}
          leadFact
          title={p.name}
          links={projectLinks(p)}
          description={p.description}
        />
      );
      return grouped && i === 0 ? (
        <View key={`group:${key}`} wrap={false}>
          <Text style={[m.groupLabel, m.groupLabelSpaced]}>
            {t("otherProjects")}
          </Text>
          {row}
        </View>
      ) : (
        row
      );
    }),
  ];
}

export function ModernAwards({ awards, t }: { awards: CvAward[]; t: PdfT }) {
  const m = useModernStyles();
  const awardKey = (a: CvAward, i: number) =>
    a.id ?? `${a.title}:${a.issuer ?? ""}:${a.year ?? ""}:${i}`;
  return (
    <ModernSection title={t("honorsAwards")} atomic>
      <View style={m.awardGrid}>
        {awards.map((a, i) => (
          <View key={awardKey(a, i)} style={m.award} wrap={false}>
            {hasText(a.year) ? (
              <Text style={m.awardYear}>{a.year.trim()}</Text>
            ) : null}
            <Text style={m.awardTitle}>{a.title}</Text>
            {hasText(a.issuer) ? (
              <Text style={m.awardIssuer}>{a.issuer.trim()}</Text>
            ) : null}
          </View>
        ))}
      </View>
    </ModernSection>
  );
}

export function ModernInterests({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  const m = useModernStyles();
  const visible = items.filter(hasText).map((v) => v.trim());
  if (!visible.length) return null;
  return (
    <ModernSection title={title} atomic>
      <View style={m.chips}>
        {visible.map((item, i) => (
          <View key={`${item}:${i}`} style={m.pill}>
            <Text style={m.pillText}>{item}</Text>
          </View>
        ))}
      </View>
    </ModernSection>
  );
}
