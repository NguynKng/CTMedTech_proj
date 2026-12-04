import { lazy, Suspense } from 'react'
import { createBrowserRouter, createRoutesFromElements, Navigate, Route } from 'react-router-dom'
import { PageLayout } from '@/components/layout/PageLayout'
import { RootLayout } from '@/components/layout/RootLayout'
import { RecordsPage } from '@/features/records/RecordsPage'
import { UploadPage } from '@/features/upload/UploadPage'
import { ReportSkeleton } from '@/features/reports/components/ReportSkeleton'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PATHS } from './paths'
import { ReviewPage } from '@/features/review/ReviewPage'

const ReportPage = lazy(() => import('@/features/reports/ReportPage').then(module => ({ default: module.ReportPage })))

export const router = createBrowserRouter(createRoutesFromElements(
    <Route element={<RootLayout />}>
      <Route element={<PageLayout />}>
        <Route path={PATHS.home} element={<RecordsPage />} />
        <Route path={PATHS.upload} element={<UploadPage />} />
        <Route path={PATHS.records} element={<Navigate to={PATHS.home} replace />} />
        <Route path={PATHS.review} element={<ReviewPage />} />
      <Route path={PATHS.report} element={<Suspense fallback={<ReportSkeleton />}><ReportPage /></Suspense>} />
      <Route path={PATHS.print} element={<Suspense fallback={<ReportSkeleton />}><ReportPage batchPrint /></Suspense>} />
      <Route path={PATHS.notFound} element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
))
