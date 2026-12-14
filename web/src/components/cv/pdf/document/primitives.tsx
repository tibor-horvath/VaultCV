import type { ReactNode } from 'react'
import { Text, View } from '@react-pdf/renderer'
import type { MessageKey } from '../../../../i18n/messages'
import { s } from '../../../../lib/pdf/styles'
import { pt } from '../../../../lib/pdf/tokens'
import { hasText } from '../../../../lib/pdf/text'

/** `useI18n` is unavailable inside react-pdf's reconciler, so `t` is threaded through as a prop. */
export type PdfT = (key: MessageKey) => string

export function PdfLabel({ children }: { children: ReactNode }) {
  return <Text style={s.label}>{children}</Text>
}

/**
 * Demanded free space below a full-width section heading: enough for the heading plus the opening
 * lines of its first entry, so a heading is never stranded at the foot of a page.
 */
const SECTION_HEADING_MIN_AHEAD = pt(140)

/** Label above dated entries, demanding room for the first entry so it never sits alone. */
export function PdfSectionHeading({ children }: { children: ReactNode }) {
  return (
    <View minPresenceAhead={SECTION_HEADING_MIN_AHEAD}>
      <PdfLabel>{children}</PdfLabel>
    </View>
  )
}

/**
 * Label above its content, both full width. Labels used to sit in a gutter beside the content, but
 * text extraction read that gutter as a column of its own, so applicant tracking systems saw the
 * labels detached from their sections.
 */
export function PdfLabeledBlock({
  label,
  spaced = false,
  children,
}: {
  label: ReactNode
  spaced?: boolean
  children: ReactNode
}) {
  return (
    <View style={spaced ? s.labeledBlockSpaced : undefined}>
      <View minPresenceAhead={pt(48)}>
        <PdfLabel>{label}</PdfLabel>
      </View>
      {children}
    </View>
  )
}

/** `list-disc` has no react-pdf equivalent; the marker is an explicit column. */
export function PdfBullets({ items, keyFor }: { items: string[]; keyFor: (index: number) => string }) {
  const visible = items.filter(hasText)
  if (!visible.length) return null
  return (
    <View style={s.bulletList}>
      {visible.map((item, i) => (
        // Bullets are short enough to keep atomic. Note `wrap={false}` *clips* anything taller
        // than a page in react-pdf, so it is only ever applied at this granularity.
        <View key={keyFor(i)} style={s.bulletRow} wrap={false}>
          <Text style={s.bulletDot}>•</Text>
          <Text style={s.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  )
}

/**
 * Title, then dates and place on one line, then detail and bullets: a single column, in reading
 * order. Dates pinned to the right margin looked tidier, but text extraction read them as a column
 * of their own and moved them away from their entries. The title demands room for its first lines
 * of detail so it never sits alone at the foot of a page.
 */
export function PdfDatedEntry({
  dates,
  place,
  title,
  children,
}: {
  dates: string
  place?: string
  title: ReactNode
  children?: ReactNode
}) {
  return (
    <View style={s.entry}>
      <View minPresenceAhead={pt(48)}>
        <Text style={s.entryTitle}>{title}</Text>
      </View>
      {hasText(dates) || hasText(place) ? (
        <Text style={s.entryMeta}>
          {hasText(dates) ? <Text style={s.entryDates}>{dates}</Text> : null}
          {hasText(dates) && hasText(place) ? ' · ' : ''}
          {hasText(place) ? place.trim() : ''}
        </Text>
      ) : null}
      {children}
    </View>
  )
}

/** A compact row: name, detail and date on one line (credentials, awards). */
export function PdfListRow({
  strong,
  detail,
  date,
  first,
  last,
}: {
  strong: string
  detail?: string
  date?: string
  first: boolean
  last: boolean
}) {
  return (
    <View style={[s.listRow, ...(first ? [s.listRowFirst] : []), ...(last ? [s.listRowLast] : [])]} wrap={false}>
      <Text style={s.listRowText}>
        <Text style={s.listRowStrong}>{strong}</Text>
        {hasText(detail) ? ` · ${detail}` : ''}
        {hasText(date) ? ` · ${date}` : ''}
      </Text>
    </View>
  )
}
