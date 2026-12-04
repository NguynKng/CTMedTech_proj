import { AgeComparison } from './AgeComparison'
import { BiomarkerTable } from './BiomarkerTable'
import { DoctorNotes } from './DoctorNotes'
import { formatDate, localDateKey } from '@/lib/format'
import type { LabRecord, NormalizedBiomarkers } from '@/types/lab'

export function HealthReport({ record, animate = false }: { record: LabRecord; animate?: boolean }) {
  if (record.status !== 'ready' || !record.result) return null
  return <article className="report-sheet" aria-label={`Báo cáo sức khỏe ${record.clientCode}`}>
    <header className="report-header">
      <div className="clinic-name"><span className="brand-dot" aria-hidden="true" />Phòng khám Sức khỏe Chủ động</div>
      <p>Mã khách: {record.clientCode} · Ngày lấy mẫu: {formatDate(record.sampleDate)} · Ngày in: {formatDate(localDateKey())}</p>
    </header>
    <h1 className="report-title">Báo cáo tuổi sinh học của Anh/Chị</h1>
    {record.fullName && <p className="report-patient">Anh/Chị: <span>{record.fullName}</span></p>}
    <AgeComparison result={record.result} animate={animate} />
    <BiomarkerTable values={record.values as NormalizedBiomarkers} />
    <DoctorNotes flags={record.flags} />
    <footer className="report-footer">
      <p>Báo cáo này chỉ mang tính tham khảo, không phải chẩn đoán y khoa. Anh/Chị vui lòng trao đổi với bác sĩ trước khi đưa ra bất kỳ quyết định sức khỏe nào.</p>
      <p>Tuổi sinh học ước tính từ xét nghiệm máu. Kết quả phản ánh các chỉ số tại thời điểm lấy mẫu.</p>
    </footer>
  </article>
}
