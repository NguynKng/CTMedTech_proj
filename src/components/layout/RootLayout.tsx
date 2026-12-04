import { useEffect, useRef } from 'react'
import { Navigate, Outlet, ScrollRestoration, useLocation, useNavigationType } from 'react-router-dom'
import { PATHS } from '@/app/router/paths'

export function RootLayout() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  const previousPath = useRef<string | null>(null)
  useEffect(() => {
    if (previousPath.current !== pathname && navigationType !== 'POP') document.getElementById('main-content')?.focus({ preventScroll: true })
    previousPath.current = pathname
  }, [pathname, navigationType])

  // Keep links from the previous HashRouter version working without a reload.
  if (pathname === PATHS.home && /^#\/(?!\/)/.test(hash)) {
    return <Navigate to={hash.slice(1)} replace />
  }

  return <>
    <a href="#main-content" className="skip-link" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Đến nội dung chính</a>
    <Outlet />
    <ScrollRestoration getKey={location => location.pathname + location.search} />
  </>
}
