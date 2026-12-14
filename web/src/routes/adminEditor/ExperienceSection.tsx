import { ToggleButton } from './ToggleButton'
import { ConfirmButton } from './ConfirmButton'
import { ArrowDown, ArrowUp, BriefcaseBusiness, Globe, Link2, Plus, Trash2 } from 'lucide-react'
import type { ExperienceRow, LabeledUrl, PublicExperienceFlags, PublicRoleFlags, RoleRow } from './types'
import { IconSelect } from './IconSelect'
import { SiGithubIcon, SiGitlabIcon, SiLinkedinIcon } from '../../components/icons/SimpleBrandIcons'
import { StringListEditor } from './StringListEditor'
import { useI18n } from '../../lib/i18n'
import { useEffect, useState } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { SortableRow } from './SortableRow'
import { DragHandle } from './DragHandle'
import { EntrySummary } from './EntrySummary'
import { entryBodyClass, entryDetailsClass, entrySummaryClass, formatDateRange } from './entryCard'
import { ChipListEditor } from './ChipListEditor'
import { SectionTitle } from './SectionTitle'
import { PRIVATE_ROLE_FLAGS, countExperienceFlags, emptyCompany, emptyRole } from './experienceRows'
import { companySpan } from '../../lib/experience'

const EXPERIENCE_LINK_LABEL_OPTIONS = ['website', 'linkedin', 'github', 'gitlab'] as const
const CUSTOM_OPTION = '__custom__'

const inputClass = 'w-full rounded-field border border-line bg-surface px-3 py-2 text-sm'
const smallButtonClass =
  'inline-flex items-center gap-1 rounded-field border border-line px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40'
const removeButtonClass =
  'inline-flex items-center gap-1 rounded-field border border-red-300/70 px-2 py-1 text-[11px] font-medium text-critical-soft-ink hover:bg-critical-soft'

/** A labelled text field with its public switch, the building block of every experience field. */
function FlaggedField(props: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  pressed: boolean
  onToggle: () => void
  placeholder?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <label htmlFor={props.id} className="text-xs font-medium text-ink-muted">
          {props.label}
        </label>
        <ToggleButton pressed={props.pressed} onClick={props.onToggle} />
      </div>
      <input
        id={props.id}
        value={props.value}
        onChange={(ev) => props.onChange(ev.target.value)}
        className={inputClass}
        placeholder={props.placeholder ?? props.label}
      />
    </div>
  )
}

