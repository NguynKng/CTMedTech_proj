import { processLabCsv } from './lab-processing'

self.onmessage = (event: MessageEvent<string>) => {
  try { self.postMessage({ records: processLabCsv(event.data) }) }
  catch (error) { self.postMessage({ error: error instanceof Error ? error.message : 'Không thể đọc tệp. Vui lòng thử lại.' }) }
}
