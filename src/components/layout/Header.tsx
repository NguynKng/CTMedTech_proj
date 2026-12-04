import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Modal } from '@/components/ui/Modal'
import { PATHS } from '@/app/router/paths'
import { useBatch } from '@/app/providers/BatchProvider'
import { formatCount } from '@/lib/format'

export function Header() {
  const [helpOpen, setHelpOpen] = useState(false)
  const { batch, isApproved, lastListUrl } = useBatch()
  const { pathname } = useLocation()
  const recordsActive = pathname === '/' || pathname.startsWith('/records/') || pathname.startsWith('/reports/')
  const approvedCount = batch.records.filter(record => record.status === 'ready' && isApproved(record.id)).length
  return (
    <>
      <header className="app-header">
        <Link to={PATHS.home} className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.5px]" aria-label="PhenoAge Report — danh sách hồ sơ">
          <span className="brand-dot" aria-hidden="true" />PhenoAge Report
        </Link>
        <nav className="header-nav" aria-label="Điều hướng chính">
          <NavLink to={lastListUrl} end className={recordsActive ? 'active' : ''}>Hồ sơ{recordsActive && <span className="sr-only"> (mục hiện tại)</span>}</NavLink>
          <NavLink to={PATHS.upload} className={({ isActive }) => isActive ? 'active' : ''}>Nhập tệp</NavLink>
          <NavLink to={PATHS.print} className={({ isActive }) => isActive ? 'active' : ''}>In báo cáo ({formatCount(approvedCount)})</NavLink>
        </nav>
        <button className="help-link" onClick={() => setHelpOpen(true)}>Hướng dẫn</button>
      </header>
      {helpOpen && <Modal title="Từ kết quả xét nghiệm đến báo cáo" onClose={() => setHelpOpen(false)}>
        <ol className="help-steps">
          <li><strong>Nhập tệp kết quả</strong><p>Trang chủ hiển thị danh sách hồ sơ mẫu. Chọn “Nhập tệp kết quả” để dùng tệp từ phòng xét nghiệm, rồi bấm “Nhập dữ liệu”.</p></li>
          <li><strong>Kiểm tra danh sách</strong><p>Hệ thống kiểm tra ngày tháng, đơn vị, 9 chỉ số máu và bản ghi trùng. Bấm “Xem chi tiết” để xem lý do hồ sơ chưa sẵn sàng.</p></li>
          <li><strong>Mở hồ sơ, xem số liệu gốc và bấm Duyệt</strong><p>Đối chiếu số liệu, đơn vị và các cờ trong màn hình “Xem và duyệt”. Báo cáo chỉ in được sau khi bác sĩ duyệt.</p></li>
          <li><strong>In báo cáo đã duyệt</strong><p>Chọn “In / Lưu PDF”, khổ giấy A4 và tắt đầu trang, chân trang của trình duyệt.</p></li>
        </ol>
        <div className="mt-6 rounded-lg border border-line bg-canvas-soft p-4 text-sm leading-relaxed text-muted">Dữ liệu được xử lý ngay trong trình duyệt. Tải lại hoặc đóng trang sẽ xóa tệp đã nhập; phiên mới hiển thị lại danh sách mẫu. Các ngưỡng kiểm tra dùng theo đề bài thực hành.</div>
      </Modal>}
    </>
  )
}
