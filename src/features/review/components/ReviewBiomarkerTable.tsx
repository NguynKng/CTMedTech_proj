import { Check } from 'lucide-react'
import { BIOMARKERS } from '@/lib/biomarkers'
import { formatNumber } from '@/lib/format'
import { getDoctorFlagDetails, normalizeUnit, parseNumericValue } from '@/lib/lab-processing'
import type { LabRecord } from '@/types/lab'

export function ReviewBiomarkerTable({ record }: { record: LabRecord }) {
  const flags = getDoctorFlagDetails(record.values)
  return <div className="review-table-container"><table className="review-biomarker-table">
    <caption className="sr-only">Số liệu xét nghiệm gốc, quy đổi và đánh giá của 9 chỉ số</caption>
    <thead><tr>{['Chỉ số', 'Giá trị gốc', 'Đơn vị gốc', 'Quy đổi', 'Miền hợp lý', 'Đánh giá'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{BIOMARKERS.map(marker => {
      const original = record.raw[marker.key]
      const unit = marker.unitColumn ? record.raw[marker.unitColumn] || '—' : marker.unit
      const value = record.values[marker.key]
      const issues = record.issues.filter(issue => issue.field === marker.key || issue.field === marker.unitColumn)
      const missing = issues.some(issue => issue.kind === 'missing')
      const numericIssue = issues.some(issue => issue.message.includes('không phải số'))
      const unitIssue = issues.some(issue => issue.field === marker.unitColumn && issue.kind === 'review')
      const rangeIssue = issues.some(issue => issue.kind === 'review')
      const flag = flags.find(detail => detail.key === marker.key)
      const state = missing ? 'Thiếu' : numericIssue ? 'Không phải số' : unitIssue ? 'Đơn vị không hỗ trợ' : rangeIssue ? 'Ngoài miền' : flag ? 'Cờ' : 'Hợp lệ'
      const rawValue = parseNumericValue(original || '')
      const converted = value === undefined ? '—' : `${formatNumber(value)} ${marker.unit}`
      const conversion = value !== undefined && rawValue !== null && rawValue !== 0 && normalizeUnit(unit) !== normalizeUnit(marker.unit)
        ? `${formatNumber(rawValue)} ${unit} × ${formatNumber(value / rawValue)} = ${converted}` : undefined
      return <tr key={marker.key}>
        <th scope="row">{marker.label}</th>
        <td data-label="Giá trị gốc">{original || 'Chưa có'}</td>
        <td data-label="Đơn vị gốc">{unit}</td>
        <td data-label="Quy đổi" title={conversion}>{converted}</td>
        <td data-label="Miền hợp lý">{formatNumber(marker.min)}–{formatNumber(marker.max)} {marker.unit}</td>
        <td data-label="Đánh giá"><span className={missing ? 'status-badge status-missing' : rangeIssue ? 'status-badge status-review' : flag ? 'status-badge status-missing' : 'review-valid'} title={issues.length ? issues.map(issue => issue.message).join(' ') : flag?.message}>{state === 'Hợp lệ' && <Check size={14} aria-hidden="true" />}{state}</span></td>
      </tr>
    })}</tbody>
  </table></div>
}
