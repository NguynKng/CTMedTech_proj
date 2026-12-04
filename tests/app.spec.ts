import { expect, test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { PDFDocument } from 'pdf-lib'

test('CSV to list, filtering, details, report and batch printing', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Nhập tệp kết quả xét nghiệm' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'output/screenshots/01-upload-desktop.png', fullPage: true })
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(9)
  await expect(page.getByRole('link', { name: 'Xem báo cáo' })).toHaveCount(3)
  await page.screenshot({ path: 'output/screenshots/02-records-desktop.png', fullPage: true })

  await page.getByRole('button', { name: 'Thiếu dữ liệu', exact: true }).click()
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(page.getByRole('cell', { name: 'BGT-006', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Xem chi tiết' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog').getByText('Thiếu RDW.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()

  await page.getByRole('button', { name: 'Tất cả (8)' }).click()
  await page.getByRole('searchbox').fill('BGT-002')
  await expect(page.getByRole('row')).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'Xem báo cáo' })).toHaveCount(0)
  await page.getByRole('searchbox').fill('does-not-exist')
  await expect(page.getByText('Không tìm thấy hồ sơ phù hợp.')).toBeVisible()
  await page.getByRole('searchbox').clear()

  const codes = ['BGT-001', 'BGT-003', 'BGT-004']
  mkdirSync('output/pdf', { recursive: true })
  for (const code of codes) {
    const row = page.getByRole('row').filter({ has: page.getByRole('cell', { name: code, exact: true }) })
    await row.getByRole('link', { name: 'Xem báo cáo' }).click()
    await expect(page.getByRole('heading', { name: 'Báo cáo tuổi sinh học của bạn' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    if (code === 'BGT-001') {
      await expect(page.getByText('48,4', { exact: true }).first()).toBeVisible()
      await page.screenshot({ path: 'output/screenshots/03-report-desktop.png', fullPage: true })
    }
    const pdf = await page.pdf({ path: `output/pdf/${code}.pdf`, format: 'A4', printBackground: true, preferCSSPageSize: true })
    const document = await PDFDocument.load(pdf)
    expect(document.getPageCount()).toBe(1)
    expect(document.getPage(0).getWidth()).toBeCloseTo(595, 0)
    expect(document.getPage(0).getHeight()).toBeCloseTo(842, 0)
    await page.getByRole('link', { name: 'Quay lại danh sách' }).click()
  }
  await page.getByRole('button', { name: 'In tất cả báo cáo sẵn sàng (3)' }).click()
  await expect(page.getByRole('article')).toHaveCount(3)
  const batchPdf = await page.pdf({ path: 'output/pdf/all-ready.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true })
  expect((await PDFDocument.load(batchPdf)).getPageCount()).toBe(3)
  expect(errors).toEqual([])
})

test('upload errors, custom CSV, help, and session reset', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Hướng dẫn' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Đóng', exact: true }).click()
  await page.getByLabel('Đổi tệp CSV', { exact: true }).setInputFiles({ name: 'wrong.txt', mimeType: 'text/plain', buffer: Buffer.from('no') })
  await expect(page.getByRole('alert')).toContainText('.csv')
  await page.getByLabel('Đổi tệp CSV', { exact: true }).setInputFiles({ name: 'empty.csv', mimeType: 'text/csv', buffer: Buffer.from('') })
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('trống')
  await page.getByLabel('Đổi tệp CSV', { exact: true }).setInputFiles('lab_batch.csv')
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Nhập tệp kết quả xét nghiệm' })).toBeVisible()
})

test('mobile layouts stay inside viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'output/screenshots/04-upload-mobile.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  await page.screenshot({ path: 'output/screenshots/05-records-mobile.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Xem báo cáo' }).first().click()
  await expect(page.getByRole('heading', { name: 'Báo cáo tuổi sinh học của bạn' })).toBeVisible()
  await page.screenshot({ path: 'output/screenshots/06-report-mobile.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

for (const width of [375, 768, 1024]) {
  test(`responsive flow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Nhập tệp kết quả xét nghiệm' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('link', { name: 'Xem báo cáo' }).first().click()
    await expect(page.getByRole('heading', { name: 'Báo cáo tuổi sinh học của bạn' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}
