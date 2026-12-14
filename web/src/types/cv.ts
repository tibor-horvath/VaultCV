export type CvBasics = {
  name: string
  headline: string
  email?: string
  mobile?: string
  // Direct URL to profile photo (e.g. Azure Blob URL with SAS query).
  photoUrl?: string
  photoAlt?: string
  location?: string
  summary?: string
}

export type CvLink = {
  label: string
  url: string
}

export type CvCredentialIssuer = 'microsoft' | 'aws' | 'google' | 'cncf' | 'school' | 'language' | 'other'

export type CvCredential = {
  issuer: CvCredentialIssuer
  label: string
  url?: string
  /**
   * When the certificate/credential was earned (e.g. "2024", "2024-05").
   * Optional when the source payload omits earned dates.
   */
  dateEarned?: string
  /**
   * When the credential expires / needs renewal (e.g. "2026", "2026-11").
   * Optional; if omitted, the UI won't show expiration info.
   */
  dateExpires?: string
}

/** One role at a company: a title with its own dates, highlights and skills. */
export type CvRole = {
  /** Stable key for list rendering; optional when composite fields uniquely identify the role. */
  id?: string
  role: string
  start: string
  end?: string
  skills?: string[]
  highlights: string[]
}

/**
 * A stint at one company: the company's details once, then its roles, newest first. A promotion or
 * a move to another project is another role here; leaving and coming back is another entry.
 *
 * Older CVs stored one flat entry per role (`company`, `role`, `start`… side by side); they are
 * still read, see `normalizeExperience`.
 */
export type CvExperience = {
  /** Stable key for list rendering; optional when composite fields uniquely identify the entry. */
  id?: string
  company: string
  links?: CvLink[]
  location?: string
  roles: CvRole[]
}

export type CvProject = {
  name: string
  description: string
  links?: CvLink[]
  tags?: string[]
}

/** One repository the owner picked for the Projects section's Open source group. */
export type CvOpenSourceRepoChoice = {
  /** Repository name under `githubUser`, e.g. `RapidRepo`. */
  name: string
  /** Shows a NuGet link to this package when set. */
  nugetPackageId?: string
  /** Replaces GitHub's description in this profile's language. */
  description?: string
}

/**
 * The owner's choices, stored in the private profile. `/api/cv` turns them into `openSourceRepos`
 * from GitHub's current data, so this never reaches a viewer.
 */
export type CvOpenSourceConfig = {
  githubUser: string
  /** Hides the group without forgetting the choices. */
  hidden?: boolean
  repos: CvOpenSourceRepoChoice[]
}

export type CvRepoLanguage = { name: string; percent: number }

/** A public GitHub repository as `/api/cv` serves it, refreshed from GitHub on the server. */
export type CvOpenSourceRepo = {
  owner: string
  name: string
  url: string
  description?: string
  topics: string[]
  languages: CvRepoLanguage[]
  /** SPDX id, e.g. MIT. */
  license?: string
  /** ISO 8601: when the repository was created. */
  createdAt?: string
  nugetUrl?: string
}

export type CvEducation = {
  /** Stable key for list rendering; optional when composite fields uniquely identify the row. */
  id?: string
  school: string
  /** Institution website (e.g. department or university homepage). */
  schoolUrl?: string
  /** Short degree label, e.g. BSc, MSc, PhD. */
  degree?: string
  /** Field or major, e.g. Computer Science. */
  field?: string
  program: string
  start?: string
  end?: string
  location?: string
  /** Grade as free text, e.g. 3.8/4.0 or First Class Honours. */
  gpa?: string
  /** Distinctions, e.g. summa cum laude. */
  honors?: string
  /** Graduate research title, if relevant. */
  thesisTitle?: string
  advisor?: string
  highlights?: string[]
}

export type CvAward = {
  /** Stable key for list rendering. */
  id?: string
  title: string
  issuer?: string
  year?: string
}

export type CvData = {
  locale?: string
  basics: CvBasics
  links?: CvLink[]
  credentials?: CvCredential[]
  skills?: string[]
  languages?: string[]
  experience?: CvExperience[]
  projects?: CvProject[]
  /** Owner's repo choices (private profile only; replaced by `openSourceRepos` when served). */
  openSource?: CvOpenSourceConfig
  /** Projects › Open source: current GitHub data for the chosen repositories. */
  openSourceRepos?: CvOpenSourceRepo[]
  education?: CvEducation[]
  /** Optional chip list for a Hobbies & interests section. */
  hobbiesInterests?: string[]
  /** Standalone honors and awards (distinct from per-degree `education.honors`). */
  awards?: CvAward[]
  /**
   * Ordered list of section keys controlling rendering order on the CV views.
   * When absent the canonical default order is used (backwards compatible).
   * Valid keys: 'credentials' | 'skillsLanguages' | 'experience' | 'projects' | 'education' | 'hobbiesInterests' | 'honorsAwards'
   */
  sectionOrder?: string[]
}

