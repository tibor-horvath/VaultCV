import { FlaskConical, RotateCcw } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import { DEMO_ACCESS_CODE, resetMockState } from '../lib/mockStore'

const linkClass =
  'vc-focusable rounded-sm font-medium underline underline-offset-4 decoration-current/40 hover:decoration-current'

/**
 * Demo build only: says the site is a sample, gives the access code, and links between the public
 * site and the admin. "Reset demo" drops every change this tab made.
 */
export function DemoBanner() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const inAdmin = pathname === '/admin' || pathname.startsWith('/admin/')

  return (
    <div role="region" aria-label={t('demoBannerLabel')} className="border-b border-line bg-accent-soft text-accent-soft-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          {t('demoBannerLabel')}
        </span>
        <span>{t('demoBannerText')}</span>
        {inAdmin ? null : (
          <span>
            {t('demoAccessCode').replace('{code}', '')}
            <code className="font-mono font-semibold">{DEMO_ACCESS_CODE}</code>
          </span>
        )}
        <span className="ms-auto flex items-center gap-4">
          {inAdmin ? (
            <Link to="/" className={linkClass}>
              {t('demoViewSite')}
            </Link>
          ) : (
            <Link to="/admin" className={linkClass}>
              {t('demoTryAdmin')}
            </Link>
          )}
          <button
            type="button"
            className={`${linkClass} inline-flex items-center gap-1`}
            onClick={() => {
              resetMockState()
              window.location.reload()
            }}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t('demoReset')}
          </button>
        </span>
      </div>
    </div>
  )
}
