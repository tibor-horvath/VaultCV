import { ToggleButton } from './ToggleButton'
import { ConfirmButton } from './ConfirmButton'
import { GraduationCap, Plus, Trash2 } from 'lucide-react'
import type { EducationRow, PublicEducationFlags } from './types'
import { StringListEditor } from './StringListEditor'
import { useI18n } from '../../lib/i18n'
import { useEffect, useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { SortableRow } from './SortableRow'
import { DragHandle } from './DragHandle'
import { EntrySummary } from './EntrySummary'
import { countPublicFlags, entryBodyClass, entryDetailsClass, entrySummaryClass, formatDateRange } from './entryCard'
import { SectionTitle } from './SectionTitle'

export function EducationSection(props: {
  education: EducationRow[]
  setEducation: (updater: (cur: EducationRow[]) => EducationRow[]) => void
  publicEducation: PublicEducationFlags[]
  setPublicEducation: (updater: (cur: PublicEducationFlags[]) => PublicEducationFlags[]) => void
  isMobile: boolean
  rowErrors?: string[]
}) {
  const { t } = useI18n()
  const { education, setEducation, publicEducation, setPublicEducation, rowErrors } = props

  const [lastAddedId, setLastAddedId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  )

  function addEducationRow() {
    const newId = crypto.randomUUID()
    setEducation((cur) => [...cur, { school: '', program: '', highlights: [], _id: newId }])
    setPublicEducation((cur) => [
      ...cur,
      {
        school: false,
        schoolUrl: false,
        degree: false,
        field: false,
        program: false,
        start: false,
        end: false,
        location: false,
        highlights: false,
      },
    ])
    setLastAddedId(newId)
  }

  useEffect(() => {
    if (!lastAddedId) return
    const details = document.getElementById(`education-details-${lastAddedId}`) as HTMLDetailsElement | null
    if (details) details.open = true

    document.getElementById(`education-row-${lastAddedId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    ;(document.getElementById(`education-school-${lastAddedId}`) as HTMLInputElement | null)?.focus()
    setLastAddedId(null)
  }, [lastAddedId])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = education.findIndex((e) => e._id === active.id)
    const newIdx = education.findIndex((e) => e._id === over.id)
    if (oldIdx === -1 || newIdx === -1) return
    setEducation(() => arrayMove(education, oldIdx, newIdx))
    setPublicEducation(() => arrayMove(publicEducation, oldIdx, newIdx))
  }
  return (
    <section className="space-y-4 rounded-card border border-line bg-surface p-5">
      <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b border-line bg-surface px-5 py-2 backdrop-blur md:static md:mx-0 md:border-b-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-0">
        <SectionTitle icon={<GraduationCap className="h-4 w-4 shrink-0" />}>{t('education')}</SectionTitle>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addEducationRow}
            className="inline-flex items-center gap-1 rounded-field border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" /> {t('adminAdd')}
          </button>
        </div>
      </div>
      <div className="space-y-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={education.map((e) => e._id)} strategy={verticalListSortingStrategy}>
        {education.map((e, idx) => (
          <SortableRow key={e._id} id={e._id}>
          <div id={`education-row-${e._id}`} className="group flex items-start gap-1">
            <DragHandle className="mt-5" />
            <details
              id={`education-details-${e._id}`}
              name="education-entries"
              className={entryDetailsClass}
            >
            <summary className={entrySummaryClass}>
              <EntrySummary
                title={e.school || e.program || ''}
                subtitle={[e.degree || e.field || '', formatDateRange(e.start, e.end)].filter(Boolean).join(' · ')}
                {...countPublicFlags(publicEducation[idx])}
                error={rowErrors?.[idx]}
              />
            </summary>
            <div className={entryBodyClass}>
              <div className="flex justify-end">
                <ConfirmButton
                  label={t('adminRemoveEducation')}
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  className="inline-flex items-center gap-1 rounded-field border border-red-300/70 px-2 py-1 text-[11px] font-medium text-critical-soft-ink hover:bg-critical-soft"
                  confirmTitle={t('adminRemoveEducationConfirmTitle')}
                  confirmDescription={t('adminRemoveEntryConfirmDescription')}
                  confirmLabel={t('adminRemove')}
                  onConfirm={() => {
                    setEducation((cur) => cur.filter((_, i) => i !== idx))
                    setPublicEducation((cur) => cur.filter((_, i) => i !== idx))
                  }}
                />
              </div>
              {rowErrors?.[idx] ? <div className="text-[11px] text-critical-soft-ink">{rowErrors[idx]}</div> : null}
              <div className="space-y-2 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-school-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {t('adminSchool')}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.school)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, school: !x.school } : x)))}
                    />
                  </div>
                    <input
                      id={`education-school-${e._id}`}
                      value={e.school}
                      onChange={(ev) => setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, school: ev.target.value } : x)))}
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder={t('adminSchool')}
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-schoolUrl-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('adminSchoolUrl')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.schoolUrl)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, schoolUrl: !x.schoolUrl } : x)))}
                    />
                  </div>
                    <input
                      id={`education-schoolUrl-${e._id}`}
                      value={e.schoolUrl ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, schoolUrl: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder="https://school.example"
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-degree-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('adminDegree')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.degree)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, degree: !x.degree } : x)))}
                    />
                  </div>
                    <input
                      id={`education-degree-${e._id}`}
                      value={e.degree ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, degree: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder={t('adminDegreePlaceholder')}
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-field-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('focus')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.field)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, field: !x.field } : x)))}
                    />
                  </div>
                    <input
                      id={`education-field-${e._id}`}
                      value={e.field ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, field: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder={t('adminFieldPlaceholder')}
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-program-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('adminProgram')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.program)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, program: !x.program } : x)))}
                    />
                  </div>
                    <input
                      id={`education-program-${e._id}`}
                      value={e.program ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, program: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder={t('adminProgram')}
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-location-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('location')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.location)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, location: !x.location } : x)))}
                    />
                  </div>
                    <input
                      id={`education-location-${e._id}`}
                      value={e.location ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, location: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder={t('adminLocationPlaceholder')}
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-start-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('adminStart')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.start)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, start: !x.start } : x)))}
                    />
                  </div>
                    <input
                      id={`education-start-${e._id}`}
                      value={e.start ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, start: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder="2020-09"
                    />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex min-h-7 items-center justify-between gap-2">
                    <label htmlFor={`education-end-${e._id}`} className="text-xs font-medium text-ink-muted">
                      {`${t('adminEnd')} (${t('adminOptional')})`}
                    </label>
                    <ToggleButton
                      pressed={Boolean(publicEducation[idx]?.end)}
                      onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, end: !x.end } : x)))}
                    />
                  </div>
                    <input
                      id={`education-end-${e._id}`}
                      value={e.end ?? ''}
                      onChange={(ev) =>
                        setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, end: ev.target.value || undefined } : x)))
                      }
                      className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                      placeholder="2024-06"
                    />
                </div>

                <label className="flex w-full flex-col gap-1 text-xs font-medium text-ink-muted">
                  {`${t('adminGpa')} (${t('adminOptional')})`}
                  <input
                    value={e.gpa ?? ''}
                    onChange={(ev) => setEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, gpa: ev.target.value || undefined } : x)))}
                    className="w-full rounded-field border border-line bg-surface px-3 py-2 text-sm"
                    placeholder="3.9/4.0"
                  />
                </label>
              </div>

              <div className="grid grid-cols-[1fr_auto] items-start gap-2">
                <div>
                  <StringListEditor
                    label={t('adminHighlights')}
                    items={e.highlights ?? []}
                    setItems={(items) =>
                      setEducation((cur) =>
                        cur.map((x, i) => (i === idx ? { ...x, highlights: items } : x)),
                      )
                    }
                    placeholder={t('adminAddHighlight')}
                    multilineItems
                  />
                </div>
                <div className="pt-5">
                  <ToggleButton
                    pressed={Boolean(publicEducation[idx]?.highlights)}
                    onClick={() => setPublicEducation((cur) => cur.map((x, i) => (i === idx ? { ...x, highlights: !x.highlights } : x)))}
                  />
                </div>
              </div>
            </div>
          </details>
          </div>
          </SortableRow>
        ))}
          </SortableContext>
        </DndContext>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={addEducationRow}
          className="inline-flex items-center gap-1 rounded-field border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" /> {t('adminAdd')}
        </button>
      </div>
    </section>
  )
}

