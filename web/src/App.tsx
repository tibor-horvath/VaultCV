import { Suspense, lazy } from 'react'
import { Navigate, Outlet, RouterProvider, createBrowserRouter } from 'react-router-dom'
import { AppShell } from './app/AppShell'
import { NotFoundRedirect } from './routes/NotFoundRedirect'
import { RootRoute } from './routes/RootRoute'
import { AdminShareRoute } from './routes/AdminRoute'
import { AdminDashboardRoute } from './routes/AdminDashboardRoute'
import { AdminEditorRoute } from './routes/AdminEditorRoute'
import { AdminBrandingRoute } from './routes/AdminBrandingRoute'
import { AdminPdfRoute } from './routes/AdminPdfRoute'

/**
 * Lazy so the dev preview's eager `@react-pdf/renderer` import (for `PDFViewer`) cannot be pulled
 * into the production entry chunk.
 */
const CvPdfRoute = lazy(() => import('./routes/CvPdfRoute'))

/** Rarely opened, so it stays out of the entry chunk. */
const LicensesRoute = lazy(() => import('./routes/LicensesRoute'))

/** In production, `/cv/pdf` is not a user-facing page — redirect home. Dev keeps the layout + preview route. */
const cvPdfElement = import.meta.env.DEV ? (
  <Suspense fallback={null}>
    <CvPdfRoute />
  </Suspense>
) : (
  <Navigate to="/" replace />
)

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <RootRoute /> },
      { path: 'cv/pdf', element: cvPdfElement },
      {
        path: 'licenses',
        element: (
          <Suspense fallback={null}>
            <LicensesRoute />
          </Suspense>
        ),
      },
      {
        path: 'admin',
        element: <Outlet />,
        children: [
          { index: true, element: <AdminDashboardRoute /> },
          { path: 'share', element: <AdminShareRoute /> },
          { path: 'editor', element: <AdminEditorRoute /> },
          { path: 'branding', element: <AdminBrandingRoute /> },
          { path: 'pdf', element: <AdminPdfRoute /> },
        ],
      },
      { path: '*', element: <NotFoundRedirect /> },
    ],
  },
], {
  // `/` everywhere but a demo hosted under a sub-path (vite.config.ts, VITE_DEMO_BASE).
  basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/',
})

function App() {
  return <RouterProvider router={router} />
}

export default App
