import { Eye, EyeOff } from 'lucide-react'
import { useI18n } from '../../lib/i18n'

export function ToggleButton(props: { pressed: boolean; onClick: () => void; title?: string; label?: string; pressedLabel?: string; unpressedLabel?: string }) {
  const { t } = useI18n()
  const { pressed, onClick } = props
  const label = (props.label ?? '').trim()
  const pressedLabel = props.pressedLabel ?? t('adminPublic')
  const unpressedLabel = props.unpressedLabel ?? t('adminPrivate')
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      // Hidden is a normal, safe state in a privacy-first editor, so it reads as neutral rather than as an error.
      className={`vc-focusable inline-flex min-h-7 items-center gap-1 rounded-field px-2 py-1 text-[11px] font-medium transition-colors ${
        pressed
          ? 'bg-positive-soft text-positive-soft-ink hover:bg-positive-soft/80'
          : 'bg-surface-muted text-ink-muted hover:bg-surface-sunken hover:text-ink'
      }`}
      title={props.title ?? (pressed ? pressedLabel : unpressedLabel)}
    >
      {pressed ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {label ? <span className="text-ink-muted/80">{label}</span> : null}
      <span>{pressed ? pressedLabel : unpressedLabel}</span>
    </button>
  )
}

