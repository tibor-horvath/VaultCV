import { cn } from '../ui/cn'
import { DEFAULT_PDF_LAYOUT, DEFAULT_PDF_THEME, MODERN_PALETTES, type PdfModernLayout, type PdfThemeId } from '../../lib/pdfThemes'

/**
 * Miniature of the Modern PDF in a theme's colors and one of its layouts. It depicts paper, so it
 * keeps paper colors in dark mode. Drawn at phone size; larger uses scale it up rather than redraw it.
 */
export function ModernPdfThumb({ theme = DEFAULT_PDF_THEME, layout = DEFAULT_PDF_LAYOUT }: { theme?: PdfThemeId; layout?: PdfModernLayout }) {
  const p = MODERN_PALETTES[theme]
  if (layout !== 'sidebar') {
    const banner = layout === 'banner'
    return (
      <span className="flex h-[84px] w-16 shrink-0 flex-col overflow-hidden rounded-md border border-[#D5D8E6] bg-white" aria-hidden="true">
        {banner ? null : <span className="h-[3px]" style={{ backgroundColor: p.accent }} />}
        <span
          className={cn('flex items-center gap-1 px-1.5', banner ? 'h-[18px]' : 'mx-1.5 h-4 border-b border-[#E4E6F0] px-0')}
          style={banner ? { backgroundColor: p.sidebar } : undefined}
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: banner ? p.accent : p.tint }} />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="h-1 w-[22px]" style={{ backgroundColor: banner ? '#FFFFFF' : p.ink }} />
            <span className="h-0.5 w-4" style={{ backgroundColor: banner ? p.sidebarLabel : p.accent }} />
          </span>
        </span>
        <span className="flex flex-1 flex-col gap-1 px-1.5 py-1.5">
          <span className="h-[7px] rounded-sm" style={{ backgroundColor: banner ? p.tint : '#EEF0F5' }} />
          <span className={cn('flex flex-col gap-1', banner ? '' : 'ml-0.5 border-l pl-1')} style={banner ? undefined : { borderColor: p.tint }}>
            <span className="h-0.5 w-3" style={{ backgroundColor: p.accent }} />
            <span className="h-0.5 bg-[#D5D8E6]" />
            <span className="h-0.5 w-[34px] bg-[#D5D8E6]" />
            <span className="mt-0.5 h-0.5 w-2.5" style={{ backgroundColor: p.accent }} />
            <span className="h-0.5 bg-[#D5D8E6]" />
          </span>
        </span>
      </span>
    )
  }
  return (
    <span className="flex h-[84px] w-16 shrink-0 overflow-hidden rounded-md border border-[#D5D8E6] bg-white" aria-hidden="true">
      <span className="flex w-[21px] flex-col items-center gap-1 pt-[7px]" style={{ backgroundColor: p.sidebar }}>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.accent }} />
        <span className="h-0.5 w-[13px]" style={{ backgroundColor: p.sidebarMuted, opacity: 0.6 }} />
        <span className="h-0.5 w-[13px]" style={{ backgroundColor: p.sidebarMuted, opacity: 0.6 }} />
        <span className="h-0.5 w-[13px]" style={{ backgroundColor: p.sidebarMuted, opacity: 0.6 }} />
      </span>
      <span className="flex flex-1 flex-col gap-1 px-1.5 py-2">
        <span className="h-1 w-[26px]" style={{ backgroundColor: p.ink }} />
        <span className="h-0.5 w-[18px]" style={{ backgroundColor: p.accent }} />
        <span className="mt-1 h-0.5 bg-[#D5D8E6]" />
        <span className="h-0.5 bg-[#D5D8E6]" />
        <span className="h-0.5 w-[22px] bg-[#D5D8E6]" />
        <span className="mt-1 h-2.5 rounded-sm" style={{ backgroundColor: p.tint }} />
      </span>
    </span>
  )
}

/** Miniature of the Print layout. Paper colors in dark mode too. */
export function PrintPdfThumb() {
  return (
    <span className="flex h-[84px] w-16 shrink-0 flex-col gap-1 rounded-md border border-[#D5D8E6] bg-white px-[7px] py-2" aria-hidden="true">
      <span className="flex items-center gap-1">
        <span className="h-[9px] w-[9px] bg-[#D4D4D4]" />
        <span className="h-1 w-6 bg-[#111111]" />
      </span>
      <span className="mt-[3px] h-px bg-[#D4D4D4]" />
      {[true, false, true, false].map((labelled, i) => (
        <span key={i} className={cn('flex gap-1', i === 2 && 'mt-[3px]')}>
          <span className={cn('h-0.5 w-3', labelled && 'bg-[#1F4A7A]')} />
          <span className="h-0.5 flex-1 bg-[#9A9A9A]" />
        </span>
      ))}
    </span>
  )
}
