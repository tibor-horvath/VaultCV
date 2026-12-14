import { cn } from '../ui/cn'
import { DEFAULT_PDF_THEME, MODERN_PALETTES, type PdfThemeId } from '../../lib/pdfThemes'

/**
 * Miniature of the Modern PDF in a theme's colors. It depicts paper, so it keeps paper colors in
 * dark mode. Drawn at phone size; larger uses scale it up rather than redraw it.
 */
export function ModernPdfThumb({ theme = DEFAULT_PDF_THEME }: { theme?: PdfThemeId }) {
  const p = MODERN_PALETTES[theme]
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
