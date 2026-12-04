import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatCount } from '@/lib/format'
import { pageRange } from '../pagination'

export function Pagination({ page, size, total, onPage, onSize }: { page: number; size: number; total: number; onPage: (page: number) => void; onSize: (size: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size))
  const first = formatCount(total ? (page - 1) * size + 1 : 0)
  const last = formatCount(Math.min(page * size, total))
  return <footer className="pagination">
    <p aria-live="polite"><span className="pagination-description">Hiển thị {first}–{last} trong {formatCount(total)} hồ sơ</span><span className="mobile-range" aria-hidden="true">{first}–{last} / {formatCount(total)}</span></p>
    {pages > 1 && <nav aria-label="Phân trang hồ sơ" className="pagination-controls">
      <button className="page-button" disabled={page === 1} aria-label="Trang trước" onClick={() => onPage(page - 1)}><ChevronLeft size={16} /><span className="pager-word">Trước</span></button>
      <span className="mobile-page-count">{formatCount(page)} / {formatCount(pages)}</span>
      <span className="page-numbers">{pageRange(page, pages).map((item, index) => item === '…' ? <span key={`gap-${index}`} className="page-ellipsis">…</span> : <button key={item} className="page-button" aria-label={`Trang ${formatCount(item)}`} aria-current={item === page ? 'page' : undefined} onClick={() => onPage(item)}>{formatCount(item)}</button>)}</span>
      <button className="page-button" disabled={page === pages} aria-label="Trang sau" onClick={() => onPage(page + 1)}><span className="pager-word">Sau</span><ChevronRight size={16} /></button>
    </nav>}
    <label className="page-size"><span>Số dòng:</span><select aria-label="Số dòng:" value={size} onChange={event => onSize(Number(event.target.value))}>{[10, 25, 50].map(size => <option key={size}>{size}</option>)}</select></label>
  </footer>
}