/** The company's links (website, LinkedIn…), edited once for all of its roles. */
function CompanyLinksEditor({ links, setLinks }: { links: LabeledUrl[]; setLinks: (next: LabeledUrl[]) => void }) {
  const { t } = useI18n()
  const options = [
    { value: '', label: t('adminSelectLinkLabel') },
    { value: 'website', label: t('website'), icon: <Globe className="h-3.5 w-3.5" /> },
    { value: 'linkedin', label: t('linkedIn'), icon: <SiLinkedinIcon className="h-3.5 w-3.5" /> },
    { value: 'github', label: t('adminLinkPresetGithub'), icon: <SiGithubIcon className="h-3.5 w-3.5" /> },
    { value: 'gitlab', label: t('adminLinkPresetGitlab'), icon: <SiGitlabIcon className="h-3.5 w-3.5" /> },
    { value: CUSTOM_OPTION, label: t('adminCustom') },
  ]
  const isPreset = (label: string) => EXPERIENCE_LINK_LABEL_OPTIONS.includes(label as (typeof EXPERIENCE_LINK_LABEL_OPTIONS)[number])
  const update = (linkIdx: number, patch: Partial<LabeledUrl>) =>
    setLinks(links.map((l, li) => (li === linkIdx ? { ...l, ...patch } : l)))

  return (
    <div className="space-y-2 rounded-field border border-line p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
          <Link2 className="h-3.5 w-3.5 shrink-0" /> {`${t('adminCompanyLinks')} (${t('adminOptional')})`}
        </div>
        <button type="button" onClick={() => setLinks([...links, { label: '', url: '' }])} className={smallButtonClass}>
          <Plus className="h-3.5 w-3.5 shrink-0" /> {t('adminAddLink')}
        </button>
      </div>
      <div className="space-y-2">
        {links.map((link, linkIdx) => {
          const selectValue = isPreset(link.label) ? link.label : CUSTOM_OPTION
          return (
            <div key={linkIdx} className="grid grid-cols-1 gap-2 rounded-field border border-line p-2 md:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-2">
                <IconSelect
                  value={selectValue}
                  onChange={(next) => {
                    if (next === CUSTOM_OPTION) update(linkIdx, { label: isPreset(link.label) ? '' : link.label })
                    else update(linkIdx, { label: next || '' })
                  }}
                  options={options}
                  placeholder={t('adminSelectLinkLabel')}
                  ariaLabel={t('adminExperienceLinkLabel')}
                />
                {selectValue === CUSTOM_OPTION ? (
                  <input
                    value={link.label}
                    onChange={(ev) => update(linkIdx, { label: ev.target.value })}
                    className={inputClass}
                    placeholder={t('adminCustomLabel')}
                  />
                ) : null}
              </div>
              <input value={link.url} onChange={(ev) => update(linkIdx, { url: ev.target.value })} className={inputClass} placeholder="https://..." />
              <ConfirmButton
                label={t('adminRemove')}
                icon={<Trash2 className="h-3.5 w-3.5" />}
                className={removeButtonClass}
                confirmTitle={t('adminRemoveCompanyLinkConfirmTitle')}
                confirmDescription={t('adminRemoveNestedLinkConfirmDescription')}
                confirmLabel={t('adminRemove')}
                onConfirm={() => setLinks(links.filter((_, li) => li !== linkIdx))}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** One role of a company: title, dates, skills and highlights, each with its public switch. */
function RoleEditor(props: {
  role: RoleRow
  flags: PublicRoleFlags
  index: number
  count: number
  setRole: (fn: (r: RoleRow) => RoleRow) => void
  setFlags: (fn: (f: PublicRoleFlags) => PublicRoleFlags) => void
  onMove: (delta: -1 | 1) => void
  onRemove: () => void
}) {
  const { t } = useI18n()
  const { role, flags, index, count, setRole, setFlags, onMove, onRemove } = props
  const toggle = (key: keyof PublicRoleFlags) => () => setFlags((f) => ({ ...f, [key]: !f[key] }))
  return (
    <li id={`experience-role-card-${role._id}`} className="space-y-3 rounded-field border border-line p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs font-semibold text-ink">
          {role.role.trim() || t('adminUntitled')}
          {formatDateRange(role.start, role.end) ? (
            <span className="font-normal text-ink-subtle">{` · ${formatDateRange(role.start, role.end)}`}</span>
          ) : null}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className={smallButtonClass} aria-label={t('adminMoveRoleUp')} title={t('adminMoveRoleUp')}>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            className={smallButtonClass}
            aria-label={t('adminMoveRoleDown')}
            title={t('adminMoveRoleDown')}
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {count > 1 ? (
            <ConfirmButton
              label={t('adminRemoveRole')}
              icon={<Trash2 className="h-3.5 w-3.5" />}
              className={removeButtonClass}
              confirmTitle={t('adminRemoveRoleConfirmTitle')}
              confirmDescription={t('adminRemoveRoleConfirmDescription')}
              confirmLabel={t('adminRemove')}
              onConfirm={onRemove}
            />
          ) : null}
        </div>
      </div>

      <div className="space-y-2 md:grid md:grid-cols-3 md:gap-3 md:space-y-0">
        <FlaggedField
          id={`experience-role-${role._id}`}
          label={t('adminRole')}
          value={role.role}
          onChange={(v) => setRole((r) => ({ ...r, role: v }))}
          pressed={flags.role}
          onToggle={toggle('role')}
        />
        <FlaggedField
          id={`experience-start-${role._id}`}
          label={t('adminStart')}
          value={role.start}
          onChange={(v) => setRole((r) => ({ ...r, start: v }))}
          pressed={flags.start}
          onToggle={toggle('start')}
        />
        <FlaggedField
          id={`experience-end-${role._id}`}
          label={t('adminEnd')}
          value={role.end}
          onChange={(v) => setRole((r) => ({ ...r, end: v }))}
          pressed={flags.end}
          onToggle={toggle('end')}
        />
      </div>

      <div className="grid grid-cols-[1fr_auto] items-start gap-2">
        <ChipListEditor items={role.skills ?? []} onChange={(items) => setRole((r) => ({ ...r, skills: items }))} placeholder={t('adminAddSkill')} />
        <div className="pt-5">
          <ToggleButton pressed={flags.skills} onClick={toggle('skills')} />
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] items-start gap-2">
        <StringListEditor
          label={t('adminHighlights')}
          items={role.highlights ?? []}
          setItems={(items) => setRole((r) => ({ ...r, highlights: items }))}
          placeholder={t('adminAddHighlight')}
          multilineItems
        />
        <div className="pt-5">
          <ToggleButton pressed={flags.highlights} onClick={toggle('highlights')} />
        </div>
      </div>
    </li>
  )
}

export function ExperienceSection(props: {
  experience: ExperienceRow[]
  setExperience: (updater: (cur: ExperienceRow[]) => ExperienceRow[]) => void
  publicExperience: PublicExperienceFlags[]
  setPublicExperience: (updater: (cur: PublicExperienceFlags[]) => PublicExperienceFlags[]) => void
  isMobile: boolean
  rowErrors?: string[]
}) {
  const { t } = useI18n()
  const { experience, setExperience, publicExperience, setPublicExperience, rowErrors } = props

  /** The field to focus after an add, once React has rendered it. */
  const [focusAfterAdd, setFocusAfterAdd] = useState<{ companyId: string; inputId: string } | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  )

  const setRow = (idx: number, fn: (row: ExperienceRow) => ExperienceRow) =>
    setExperience((cur) => cur.map((x, i) => (i === idx ? fn(x) : x)))
  const setFlags = (idx: number, fn: (flags: PublicExperienceFlags) => PublicExperienceFlags) =>
    setPublicExperience((cur) => cur.map((x, i) => (i === idx ? fn(x) : x)))

  function addCompany() {
    const { row, flags } = emptyCompany()
    setExperience((cur) => [...cur, row])
    setPublicExperience((cur) => [...cur, flags])
    setFocusAfterAdd({ companyId: row._id, inputId: `experience-company-${row._id}` })
  }

  /** A new role goes first: roles run newest first, and a new one is usually the latest. */
  function addRole(idx: number) {
    const role = emptyRole()
    setRow(idx, (row) => ({ ...row, roles: [role, ...row.roles] }))
    setFlags(idx, (f) => ({ ...f, roles: [{ ...PRIVATE_ROLE_FLAGS }, ...f.roles] }))
    const companyId = experience[idx]?._id
    if (companyId) setFocusAfterAdd({ companyId, inputId: `experience-role-${role._id}` })
  }

  function moveRole(idx: number, ri: number, delta: -1 | 1) {
    const to = ri + delta
    setRow(idx, (row) => (to < 0 || to >= row.roles.length ? row : { ...row, roles: arrayMove(row.roles, ri, to) }))
    setFlags(idx, (f) => (to < 0 || to >= f.roles.length ? f : { ...f, roles: arrayMove(f.roles, ri, to) }))
  }

  function removeRole(idx: number, ri: number) {
    setRow(idx, (row) => ({ ...row, roles: row.roles.filter((_, i) => i !== ri) }))
    setFlags(idx, (f) => ({ ...f, roles: f.roles.filter((_, i) => i !== ri) }))
  }

  useEffect(() => {
    if (!focusAfterAdd) return
    const { companyId, inputId } = focusAfterAdd
    const details = document.getElementById(`experience-details-${companyId}`) as HTMLDetailsElement | null
    if (details) details.open = true
    const input = document.getElementById(inputId) as HTMLInputElement | null
    ;(input ?? document.getElementById(`experience-row-${companyId}`))?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    input?.focus()
    setFocusAfterAdd(null)
  }, [focusAfterAdd])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = experience.findIndex((e) => e._id === active.id)
    const newIdx = experience.findIndex((e) => e._id === over.id)
    if (oldIdx === -1 || newIdx === -1) return
    setExperience(() => arrayMove(experience, oldIdx, newIdx))
    setPublicExperience(() => arrayMove(publicExperience, oldIdx, newIdx))
  }

  return (
    <section className="space-y-4 rounded-card border border-line bg-surface p-5">
      <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b border-line bg-surface px-5 py-2 backdrop-blur md:static md:mx-0 md:border-b-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-0">
        <SectionTitle icon={<BriefcaseBusiness className="h-4 w-4 shrink-0" />}>{t('experience')}</SectionTitle>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addCompany}
            className="inline-flex items-center gap-1 rounded-field border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" /> {t('adminAdd')}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={experience.map((e) => e._id)} strategy={verticalListSortingStrategy}>
            {experience.map((e, idx) => {
              const flags = publicExperience[idx] ?? { company: false, links: false, location: false, roles: [] }
              const span = companySpan(e.roles.map((r) => ({ ...r, highlights: r.highlights ?? [] })))
              const firstRole = e.roles[0]?.role.trim() ?? ''
              const subtitle =
                e.roles.length > 1
                  ? [t('adminRoleCount').replace('{count}', String(e.roles.length)), formatDateRange(span.start, span.end)]
                  : [e.company && firstRole ? firstRole : '', formatDateRange(span.start, span.end)]
              return (
                <SortableRow key={e._id} id={e._id}>
                  <div id={`experience-row-${e._id}`} className="group flex items-start gap-1">
                    <DragHandle className="mt-5" />
                    <details id={`experience-details-${e._id}`} name="experience-entries" className={entryDetailsClass}>
                      <summary className={entrySummaryClass}>
                        <EntrySummary
                          title={e.company || firstRole}
                          subtitle={subtitle.filter(Boolean).join(' · ')}
                          {...countExperienceFlags(flags)}
                          error={rowErrors?.[idx]}
                        />
                      </summary>
                      <div className={entryBodyClass}>
                        <div className="flex justify-end">
                          <ConfirmButton
                            label={t('adminRemoveExperience')}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                            className={removeButtonClass}
                            confirmTitle={t('adminRemoveExperienceConfirmTitle')}
                            confirmDescription={t('adminRemoveEntryConfirmDescription')}
                            confirmLabel={t('adminRemove')}
                            onConfirm={() => {
                              setExperience((cur) => cur.filter((_, i) => i !== idx))
                              setPublicExperience((cur) => cur.filter((_, i) => i !== idx))
                            }}
                          />
                        </div>
                        {rowErrors?.[idx] ? <div className="text-[11px] text-critical-soft-ink">{rowErrors[idx]}</div> : null}

                        <div className="space-y-2 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
                          <FlaggedField
                            id={`experience-company-${e._id}`}
                            label={t('adminCompany')}
                            value={e.company}
                            onChange={(v) => setRow(idx, (x) => ({ ...x, company: v }))}
                            pressed={flags.company}
                            onToggle={() => setFlags(idx, (f) => ({ ...f, company: !f.company }))}
                          />
                          <FlaggedField
                            id={`experience-location-${e._id}`}
                            label={`${t('location')} (${t('adminOptional')})`}
                            value={e.location ?? ''}
                            onChange={(v) => setRow(idx, (x) => ({ ...x, location: v || undefined }))}
                            pressed={flags.location}
                            onToggle={() => setFlags(idx, (f) => ({ ...f, location: !f.location }))}
                            placeholder={t('location')}
                          />
                        </div>

                        <div className="grid grid-cols-[1fr_auto] items-start gap-2">
                          <CompanyLinksEditor links={e.links ?? []} setLinks={(links) => setRow(idx, (x) => ({ ...x, links }))} />
                          <div className="pt-5">
                            <ToggleButton pressed={flags.links} onClick={() => setFlags(idx, (f) => ({ ...f, links: !f.links }))} />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-ink-muted">{t('adminRoles')}</p>
                            <button type="button" onClick={() => addRole(idx)} className={smallButtonClass}>
                              <Plus className="h-3.5 w-3.5 shrink-0" /> {t('adminAddRole')}
                            </button>
                          </div>
                          <p className="text-[11px] text-ink-subtle">{t('adminRolesHint')}</p>
                          <ol className="space-y-3">
                            {e.roles.map((role, ri) => (
                              <RoleEditor
                                key={role._id}
                                role={role}
                                flags={flags.roles[ri] ?? PRIVATE_ROLE_FLAGS}
                                index={ri}
                                count={e.roles.length}
                                setRole={(fn) => setRow(idx, (x) => ({ ...x, roles: x.roles.map((r, i) => (i === ri ? fn(r) : r)) }))}
                                setFlags={(fn) =>
                                  setFlags(idx, (f) => ({
                                    ...f,
                                    roles: f.roles.map((rf, i) => (i === ri ? fn(rf) : rf)),
                                  }))
                                }
                                onMove={(delta) => moveRole(idx, ri, delta)}
                                onRemove={() => removeRole(idx, ri)}
                              />
                            ))}
                          </ol>
                        </div>
                      </div>
                    </details>
                  </div>
                </SortableRow>
              )
            })}
          </SortableContext>
        </DndContext>
      </div>
    </section>
  )
}
