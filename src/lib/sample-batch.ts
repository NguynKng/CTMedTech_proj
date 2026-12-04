import sampleCsv from '../../lab_batch.csv?raw'
import { processLabCsv } from './lab-processing'
import type { ImportedBatch } from '../types/lab'

export function createSampleBatch(): ImportedBatch {
  return {
    fileName: 'lab_batch.csv',
    source: 'sample',
    importedAt: null,
    records: processLabCsv(sampleCsv),
  }
}
