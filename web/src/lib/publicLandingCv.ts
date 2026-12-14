import type { CvData } from '../types/cv'

/**
 * Strips what the public (no access code) page never shows, even if it sits in the public JSON: contact details,
 * credential dates and education details. The public landing page and the editor's live preview both use this, so the
 * preview matches what visitors see.
 */
export function toPublicLandingCv(publicCv: Partial<CvData>): Partial<CvData> & { basics: CvData['basics'] } {
  const basics = publicCv.basics
    ? { ...publicCv.basics, email: undefined, mobile: undefined }
    : { name: '', headline: '' }
  return {
    ...publicCv,
    basics,
    links: publicCv.links ?? [],
    credentials: (publicCv.credentials ?? []).map((credential) => ({
      ...credential,
      dateEarned: undefined,
      dateExpires: undefined,
    })),
    education: (publicCv.education ?? []).map((entry) => ({
      ...entry,
      gpa: undefined,
      honors: undefined,
      thesisTitle: undefined,
      advisor: undefined,
    })),
  }
}
