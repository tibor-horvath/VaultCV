/**
 * The line at the foot of a PDF's last page: when it was generated, as a date in the CV's
 * language. Only the date: a tool name or project link there would read as part of the CV, to
 * people and to applicant tracking systems alike. `template` holds a `{date}` placeholder.
 */
export function buildPdfGeneratedOn(date: Date, locale: string, template: string): string {
  let formatted: string
  try {
    formatted = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
  } catch {
    formatted = new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date)
  }
  return template.replace('{date}', formatted)
}
