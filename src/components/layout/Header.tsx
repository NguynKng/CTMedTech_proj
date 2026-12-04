import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Modal } from '@/components/ui/Modal'
import { PATHS } from '@/app/router/paths'

export function Header() {
  const [helpOpen, setHelpOpen] = useState(false)
  return (
    <>
      <header className="app-header">
        <Link to={PATHS.home} className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.5px]" aria-label="PhenoAge Report — danh sách hồ sơ">
          <span className="brand-dot" aria-hidden="true" />PhenoAge Report
        </Link>
        <button className="help-link" onClick={() => setHelpOpen(true)}>Hướng dẫn</button>
      </header>
      {helpOpen && <Modal title="Từ kết quả xét nghiệm đến báo cáo" onClose={() => setHelpOpen(false)}>
        <ol className="help-steps">
          <li><strong>Nhập tệp kết quả</strong><p>Trang chủ hiển thị danh sách hồ sơ mẫu. Chọn “Nhập tệp kết quả” để dùng tệp từ phòng xét nghiệm, rồi bấm “Nhập dữ liệu”.</p></li>
          <li><strong>Kiểm tra danh sách hồ sơ</strong><p>Hệ thống kiểm tra ngày tháng, đơn vị, 9 chỉ số máu và bản ghi trùng. Bấm “Xem chi tiết” để xem lý do hồ sơ chưa sẵn sàng.</p></li>
          <li><strong>Mở và in báo cáo</strong><p>Chỉ hồ sơ “Sẵn sàng” mới tạo được báo cáo. Chọn “In / Lưu PDF”, khổ giấy A4 và tắt đầu trang, chân trang của trình duyệt.</p></li>
        </ol>
        <div className="mt-6 rounded-lg border border-line bg-canvas-soft p-4 text-sm leading-relaxed text-muted">Dữ liệu được xử lý ngay trong trình duyệt. Tải lại hoặc đóng trang sẽ xóa tệp đã nhập; phiên mới hiển thị lại danh sách mẫu. Các ngưỡng kiểm tra dùng theo đề bài thực hành.</div>
      </Modal>}
    </>
  )
}
