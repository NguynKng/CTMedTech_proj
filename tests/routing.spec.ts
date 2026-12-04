import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

for (const path of ['/404', '/page-does-not-exist', '/upload/unknown', '/reports', '/print/unknown']) {
  test(`unknown route ${path} shows the designed 404 and recovery links`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang', exact: true })).toBeVisible()
    await expect(page).toHaveURL(`http://127.0.0.1:5173${path}`)
    await expect(page).toHaveTitle(/404/)
    await expect(page.getByRole('banner')).toBeVisible()
    if (path === '/404') {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: 'output/screenshots/08-not-found-desktop.png', fullPage: true })
    }
    await page.getByRole('link', { name: 'Về trang danh sách', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
    await expect(page.getByRole('main')).toBeFocused()
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang', exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Nhập tệp mới', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Nhập tệp kết quả xét nghiệm' })).toBeVisible()
  })
}

test('missing report keeps its URL and shows an explanation with the site header', async ({ page }) => {
  await page.goto('/reports/record-does-not-exist')
  await expect(page.getByRole('heading', { name: 'Không tìm thấy báo cáo', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/reports\/record-does-not-exist$/)
  await expect(page.getByText('Báo cáo không tồn tại trong phiên hiện tại.', { exact: false })).toBeVisible()
  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.getByRole('button', { name: 'In / Lưu PDF' })).toHaveCount(0)
})

test('an existing incomplete record explains why it cannot be printed', async ({ page }) => {
  await page.goto('/reports/BGT-006~2026-11-23~6')
  await expect(page.getByRole('heading', { name: 'Hồ sơ chưa sẵn sàng', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'In / Lưu PDF' })).toHaveCount(0)
  await expect(page.getByRole('banner')).toBeVisible()
  await page.getByRole('link', { name: 'Về trang danh sách', exact: true }).click()
  await expect(page.getByRole('cell', { name: 'BGT-006', exact: true })).toBeVisible()
})

test('direct valid report URLs and page titles work after refreshing', async ({ page }) => {
  await page.goto('/reports/BGT-001~2026-11-20~1')
  await expect(page.getByRole('heading', { name: 'Báo cáo tuổi sinh học của Anh/Chị' })).toBeVisible()
  await expect(page.getByRole('banner')).toHaveCount(1)
  await expect(page.getByText('Báo cáo chưa được bác sĩ duyệt.', { exact: true })).toBeVisible()
  await expect(page).toHaveTitle('Bao-cao-BGT-001')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Báo cáo tuổi sinh học của Anh/Chị' })).toBeVisible()
  await page.getByRole('link', { name: 'Quay lại danh sách', exact: true }).click()
  await expect(page).toHaveTitle('Danh sách hồ sơ · PhenoAge Report')
  await page.getByRole('link', { name: 'Nhập tệp kết quả', exact: true }).click()
  await expect(page).toHaveTitle('Nhập tệp kết quả · PhenoAge Report')
})

test('an empty print batch explains how to recover', async ({ page }) => {
  const csv = readFileSync('src/data/lab_batch.csv', 'utf8').split(/\r?\n/).slice(0, 2).join('\n').replace(',5.2,mmol/L,', ',52,mmol/L,')
  await page.goto('/upload')
  await page.getByLabel('Đổi tệp CSV', { exact: true }).setInputFiles({ name: 'needs-review.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'In báo cáo đã duyệt (0)' })).toBeDisabled()
  // Exercise the route guard while retaining the in-memory batch.
  await page.evaluate(() => {
    window.history.pushState({}, '', '/print')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('heading', { name: 'Chưa có báo cáo sẵn sàng', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'In / Lưu PDF' })).toHaveCount(0)
})

test('old hash links migrate to clean URLs', async ({ page }) => {
  await page.goto('/#/upload')
  await expect(page).toHaveURL('http://127.0.0.1:5173/upload')
  await expect(page.getByRole('heading', { name: 'Nhập tệp kết quả xét nghiệm' })).toBeVisible()
  await page.goto('/#/records')
  await expect(page).toHaveURL('http://127.0.0.1:5173/')
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
})

test('a lost upload session never opens a sample report with the same client code', async ({ page }) => {
  const csv = readFileSync('src/data/lab_batch.csv', 'utf8').split(/\r?\n/).slice(0, 2).join('\n').replace(',5.2,mmol/L,', ',6.0,mmol/L,')
  await page.goto('/upload')
  await page.getByLabel('Đổi tệp CSV', { exact: true }).setInputFiles({ name: 'same-code.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await page.getByRole('button', { name: 'Nhập dữ liệu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
  const reviewLink = page.getByRole('link', { name: 'Xem và duyệt' })
  expect(await reviewLink.getAttribute('href')).not.toBe('/records/BGT-001~2026-11-20~1')
  await reviewLink.click()
  await expect(page.getByRole('heading', { name: 'BGT-001', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Không tìm thấy báo cáo', exact: true })).toBeVisible()
})

test('404 fits a small screen and can be used with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/404')
  await expect(page.getByRole('heading', { name: 'Không tìm thấy trang', exact: true })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByRole('link', { name: 'Nhập tệp mới', exact: true })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.screenshot({ path: 'output/screenshots/09-not-found-mobile.png', fullPage: true })
  await page.getByRole('link', { name: 'Về trang danh sách', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Danh sách hồ sơ' })).toBeVisible()
})
