import { useEffect, useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Lock } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import type { SectionKey } from '../../lib/sectionOrder'
import type { MessageKey } from '../../i18n/messages/en'

const SECTION_LABEL_KEYS: Record<SectionKey, MessageKey> = {
  credentials: 'credentials',
  skillsLanguages: 'adminSkillsAndLanguages',
  experience: 'experience',
  projects: 'projects',
  education: 'education',
  hobbiesInterests: 'adminHobbiesAndInterests',
  honorsAwards: 'adminHonorsAndAwards',
}

/** What the rail shows beside a section's name: how many items it holds, how many need fixing, whether it's hidden. */
export type SectionStatus = { count?: number; errors?: number; hidden?: boolean }

type RailKey = SectionKey | 'basics'

function scrollToSection(key: RailKey) {
  // Wait a frame so a section that was just expanded has its full height before we scroll to it.
  window.requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-section="${key}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

/** Tracks which section is nearest the top of the viewport, so the rail can mark where the user is. */
function useActiveSection(keys: RailKey[]) {
  const [active, setActive] = useState<RailKey>('basics')
  const keySignature = keys.join(',')
  useEffect(() => {
    // The current section is the last one whose top has scrolled past a line just under the top bar.
    const line = 140
    let frame = 0
    const update = () => {
      frame = 0
      let current: RailKey | null = null
      for (const key of keySignature.split(',') as RailKey[]) {
        const el = document.querySelector(`[data-section="${key}"]`)
        if (el && el.getBoundingClientRect().top <= line) current = key
      }
      setActive(current ?? 'basics')
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [keySignature])
  return active
}

function StatusBadges({ status }: { status?: SectionStatus }) {
  const { t } = useI18n()
  if (!status) return null
  const errors = status.errors ?? 0
  return (
    <>
      {errors > 0 ? (
        <span
          className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-critical-soft px-1.5 text-[10px] font-bold text-critical-soft-ink"
          title={t('adminSectionIssues').replace('{count}', String(errors))}
        >
          {errors}
          <span className="sr-only"> {t('adminSectionIssues').replace('{count}', String(errors))}</span>
        </span>
      ) : null}
      {status.hidden ? <span className="text-[10px] font-medium text-ink-subtle">{t('adminLocaleHidden')}</span> : null}
      {status.count ? <span className="text-[11px] tabular-nums text-ink-subtle">{status.count}</span> : null}
    </>
  )
}

function railItemClass(active: boolean) {
  return [
    'flex min-h-9 flex-1 items-center gap-2 rounded-field px-2 text-left text-xs transition-colors',
    active ? 'bg-accent-soft font-semibold text-accent-soft-ink' : 'font-medium text-ink-muted hover:bg-surface-muted hover:text-ink',
  ].join(' ')
}

function SortableSidebarItem({
  sectionKey,
  label,
  status,
  active,
  onSelect,
}: {
  sectionKey: SectionKey
  label: string
  status?: SectionStatus
  active: boolean
  onSelect?: (key: RailKey) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sectionKey })
  const { t } = useI18n()
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={['group flex items-center gap-0.5', isDragging ? 'opacity-50 shadow-raised' : ''].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        aria-label={t('adminDragToReorder')}
        {...attributes}
        {...listeners}
        className="flex h-9 w-5 shrink-0 cursor-grab items-center justify-center text-ink-subtle opacity-40 transition-opacity focus:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        aria-current={active ? 'location' : undefined}
        onClick={() => {
          onSelect?.(sectionKey)
          scrollToSection(sectionKey)
        }}
        className={railItemClass(active)}
      >
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <StatusBadges status={status} />
      </button>
    </div>
  )
}

export function SectionOrderSidebar({
  sectionOrder,
  setSectionOrder,
  status,
  onSelect,
}: {
  sectionOrder: SectionKey[]
  setSectionOrder: (order: SectionKey[]) => void
  status?: Partial<Record<RailKey, SectionStatus>>
  /** Called when the user picks a section in the rail, before scrolling to it (the page uses it to expand it). */
  onSelect?: (key: RailKey) => void
}) {
  const { t } = useI18n()
  const active = useActiveSection(['basics', ...sectionOrder])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active: dragged, over } = event
    if (!over || dragged.id === over.id) return
    const oldIdx = sectionOrder.indexOf(dragged.id as SectionKey)
    const newIdx = sectionOrder.indexOf(over.id as SectionKey)
    if (oldIdx === -1 || newIdx === -1) return
    setSectionOrder(arrayMove(sectionOrder, oldIdx, newIdx))
  }

  return (
    <nav
      aria-label={t('adminSections')}
      className="sticky top-20 hidden w-52 shrink-0 flex-col rounded-card border border-line bg-surface px-2 py-3 lg:flex"
    >
      <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">{t('adminSections')}</div>
      {/* Basics always comes first on the CV, so it can be visited but not moved. */}
      <div className="flex items-center gap-0.5">
        <span className="flex h-9 w-5 shrink-0 items-center justify-center text-ink-subtle" title={t('adminSectionOrder')}>
          <Lock className="h-3 w-3" aria-hidden="true" />
        </span>
        <button
          type="button"
          aria-current={active === 'basics' ? 'location' : undefined}
          onClick={() => {
            onSelect?.('basics')
            scrollToSection('basics')
          }}
          className={railItemClass(active === 'basics')}
        >
          <span className="min-w-0 flex-1 truncate">{t('adminBasics')}</span>
          <StatusBadges status={status?.basics} />
        </button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sectionOrder} strategy={verticalListSortingStrategy}>
          {sectionOrder.map((key) => (
            <SortableSidebarItem
              key={key}
              sectionKey={key}
              label={t(SECTION_LABEL_KEYS[key])}
              status={status?.[key]}
              active={active === key}
              onSelect={onSelect}
            />
          ))}
        </SortableContext>
      </DndContext>
    </nav>
  )
}
