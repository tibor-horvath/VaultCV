import { StyleSheet } from '@react-pdf/renderer'
import { DEFAULT_PDF_LAYOUT, DEFAULT_PDF_THEME, MODERN_PALETTES, type ModernPalette, type PdfModernLayout, type PdfThemeId } from '../pdfThemes'
import { font, modernLayout as L, pt } from './tokens'

/**
 * Modern (screen) CV styles. Values are CSS px from the design comp, run through `pt()`.
 *
 * Same rule as `styles.ts`: no `lineHeight` on the page, on `fixed` nodes or on anything under a
 * `render` prop — react-pdf compounds it on every relayout pass. Flow text states its own leading.
 */
function createModernStyles(c: ModernPalette, layout: PdfModernLayout) {
  const single = layout !== 'sidebar'
  const banner = layout === 'banner'
  const timeline = layout === 'timeline'
  /** Left edge of footer text: beside the sidebar, or at the page margin of a single-column page. */
  const footerLeft = single ? L.pagePadX : L.sidebarWidth + L.mainPadLeft
  const footerRight = single ? L.pagePadX : L.mainPadRight
  return StyleSheet.create({
    page: {
      paddingTop: L.top,
      paddingBottom: L.bottom,
      fontFamily: font.sans,
      fontSize: pt(13),
      color: c.body,
      backgroundColor: c.white,
    },

    /** Painted behind every page, so the sidebar runs full height even where its content has ended. */
    sidebarBackdrop: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: L.sidebarWidth,
      backgroundColor: c.sidebar,
    },

    /** Main column first in the tree (name first in extracted text), sidebar drawn on the left. */
    columns: { flexDirection: 'row-reverse' },
    sidebar: { width: L.sidebarWidth, paddingHorizontal: L.sidebarPadX, color: c.sidebarText },
    main: { flex: 1, paddingLeft: L.mainPadLeft, paddingRight: L.mainPadRight },

    // --- sidebar --------------------------------------------------------------
    photo: {
      width: pt(104),
      height: pt(104),
      borderRadius: pt(52),
      objectFit: 'cover',
      objectPositionY: 0,
    },
    monogram: {
      width: pt(104),
      height: pt(104),
      borderRadius: pt(52),
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    monogramText: { fontSize: pt(36), fontWeight: 700, lineHeight: 1, color: c.white },

    sideSection: { marginTop: pt(28) },
    sideLabel: {
      marginBottom: pt(10),
      fontSize: pt(10.5),
      fontWeight: 600,
      lineHeight: 1.3,
      // Wider tracking makes PDF text extraction split the word into letters ("C O N TA C T"), so
      // applicant tracking systems miss the heading. pt(0.9) already splits; keep this at or below pt(0.6).
      letterSpacing: pt(0.5),
      textTransform: 'uppercase',
      color: c.sidebarLabel,
    },
    sideText: { fontSize: pt(12.5), lineHeight: 1.45, color: c.sidebarText },
    sideItem: { marginTop: pt(7) },
    sideItemFirst: { marginTop: 0 },
    sideLink: { fontSize: pt(12.5), lineHeight: 1.45, color: c.sidebarText, textDecoration: 'none' },
    sideStrong: { fontSize: pt(12.5), fontWeight: 600, lineHeight: 1.4, color: c.sidebarText, textDecoration: 'none' },
    sideUrl: { fontSize: pt(11), lineHeight: 1.4, color: c.sidebarLink, textDecoration: 'none' },
    sideMeta: { fontSize: pt(11), lineHeight: 1.4, color: c.sidebarMuted },
    sideRow: { flexDirection: 'row', justifyContent: 'space-between' },
    sideCredential: { marginTop: pt(12) },

    chips: { flexDirection: 'row', flexWrap: 'wrap' },
    sideChip: {
      marginRight: pt(6),
      marginBottom: pt(6),
      paddingVertical: pt(3),
      paddingHorizontal: pt(10),
      borderWidth: 0.75,
      borderColor: c.sidebarChip,
      borderRadius: pt(12),
    },
    sideChipText: { fontSize: pt(11.5), lineHeight: 1.3, color: c.sidebarText },

    /** Who this page belongs to, at the foot of the sidebar on pages after the first. */
    sideRunning: {
      position: 'absolute',
      bottom: L.footerBottom,
      left: L.sidebarPadX,
      width: L.sidebarWidth - L.sidebarPadX * 2,
    },
    sideRunningName: { fontSize: pt(14), fontWeight: 700, color: c.sidebarText },
    sideRunningMeta: { marginTop: pt(3), fontSize: pt(11), color: c.sidebarMuted },
    sideRunningLink: { fontSize: pt(11), color: c.sidebarLink, textDecoration: 'none' },

    // --- main header ----------------------------------------------------------
    name: { fontSize: pt(42), fontWeight: 700, lineHeight: 1.1, letterSpacing: -0.8, color: c.ink },
    headlineRow: { marginTop: pt(8), flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' },
    role: { marginRight: pt(10), fontSize: pt(17), fontWeight: 600, lineHeight: 1.35, color: c.accent },
    headlineChip: { fontSize: pt(12.5), lineHeight: 1.6, color: c.muted },
    summary: { marginTop: pt(14), fontSize: pt(13.5), lineHeight: 1.6, color: c.body },

    // --- sections -------------------------------------------------------------
    section: { marginTop: pt(28) },
    sectionHead: { flexDirection: 'row', alignItems: 'center', marginBottom: pt(14) },
    sectionTitle: timeline
      ? {
          paddingVertical: pt(4),
          paddingHorizontal: pt(10),
          borderRadius: pt(6),
          backgroundColor: c.tint,
          fontSize: pt(12),
          fontWeight: 700,
          lineHeight: 1.3,
          // Same limit as `sideLabel`: wider tracking splits the word into letters in extracted text.
          letterSpacing: pt(0.5),
          textTransform: 'uppercase',
          color: c.accentDeep,
        }
      : { marginRight: pt(12), fontSize: pt(19), fontWeight: 700, lineHeight: 1.3, color: c.ink },
    sectionRule: timeline ? { display: 'none' } : { flex: 1, height: 0.75, backgroundColor: c.rule },

    // --- timeline entries (experience, education) ------------------------------
    entry: { flexDirection: 'row' },
    // The banner layout's entries stand without the timeline rail; the other two draw it.
    entryRail: banner ? { display: 'none' } : { width: pt(12), marginRight: pt(14), alignItems: 'center', paddingTop: pt(5) },
    entryDot: {
      width: pt(10),
      height: pt(10),
      borderRadius: pt(5),
      borderWidth: 1.5,
      borderColor: c.accent,
      backgroundColor: c.white,
    },
    entryLine: { flex: 1, width: 1.5, marginTop: pt(4), backgroundColor: c.rule },
    // A company with several roles: a filled stop for the company, then a ring per role.
    entryDotFilled: { backgroundColor: c.accent },
    // Its roles hang off the company on an inner branch, so they never read as companies of their own.
    groupRoles: { marginTop: pt(10) },
    roleEntry: { flexDirection: 'row' },
    roleRail: { width: pt(8), marginRight: pt(10), alignItems: 'center', paddingTop: pt(6) },
    roleDot: {
      width: pt(7),
      height: pt(7),
      borderRadius: pt(3.5),
      borderWidth: 1.25,
      borderColor: c.accent,
      backgroundColor: c.white,
    },
    roleLine: { flex: 1, width: 1, marginTop: pt(3), backgroundColor: c.rule },
    roleBody: { flex: 1, paddingBottom: pt(14) },
    roleBodyLast: { paddingBottom: 0 },
    roleTitle: single
      ? { fontSize: pt(14), fontWeight: 600, lineHeight: 1.35, color: c.ink }
      : { flex: 1, marginRight: pt(12), fontSize: pt(14), fontWeight: 600, lineHeight: 1.35, color: c.ink },
    groupCompany: single
      ? { fontSize: pt(16), fontWeight: 700, lineHeight: 1.35, color: c.ink }
      : { flex: 1, marginRight: pt(12), fontSize: pt(16), fontWeight: 700, lineHeight: 1.35, color: c.ink },
    groupCompanyLink: { color: c.ink, textDecoration: 'none' },
    entryBody: { flex: 1, paddingBottom: pt(18) },
    entryBodyLast: { paddingBottom: 0 },
    // Single-column pages put dates and places on a line of their own, never in a right-hand gutter:
    // text extraction reads a gutter as one column after the whole section, far from its entry.
    // The timeline layout draws the dates above the title, though they still follow it in the text.
    entryRow: single
      ? { flexDirection: timeline ? 'column-reverse' : 'column', alignItems: 'flex-start' }
      : { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    entryOrgRow: single
      ? { flexDirection: 'column', alignItems: 'flex-start' }
      : { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    entryTitle: single
      ? { fontSize: pt(15), fontWeight: 600, lineHeight: 1.35, color: c.ink }
      : { flex: 1, marginRight: pt(12), fontSize: pt(15), fontWeight: 600, lineHeight: 1.35, color: c.ink },
    entryDates: timeline
      ? { fontSize: pt(11.5), fontWeight: 600, lineHeight: 1.5, color: c.accentDeep }
      : { fontSize: pt(11.5), lineHeight: 1.5, color: c.muted },
    entryOrg: single
      ? { fontSize: pt(13), fontWeight: 600, lineHeight: 1.5, color: c.accent }
      : { flex: 1, marginRight: pt(12), fontSize: pt(13), fontWeight: 600, lineHeight: 1.5, color: c.accent },
    entryOrgLink: { color: c.accent, textDecoration: 'none' },
    entryPlace: { fontSize: pt(12), lineHeight: 1.5, color: c.muted },
    entryDetail: { marginTop: pt(4), fontSize: pt(13), lineHeight: 1.55, color: c.body },

    bulletList: { marginTop: pt(4) },
    bulletRow: { flexDirection: 'row', marginTop: pt(3) },
    bulletDot: { width: pt(14), fontSize: pt(13), lineHeight: 1.55, color: c.accent },
    bulletText: { flex: 1, fontSize: pt(13), lineHeight: 1.55, color: c.body },

    tags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: pt(8) },
    tag: {
      marginRight: pt(6),
      marginBottom: pt(4),
      paddingVertical: pt(2),
      paddingHorizontal: pt(8),
      borderRadius: pt(6),
      backgroundColor: c.tint,
    },
    tagText: { fontSize: pt(10.5), lineHeight: 1.4, color: c.accentDeep },

    // --- projects -------------------------------------------------------------
    /** Projects ledger: hairline rows, a facts column on the left. */
    ledgerRow: {
      flexDirection: single ? 'column' : 'row',
      paddingVertical: pt(14),
      borderBottomWidth: 0.75,
      borderBottomColor: c.rule,
    },
    ledgerRowFirst: { paddingTop: pt(4) },
    ledgerFacts: { width: pt(120), marginRight: pt(20), paddingTop: pt(2) },
    /** A repo's main language or a project's first tag, in the accent. */
    ledgerFactLead: { fontSize: pt(11.5), fontWeight: 600, lineHeight: 1.45, color: c.accent },
    /** Single-column pages: a project's facts or links as one line of text. */
    ledgerFactLine: { marginTop: pt(4), fontSize: pt(11.5), lineHeight: 1.5, color: c.muted },
    ledgerFact: { fontSize: pt(11.5), lineHeight: 1.45, color: c.muted },
    ledgerBody: { flex: 1 },
    ledgerLinks: { flexDirection: 'row' },
    ledgerLink: { marginLeft: single ? 0 : pt(12), fontSize: pt(12), fontWeight: 600, lineHeight: 1.5, color: c.accent, textDecoration: 'none' },
    /** "Open source" / "Other projects" inside the Projects section. */
    groupLabel: { marginTop: pt(4), marginBottom: pt(8), fontSize: pt(12.5), fontWeight: 600, lineHeight: 1.4, color: c.muted },
    groupLabelSpaced: { marginTop: pt(16) },

    // --- awards ---------------------------------------------------------------
    awardGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    award: {
      width: '48.5%',
      marginBottom: pt(10),
      paddingVertical: pt(12),
      paddingHorizontal: pt(14),
      borderWidth: 0.75,
      borderColor: c.rule,
      borderRadius: pt(10),
      backgroundColor: c.surface,
    },
    awardYear: { fontSize: pt(11), lineHeight: 1.4, color: c.accentDeep },
    awardTitle: { marginTop: pt(2), fontSize: pt(13.5), fontWeight: 600, lineHeight: 1.4, color: c.ink },
    awardIssuer: { marginTop: pt(2), fontSize: pt(12), lineHeight: 1.4, color: c.muted },

    // --- interests ------------------------------------------------------------
    pill: {
      marginRight: pt(8),
      marginBottom: pt(8),
      paddingVertical: pt(4),
      paddingHorizontal: pt(14),
      borderWidth: 0.75,
      borderColor: c.chipBorder,
      borderRadius: pt(14),
    },
    pillText: { fontSize: pt(12.5), lineHeight: 1.4, color: c.body },

    // --- single-column layouts (banner, timeline) -------------------------------
    /** Content column of a single-column page. */
    body: { paddingHorizontal: L.pagePadX },
    /** First-page header, pulled up over the page's top padding so it meets the paper's edge. */
    topHeader: banner
      ? {
          marginTop: -L.top,
          paddingTop: pt(40),
          paddingBottom: pt(32),
          paddingHorizontal: L.pagePadX,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.sidebar,
        }
      : {
          // Below the accent strip, which is what reaches up to the paper's edge.
          paddingTop: pt(34),
          paddingBottom: pt(26),
          marginHorizontal: L.pagePadX,
          flexDirection: 'row',
          alignItems: 'center',
          borderBottomWidth: 0.75,
          borderBottomColor: c.rule,
        },
    /** The timeline layout's accent edge along the top of the first page. */
    topStrip: { marginTop: -L.top, height: pt(8), backgroundColor: c.accent },
    topPhoto: { width: pt(88), height: pt(88), borderRadius: pt(44), objectFit: 'cover', objectPositionY: 0 },
    topMonogram: {
      width: pt(88),
      height: pt(88),
      borderRadius: pt(44),
      backgroundColor: banner ? c.accent : c.tint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    topMonogramText: { fontSize: pt(30), fontWeight: 700, lineHeight: 1, color: banner ? c.white : c.accentDeep },
    topText: { flex: 1, marginLeft: pt(24) },
    topName: { fontSize: pt(36), fontWeight: 700, lineHeight: 1.1, letterSpacing: -0.6, color: banner ? c.white : c.ink },
    topRole: { marginTop: pt(6), fontSize: pt(16), fontWeight: 600, lineHeight: 1.35, color: banner ? c.sidebarLabel : c.accent },
    /** Contact details and profiles as one line of text, with visible separators between items. */
    topContact: { marginTop: pt(8), fontSize: pt(12), lineHeight: 1.6, color: banner ? c.sidebarText : c.muted },
    topContactFirst: { marginTop: pt(10) },
    topSep: { color: banner ? c.sidebarMuted : c.muted },
    topLink: { color: banner ? c.sidebarLink : c.accentDeep, textDecoration: 'none' },
    topSummary: { marginTop: pt(22), fontSize: pt(13.5), lineHeight: 1.6, color: c.body },
    /** Skills and languages as labelled lines of text, which parsers read as one item list each. */
    details: banner
      ? { marginTop: pt(16), paddingVertical: pt(12), paddingHorizontal: pt(16), borderRadius: pt(8), backgroundColor: c.tint }
      : { marginTop: pt(14) },
    detailLine: { fontSize: pt(13), lineHeight: 1.55, color: c.body },
    detailLineSpaced: { marginTop: pt(4) },
    detailLabel: { fontWeight: 700, color: banner ? c.accentDeep : c.ink },
    /** Credentials in the main column: one per line, name then issuer and dates. */
    credentialRow: { marginTop: pt(8), fontSize: pt(13), lineHeight: 1.5, color: c.body },
    credentialRowFirst: { marginTop: 0 },
    credentialName: { fontWeight: 600, color: c.ink, textDecoration: 'none' },
    credentialMeta: { fontSize: pt(12), color: c.muted },
    credentialLink: { fontSize: pt(12), color: c.accent, textDecoration: 'none' },

    // --- footer ---------------------------------------------------------------
    footer: {
      position: 'absolute',
      bottom: L.footerBottom,
      left: footerLeft,
      right: footerRight,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    footerText: { fontSize: pt(10.5), color: c.muted },
    /** Last page only, in its own band below the footer row so the row never moves. */
    footerGenerated: {
      position: 'absolute',
      bottom: pt(14),
      left: footerLeft,
      right: footerRight,
      fontSize: 7,
      color: c.muted,
    },
  })
}

export type ModernStyles = ReturnType<typeof createModernStyles>

const stylesByKey = new Map<string, ModernStyles>()

/** The Modern stylesheet for a layout in a theme's colors, built once per pair. */
export function modernStylesFor(theme: PdfThemeId = DEFAULT_PDF_THEME, layout: PdfModernLayout = DEFAULT_PDF_LAYOUT): ModernStyles {
  const key = `${theme}:${layout}`
  let styles = stylesByKey.get(key)
  if (!styles) {
    styles = createModernStyles(MODERN_PALETTES[theme] ?? MODERN_PALETTES[DEFAULT_PDF_THEME], layout)
    stylesByKey.set(key, styles)
  }
  return styles
}
