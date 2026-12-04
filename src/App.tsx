import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { BatchProvider } from './context/BatchContext'
import { Header } from './components/layout/Header'
import { UploadPage } from './pages/UploadPage'
import { RecordsPage } from './pages/RecordsPage'
import { ReportPage } from './pages/ReportPage'

function AppRoutes() {
  const { pathname } = useLocation()
  const isReport = pathname.startsWith('/reports/') || pathname === '/print'
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return <>
    <a href="#main-content" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus() }}>Đến nội dung chính</a>
    {!isReport && <Header />}
    <Routes>
      <Route path="/" element={<RecordsPage />} />
      <Route path="/upload" element={<UploadPage />} />
      <Route path="/records" element={<Navigate to="/" replace />} />
      <Route path="/reports/:recordId" element={<ReportPage />} />
      <Route path="/print" element={<ReportPage batchPrint />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>
}

export default function App() {
  return <HashRouter><BatchProvider><AppRoutes /></BatchProvider></HashRouter>
}
