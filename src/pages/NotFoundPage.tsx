import { PageLayout } from '@/components/layout/PageLayout'
import { RecoveryState } from '@/components/ui/RecoveryState'
import { usePageTitle } from '@/hooks/usePageTitle'

interface NotFoundPageProps { reportMissing?: boolean }

export function NotFoundPage({ reportMissing = false }: NotFoundPageProps) {
  usePageTitle('404 · Không tìm thấy trang · PhenoAge Report')
  return <PageLayout><RecoveryState
    title={reportMissing ? 'Không tìm thấy báo cáo' : 'Không tìm thấy trang'}
    description={reportMissing
      ? 'Báo cáo không tồn tại trong phiên hiện tại. Vui lòng chọn lại hồ sơ hoặc nhập lại tệp kết quả.'
      : 'Trang bạn đang truy cập không tồn tại hoặc đã được di chuyển.'}
  /></PageLayout>
}
