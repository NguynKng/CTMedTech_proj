import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/**
 * Approvals live only in memory, so a test must stay inside the SPA after approving.
 * This pushes a URL and lets React Router handle it like a history navigation (no reload).
 */
export async function clientGo(page: Page, url: string) {
  await page.evaluate(target => {
    const idx = (window.history.state?.idx ?? 0) + 1
    window.history.pushState({ usr: null, key: Math.random().toString(36).slice(2, 10), idx }, '', target)
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  }, url)
}

/** On the records list: approve every ready record on the current page through the real selection bar. */
export async function approveVisibleReady(page: Page) {
  await page.getByRole('checkbox', { name: 'Chọn hồ sơ sẵn sàng trên trang', exact: true }).check()
  await page.getByRole('button', { name: /^Duyệt [\d.]+ hồ sơ$/ }).click()
  await page.getByRole('button', { name: 'Xác nhận duyệt', exact: true }).click()
  await page.getByRole('button', { name: 'Bỏ chọn', exact: true }).click()
}

/** Fresh session with the sample batch, all three ready reports approved, still on the list. */
export async function approveSample(page: Page) {
  await page.goto('/')
  await approveVisibleReady(page)
  await expect(page.getByRole('button', { name: 'In báo cáo đã duyệt (3)', exact: true })).toBeEnabled()
}

/** Approve the sample, then open the print center (optionally with a query) without reloading. */
export async function openApprovedPrint(page: Page, url = '/print') {
  await approveSample(page)
  await clientGo(page, url)
  await expect(page.locator('.print-preview-sheet')).toBeVisible()
}
