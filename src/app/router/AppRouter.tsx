import { Navigate, Route, Routes } from 'react-router-dom'
import { PageLayout } from '@/components/layout/PageLayout'
import { RootLayout } from '@/components/layout/RootLayout'
import { RecordsPage } from '@/features/records/RecordsPage'
import { UploadPage } from '@/features/upload/UploadPage'
import { ReportPage } from '@/features/reports/ReportPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PATHS } from './paths'

export function AppRouter() {
  return <Routes>
    <Route element={<RootLayout />}>
      <Route element={<PageLayout />}>
        <Route path={PATHS.home} element={<RecordsPage />} />
        <Route path={PATHS.upload} element={<UploadPage />} />
        <Route path={PATHS.records} element={<Navigate to={PATHS.home} replace />} />
      </Route>
      <Route path={PATHS.report} element={<ReportPage />} />
      <Route path={PATHS.print} element={<ReportPage batchPrint />} />
      <Route path={PATHS.notFound} element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
}
