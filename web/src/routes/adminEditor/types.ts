export type LocaleItem = { locale: string; label?: string }

export type PublicBasicsFlags = {
  name: boolean
  headline: boolean
  location: boolean
  summary: boolean
  photo: boolean
}

export type PublicSectionsFlags = {
  skills: boolean
  languages: boolean
  hobbiesInterests: boolean
  honorsAwards: boolean
}

export type LabeledUrl = { label: string; url: string }
export type LinkRow = LabeledUrl & { isPublic: boolean; _id: string }

export type CredentialRow = { issuer: string; label: string; url: string; isPublic: boolean; dateEarned?: string; dateExpires?: string; _id: string }

/** One role at a company, as the editor holds it. */
export type RoleRow = {
  _id: string
  role: string
  start: string
  end: string
  skills?: string[]
  highlights?: string[]
}

/** A company with its roles (newest first), as the editor holds it. */
export type ExperienceRow = {
  _id: string
  company: string
  links?: LabeledUrl[]
  location?: string
  roles: RoleRow[]
}

export type PublicRoleFlags = {
  role: boolean
  start: boolean
  end: boolean
  skills: boolean
  highlights: boolean
}

/** Which parts of a company are public; `roles` runs parallel to the row's roles. */
export type PublicExperienceFlags = {
  company: boolean
  links: boolean
  location: boolean
  roles: PublicRoleFlags[]
}

export type EducationRow = {
  _id: string
  school: string
  schoolUrl?: string
  degree?: string
  field?: string
  program?: string
  start?: string
  end?: string
  location?: string
  gpa?: string
  highlights?: string[]
}
export type PublicEducationFlags = {
  school: boolean
  schoolUrl: boolean
  degree: boolean
  field: boolean
  program: boolean
  start: boolean
  end: boolean
  location: boolean
  highlights: boolean
}

export type ProjectRow = { _id: string; name: string; description: string; tags?: string[]; links?: LabeledUrl[] }
export type PublicProjectFlags = { name: boolean; tags: boolean; description: boolean }

/** Projects › Open source choices, as edited (blank strings rather than undefined). */
export type OpenSourceDraft = {
  githubUser: string
  hidden: boolean
  repos: { name: string; nugetPackageId: string; description: string }[]
}

export type AwardRow = {
  _id: string
  title: string
  issuer?: string
  year?: string
}

