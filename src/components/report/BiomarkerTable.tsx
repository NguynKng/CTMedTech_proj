import { BIOMARKERS } from '../../lib/biomarkers'
import { formatNumber } from '../../lib/format'
import type { NormalizedBiomarkers } from '../../types/lab'

export function BiomarkerTable({ values }: { values: NormalizedBiomarkers }) {
  return <section className="report-section">
    <h2 className="report-section-heading">9 chỉ số máu đã dùng</h2>
    <div className="biomarker-table-wrapper"><table className="biomarker-table">
      <thead><tr><th scope="col">Chỉ số</th><th scope="col">Kết quả <span className="font-normal text-muted">(đơn vị chuẩn)</span></th><th scope="col">Ý nghĩa đơn giản</th></tr></thead>
      <tbody>{BIOMARKERS.map(marker => <tr key={marker.key}>
        <th scope="row">{marker.label}</th>
        <td>{formatNumber(values[marker.key])} <span className="whitespace-nowrap">{marker.unit}</span></td>
        <td>{marker.description}</td>
      </tr>)}</tbody>
    </table></div>
  </section>
}
