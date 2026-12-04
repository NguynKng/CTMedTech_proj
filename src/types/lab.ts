export type RecordStatus = 'ready' | 'missing' | 'review'
export type StatusFilter = 'all' | RecordStatus

export type BiomarkerKey =
  | 'albumin' | 'creatinine' | 'glucose' | 'crp'
  | 'lymph_pct' | 'mcv_fl' | 'rdw_pct' | 'alp_u_l' | 'wbc_10e3_ul'

export interface BiomarkerDefinition {
  key: BiomarkerKey
  label: string
  unit: string
  unitColumn?: string
  min: number
  max: number
  description: string
}

export type RawLabRow = Record<string, string>
export type NormalizedBiomarkers = Record<BiomarkerKey, number>

export interface RecordIssue {
  kind: 'missing' | 'review'
  field: string
  message: string
  short?: string
}

export interface AgeResult {
  chronologicalAge: number
  biologicalAge: number
  difference: number
}

export interface LabRecord {
  id: string
  rowNumber: number
  clientCode: string
  fullName: string
  dateOfBirth: string
  sampleDate: string
  raw: RawLabRow
  values: Partial<NormalizedBiomarkers>
  status: RecordStatus
  issues: RecordIssue[]
  flags: string[]
  result: AgeResult | null
}

export interface ImportedBatch {
  fileName: string
  source: 'sample' | 'upload'
  importedAt: Date | null
  records: LabRecord[]
}
