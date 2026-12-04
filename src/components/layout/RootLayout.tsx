import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PATHS } from '@/app/router/paths'

export function RootLayout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [pathname])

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
  </>
}
