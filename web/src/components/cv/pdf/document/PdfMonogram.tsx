import type { ComponentProps } from 'react'
import { Path, Svg, Text, View } from '@react-pdf/renderer'
import type { MonogramGlyphs } from '../../../../lib/pdf/monogram'

type Style = ComponentProps<typeof View>['style']

/**
 * The photo-less placeholder. The initials are drawn as outlines when they were resolved, so PDF
 * text extraction (and with it applicant tracking systems) never reads them as the first words of
 * the CV; plain text is only the fallback.
 */
export function PdfMonogram({
  initials,
  glyphs,
  boxStyle,
  textStyle,
  fontSize,
  color,
}: {
  initials: string
  glyphs: MonogramGlyphs | undefined
  boxStyle: Style
  textStyle: Style
  fontSize: number
  color: string
}) {
  if (!glyphs) {
    return (
      <View style={boxStyle}>
        <Text style={textStyle}>{initials}</Text>
      </View>
    )
  }
  const scale = fontSize / glyphs.unitsPerEm
  return (
    <View style={boxStyle}>
      <Svg viewBox={`${glyphs.x} ${glyphs.y} ${glyphs.width} ${glyphs.height}`} style={{ width: glyphs.width * scale, height: glyphs.height * scale }}>
        <Path d={glyphs.d} fill={color} />
      </Svg>
    </View>
  )
}
