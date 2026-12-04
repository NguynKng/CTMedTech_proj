import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { approveSample, approveVisibleReady, clientGo } from './helpers'

const [header, ...sampleRows] = readFileSync('src/data/lab_batch.csv', 'utf8').trim().split(/\r?\n/)
const csv = [header, ...Array.from({ length: 1000 }, (_, index) => {
  // Keep the sample's different validation outcomes, with unique client codes.
  const row = sampleRows[index % sampleRows.length].split(',')
  row[0] = `BGT-${String(index + 1).padStart(4, '0')}`
  return row.join(',')
})].join('\n')

async function importLargeBatch(page: Page) {
  await page.goto('/upload')
  await page.getByLabel('Đổi tệp CSV', { exact: true }).setInputFiles({ name: 'large-batch.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
}

test.use({ viewport: { width: 1440, height: 900 } })

test('1,000 imported rows stay paginated in a compact page', async ({ page }) => {
  await importLargeBatch(page)
  await expect(page.getByRole('row')).toHaveCount(11)
  await expect(page.getByText('Hiển thị 1–10 trong 1.000 hồ sơ', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(1600)
  const heights = await page.locator('.record-table tbody tr').evaluateAll(rows => rows.map(row => row.getBoundingClientRect().height))
  expect(heights.every(height => height === 64)).toBe(true)
  await page.screenshot({ path: 'output/screenshots/10-records-1000.png', fullPage: true })
  await page.getByRole('button', { name: 'Trang sau', exact: true }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByText('Hiển thị 11–20 trong 1.000 hồ sơ', { exact: true })).toBeVisible()
  await page.getByLabel('Số dòng:').selectOption('25')
  await expect(page).toHaveURL(/size=25/)
  await expect(page.getByRole('row')).toHaveCount(26)
})

test('table card keeps its height through tabs and empty search', async ({ page }) => {
  await page.goto('/')
  const card = page.locator('.record-card')
  const original = (await card.boundingBox())!.height
  for (const label of ['Thiếu dữ liệu', 'Sẵn sàng', 'Tất cả (8)']) {
    await page.getByRole('button', { name: label, exact: true }).click()
    expect(Math.abs((await card.boundingBox())!.height - original)).toBeLessThanOrEqual(1)
  }
  await page.getByRole('searchbox').fill('no-match')
  await expect(page.getByText('Không tìm thấy hồ sơ phù hợp.')).toBeVisible()
  expect(Math.abs((await card.boundingBox())!.height - original)).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click()
  await expect(page).toHaveURL('http://127.0.0.1:5173/')
  await expect(page.getByRole('row')).toHaveCount(9)
})

for (const browserBack of [false, true]) {
  test(`report return restores URL, filter, page and scroll (${browserBack ? 'browser Back' : 'back link'})`, async ({ page }) => {
    await importLargeBatch(page)
    await page.getByRole('button', { name: 'Sẵn sàng', exact: true }).click()
    await page.getByRole('button', { name: 'Trang sau', exact: true }).click()
    await expect(page).toHaveURL(/status=ready&page=2/)
    await approveVisibleReady(page)
    await page.getByRole('link', { name: 'Xem báo cáo' }).last().scrollIntoViewIfNeeded()
    const scrollY = await page.evaluate(() => window.scrollY)
    expect(scrollY).toBeGreaterThan(0)
    await page.getByRole('link', { name: 'Xem báo cáo' }).last().click()
    await expect(page.getByRole('article')).toHaveCount(1)
    if (browserBack) await page.goBack()
    else await page.getByRole('link', { name: 'Quay lại danh sách', exact: true }).click()
    await expect(page).toHaveURL(/status=ready&page=2/)
    await expect(page.getByRole('button', { name: 'Sẵn sàng', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText(/Hiển thị 11–20/)).toBeVisible()
    await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - scrollY)).toBeLessThanOrEqual(50)
  })
}

test('app header remains at the top after scrolling', async ({ page }) => {
  await importLargeBatch(page)
  await page.evaluate(() => window.scrollTo(0, 800))
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  expect(await page.locator('.app-header').evaluate(element => element.getBoundingClientRect().top)).toBe(0)
})

test('large ready batches open parts with at most fifty reports', async ({ page }) => {
  await importLargeBatch(page)
  await clientGo(page, '/?status=ready&size=50')
  await expect(page.getByRole('row')).toHaveCount(51)
  for (let index = 1; index <= 3; index++) {
    await approveVisibleReady(page)
    if (index < 3) await page.getByRole('button', { name: 'Trang sau', exact: true }).click()
  }
  await page.getByRole('button', { name: 'In báo cáo đã duyệt (150)', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'In báo cáo đã duyệt' })).toBeVisible()
  expect(await page.locator('.print-parts li').count()).toBeGreaterThan(1)
  await page.locator('.print-parts li').nth(1).getByRole('button', { name: 'Mở để in' }).click()
  await expect(page).toHaveURL(/\/print\?part=2$/)
  await expect(page.locator('.report-actions')).toContainText('Phần 2/')
  await expect(page.getByRole('button', { name: 'In / Lưu PDF (50)', exact: true })).toBeEnabled()
  await expect(page.locator('.print-sheets article')).toHaveCount(50)
  await page.screenshot({ path: 'output/screenshots/11-print-batch.png' })
  await page.getByRole('button', { name: 'Phần sau', exact: true }).click()
  await expect(page.locator('.report-actions')).toContainText('Phần 3/')
  await expect(page.getByRole('button', { name: 'In / Lưu PDF (50)', exact: true })).toBeEnabled()
  await expect(page.locator('.print-sheets article')).toHaveCount(50)
  await page.getByRole('link', { name: 'Quay lại danh sách', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
})

test('two selected ready records print exactly two reports', async ({ page }) => {
  await approveSample(page)
  await page.getByRole('checkbox', { name: 'Chọn BGT-001', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Chọn BGT-003', exact: true }).check()
  await expect(page.getByText('Đã chọn 2 hồ sơ', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'In 2 báo cáo', exact: true }).click()
  await expect(page.locator('.print-sheets article')).toHaveCount(2)
  await expect(page.locator('.report-actions')).toContainText('2 báo cáo đã chọn')
})

test('help modal keeps the main content horizontally stable', async ({ page }) => {
  await page.goto('/')
  const left = (await page.getByRole('main').boundingBox())!.x
  await page.getByRole('button', { name: 'Hướng dẫn', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect((await page.getByRole('main').boundingBox())!.x).toBe(left)
})

test('selection spans pages and stops at fifty reports', async ({ page }) => {
  await importLargeBatch(page)
  await page.getByRole('button', { name: 'Sẵn sàng', exact: true }).click()
  await page.getByLabel('Số dòng:').selectOption('50')
  await page.getByRole('checkbox', { name: 'Chọn hồ sơ sẵn sàng trên trang', exact: true }).check()
  await expect(page.getByText('Đã chọn 50 hồ sơ', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Trang sau', exact: true }).click()
  await expect(page.locator('tbody input[type=checkbox]').first()).toBeDisabled()
  await page.getByRole('button', { name: 'Trang trước', exact: true }).click()
  await expect(page.locator('tbody input[type=checkbox]').first()).toBeChecked()
  await page.getByRole('button', { name: 'Bỏ chọn', exact: true }).click()
  await expect(page.locator('tbody input[type=checkbox]').first()).not.toBeChecked()
})

test('mobile records keep table semantics and all tabs reachable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page.getByRole('row')).toHaveCount(9)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  expect((await page.locator('.summary-card').first().boundingBox())!.height).toBeLessThanOrEqual(96)
  await page.screenshot({ path: 'output/screenshots/12-records-compact-mobile.png', fullPage: true })
  await page.getByRole('button', { name: 'Cần kiểm tra lại', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Cần kiểm tra lại', exact: true })).toBeInViewport()
  await expect(page.getByRole('row')).toHaveCount(5)
  await expect(page.getByLabel('Số dòng:')).toBeVisible()
  expect((await page.locator('.pagination').boundingBox())!.height).toBe(56)
})

test('typing keeps search focused and pagination keeps the clicked control focused', async ({ page }) => {
  await importLargeBatch(page)
  const search = page.getByRole('searchbox', { name: 'Tìm mã khách', exact: true })
  await search.pressSequentially('BGT-0002')
  await expect(search).toHaveValue('BGT-0002')
  await expect(search).toBeFocused()
  await expect(page).toHaveURL(/q=BGT-0002/)
  await expect(page.getByRole('row')).toHaveCount(2)
  await search.clear()
  await expect(page.getByRole('row')).toHaveCount(11)
  const next = page.getByRole('button', { name: 'Trang sau', exact: true })
  await next.click()
  await expect(next).toBeFocused()
})

test('twenty-five-row pages reserve the same card height even on the last page', async ({ page }) => {
  await importLargeBatch(page)
  await page.getByLabel('Số dòng:').selectOption('25')
  await page.getByRole('button', { name: 'Thiếu dữ liệu', exact: true }).click()
  const card = page.locator('.record-card')
  const height = (await card.boundingBox())!.height
  await page.getByRole('searchbox').fill('BGT-0006')
  await expect(page.getByRole('row')).toHaveCount(2)
  expect(Math.abs((await card.boundingBox())!.height - height)).toBeLessThanOrEqual(1)
})

test('selection toolbar leaves the table in the same position', async ({ page }) => {
  await importLargeBatch(page)
  const before = (await page.locator('.record-card').boundingBox())!.y
  await page.getByRole('checkbox', { name: 'Chọn BGT-0001', exact: true }).check()
  await expect(page.getByText('Đã chọn 1 hồ sơ', { exact: true })).toBeVisible()
  expect((await page.locator('.record-card').boundingBox())!.y).toBe(before)
})

test('upload cancellation preserves list query and scroll position', async ({ page }) => {
  await importLargeBatch(page)
  await page.getByRole('button', { name: 'Sẵn sàng', exact: true }).click()
  await page.getByRole('button', { name: 'Trang sau', exact: true }).click()
  await page.evaluate(() => window.scrollTo(0, 180))
  const previous = await page.evaluate(() => window.scrollY)
  // Keyboard activation does not scroll the off-screen upload link into view.
  await page.getByRole('link', { name: 'Nhập tệp kết quả', exact: true }).evaluate(element => (element as HTMLAnchorElement).click())
  await page.getByRole('link', { name: 'Quay lại danh sách', exact: true }).click()
  await expect(page).toHaveURL(/status=ready&page=2/)
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - previous)).toBeLessThanOrEqual(1)
})

test('leaving an active import cancels its worker and keeps the current batch', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Worker', { configurable: true, value: class {
      postMessage() {}
      terminate() { document.documentElement.dataset.workerTerminated = 'true' }
    } })
  })
  await page.goto('/upload')
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Đang kiểm tra dữ liệu…', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Chọn tệp', exact: true })).toBeDisabled()
  await page.getByRole('link', { name: 'Quay lại danh sách', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  await expect(page.getByText('Dữ liệu mẫu', { exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-worker-terminated', 'true')
})

test('CSV imports also work when the browser does not support workers', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'Worker', { value: undefined, configurable: true }))
  await page.goto('/upload')
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(9)
})

test('report numbers stay final in print and respect reduced motion on screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await approveSample(page)
  await clientGo(page, '/reports/BGT-001~2026-11-20~1')
  await expect(page.getByRole('heading', { name: 'Báo cáo tuổi sinh học của Anh/Chị' })).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.age-values .print-number')).toHaveText(['58,6', '48,4'])
  await expect(page.locator('.age-values .print-number').first()).toBeVisible()
  await expect(page.locator('.age-values .animated-number').first()).not.toBeVisible()
  await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' })
  await expect(page.locator('.age-values .animated-number')).toHaveText(['58,6', '48,4'])
})

test('the lazy report route has a real loading skeleton', async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/src/features/reports/ReportPage.tsx*', async route => {
    await gate
    await route.continue()
  })
  await approveSample(page)
  await page.getByRole('link', { name: 'Xem báo cáo' }).first().click()
  try {
    await expect(page.getByRole('main', { name: 'Đang tải báo cáo', exact: true })).toBeVisible()
    await expect(page.locator('.report-placeholder')).toHaveCount(1)
  } finally { release() }
  await expect(page.getByRole('article')).toHaveCount(1)
})

test('browser printing includes every selected report even during preparation', async ({ page }) => {
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0
    window.cancelAnimationFrame = () => {}
  })
  await approveSample(page)
  await page.getByRole('checkbox', { name: 'Chọn BGT-001', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Chọn BGT-003', exact: true }).check()
  await page.getByRole('button', { name: 'In 2 báo cáo', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Đang chuẩn bị 0/2…', exact: true })).toBeDisabled()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.locator('.print-sheets article')).toHaveCount(0)
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await expect(page.locator('.print-sheets article')).toHaveCount(2)
  await expect(page.locator('.report-placeholder')).toHaveCount(0)
})

for (const part of ['0', '-1', 'abc', '99', '1.5']) {
  test(`invalid print part ${part} shows recovery`, async ({ page }) => {
    await page.goto(`/print?part=${part}`)
    await expect(page.getByRole('heading', { name: 'Không tìm thấy phần báo cáo', exact: true })).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(0)
  })
}
