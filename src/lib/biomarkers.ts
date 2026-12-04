import type { BiomarkerDefinition } from '../types/lab'

// Ranges and messages are the exercise's rules, not clinical reference intervals.
export const BIOMARKERS: readonly BiomarkerDefinition[] = [
  { key: 'albumin', label: 'Albumin', unit: 'g/L', unitColumn: 'albumin_unit', min: 20, max: 60, description: 'Protein chính trong máu, phản ánh dinh dưỡng và chức năng gan.' },
  { key: 'creatinine', label: 'Creatinine', unit: 'µmol/L', unitColumn: 'creatinine_unit', min: 20, max: 1000, description: 'Cho biết thận lọc chất thải tốt đến đâu.' },
  { key: 'glucose', label: 'Glucose (đường huyết)', unit: 'mmol/L', unitColumn: 'glucose_unit', min: 2, max: 30, description: 'Lượng đường trong máu lúc đói.' },
  { key: 'crp', label: 'CRP', unit: 'mg/L', unitColumn: 'crp_unit', min: 0.1, max: 300, description: 'Chỉ số phản ánh tình trạng viêm trong cơ thể.' },
  { key: 'lymph_pct', label: 'Tỷ lệ lympho', unit: '%', min: 1, max: 80, description: 'Một loại bạch cầu giúp chống nhiễm trùng.' },
  { key: 'mcv_fl', label: 'MCV', unit: 'fL', min: 50, max: 130, description: 'Kích thước trung bình của hồng cầu.' },
  { key: 'rdw_pct', label: 'RDW', unit: '%', min: 9, max: 30, description: 'Độ đồng đều về kích thước hồng cầu.' },
  { key: 'alp_u_l', label: 'ALP', unit: 'U/L', min: 10, max: 1000, description: 'Men liên quan đến gan và xương.' },
  { key: 'wbc_10e3_ul', label: 'Bạch cầu (WBC)', unit: '×10⁹/L', min: 1, max: 50, description: 'Số lượng tế bào miễn dịch trong máu.' },
]

export const CSV_COLUMNS = [
  'client_code', 'full_name', 'phone', 'dob', 'sex', 'sample_date',
  'albumin', 'albumin_unit', 'creatinine', 'creatinine_unit',
  'glucose', 'glucose_unit', 'crp', 'crp_unit',
  'lymph_pct', 'mcv_fl', 'rdw_pct', 'alp_u_l', 'wbc_10e3_ul',
]
