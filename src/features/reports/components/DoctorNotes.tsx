import { Check, CircleAlert } from 'lucide-react'

export function DoctorNotes({ flags }: { flags: string[] }) {
  return <section className="report-section doctor-section">
    <h2 className="report-section-heading">Điều nên trao đổi với bác sĩ</h2>
    {flags.length ? <ul className="doctor-notes">{flags.map(flag => <li key={flag}><CircleAlert size={23} strokeWidth={1.8} aria-hidden="true" /><span>{flag}</span></li>)}</ul>
      : <div className="doctor-notes no-flags"><Check size={23} strokeWidth={1.8} aria-hidden="true" /><p>Không có chỉ số cần lưu ý theo các ngưỡng của báo cáo này. Anh/Chị có thể trao đổi thêm với bác sĩ khi tái khám.</p></div>}
  </section>
}
