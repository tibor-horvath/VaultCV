import { Fragment } from 'react'
import { Image, Link, Text, View } from '@react-pdf/renderer'
import type { CvCredential, CvData } from '../../../../types/cv'
import { parseBasicsHeadline } from '../../../../lib/cvPresentation'
import { displayUrl, pdfMailHref, pdfTelHref, pdfWebHref } from '../../../../lib/pdf/links'
import type { PdfProfilePhoto } from '../../../../lib/pdf/pdfImage'
import { hasText, initialsOf, splitLanguageLevel } from '../../../../lib/pdf/text'
import { credentialDates, credentialKey, issuerDetail, orderCredentials } from '../document/format'
import { PdfMonogram } from '../document/PdfMonogram'
import type { PdfT } from '../document/primitives'
import { ModernSection } from './modernSections'
import { useModernStyles } from './modernStylesContext'

/**
 * Pieces of the single-column Modern layouts (banner and timeline). Everything the sidebar layout
 * keeps in its side column moves into the one reading line here: contact details become a line of
 * text under the name, skills and languages labelled lines, credentials a main-column section.
 * Inline items carry visible " · " separators so extracted text keeps them apart.
 */

const SEP = ' · '

type ContactItem = { key: string; text: string; href?: string }

/**
 * Two lines: how to reach the person, then their profiles. Profiles get a line of their own so a
 * long address never wraps mid-URL, where line breaking would add a hyphen to it.
 */
function contactLines(cv: CvData): ContactItem[][] {
  const { email, mobile, location } = cv.basics
  const personal: ContactItem[] = []
  if (hasText(email)) personal.push({ key: 'email', text: email.trim(), href: pdfMailHref(email) })
  if (hasText(mobile)) personal.push({ key: 'mobile', text: mobile.trim(), href: pdfTelHref(mobile) })
  if (hasText(location)) personal.push({ key: 'location', text: location.trim() })
  const profiles = (cv.links ?? []).flatMap((l) => {
    const href = pdfWebHref(l.url)
    // The readable address, not the label: a parser keeps the URL, a reader still sees where it goes.
    return href && hasText(l.label) ? [{ key: `link:${href}`, text: displayUrl(href), href }] : []
  })
  return [personal, profiles].filter((line) => line.length > 0)
}

function ContactLine({ items, first }: { items: ContactItem[]; first: boolean }) {
  const m = useModernStyles()
  return (
    <Text style={first ? [m.topContact, m.topContactFirst] : m.topContact}>
      {items.map((c, i) => (
        <Fragment key={c.key}>
          {i > 0 ? <Text style={m.topSep}>{SEP}</Text> : null}
          {c.href ? (
            <Link src={c.href} style={m.topLink}>
              {c.text}
            </Link>
          ) : (
            c.text
          )}
        </Fragment>
      ))}
    </Text>
  )
}

/** Name, role, contact line and summary at the top of the first page. */
export function ModernTopHeader({ cv, photo }: { cv: CvData; photo: PdfProfilePhoto }) {
  const m = useModernStyles()
  const { role, chip } = parseBasicsHeadline(cv.basics.headline)
  const contact = contactLines(cv)
  const roleLine = [role, chip].filter(hasText).map((v) => v.trim()).join(SEP)
  return (
    <View style={m.topHeader}>
      {photo.kind === 'image' ? (
        <Image src={photo.src} style={m.topPhoto} />
      ) : (
        <PdfMonogram
          initials={initialsOf(cv.basics.name)}
          glyphs={photo.glyphs}
          boxStyle={m.topMonogram}
          textStyle={m.topMonogramText}
          fontSize={m.topMonogramText.fontSize as number}
          color={m.topMonogramText.color as string}
        />
      )}
      <View style={m.topText}>
        <Text style={m.topName}>{cv.basics.name}</Text>
        {roleLine ? <Text style={m.topRole}>{roleLine}</Text> : null}
        {contact.map((items, i) => (
          <ContactLine key={i} items={items} first={i === 0} />
        ))}
      </View>
    </View>
  )
}

export function ModernTopSummary({ summary }: { summary?: string }) {
  const m = useModernStyles()
  return hasText(summary) ? <Text style={m.topSummary}>{summary.trim()}</Text> : null
}

/** Skills and languages as two labelled lines, where the sidebar layout has its side column. */
export function ModernDetails({ skills, languages, t }: { skills: string[]; languages: string[]; t: PdfT }) {
  const m = useModernStyles()
  const skillText = skills.filter(hasText).map((s) => s.trim()).join(SEP)
  const languageText = languages
    .filter(hasText)
    .map(splitLanguageLevel)
    .map((l) => (l.level ? `${l.name} (${l.level})` : l.name))
    .join(SEP)
  if (!skillText && !languageText) return null
  return (
    <View style={m.details} wrap={false}>
      {skillText ? (
        <Text style={m.detailLine}>
          <Text style={m.detailLabel}>{`${t('skills')}: `}</Text>
          {skillText}
        </Text>
      ) : null}
      {languageText ? (
        <Text style={skillText ? [m.detailLine, m.detailLineSpaced] : m.detailLine}>
          <Text style={m.detailLabel}>{`${t('languages')}: `}</Text>
          {languageText}
        </Text>
      ) : null}
    </View>
  )
}

/** Credentials one per line: name, then issuer and dates, then a verify link. */
export function ModernCredentialList({ credentials, t }: { credentials: CvCredential[]; t: PdfT }) {
  const m = useModernStyles()
  return (
    <ModernSection title={t('credentials')}>
      {orderCredentials(credentials).map((c, i) => {
        const href = pdfWebHref(c.url)
        const meta = [issuerDetail(c.issuer), credentialDates(c, t)].filter(hasText).join(SEP)
        return (
          <Text key={credentialKey(c, i)} style={i === 0 ? [m.credentialRow, m.credentialRowFirst] : m.credentialRow}>
            {href ? (
              <Link src={href} style={m.credentialName}>
                {c.label}
              </Link>
            ) : (
              <Text style={m.credentialName}>{c.label}</Text>
            )}
            {meta ? <Text style={m.credentialMeta}>{`${SEP}${meta}`}</Text> : null}
            {href ? <Link src={href} style={m.credentialLink}>{`${SEP}${t('pdfVerify')} ↗`}</Link> : null}
          </Text>
        )
      })}
    </ModernSection>
  )
}
