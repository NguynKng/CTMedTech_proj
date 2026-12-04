# Plan — UI/UX improvements (records list, loading, navigation, batch print)

Date: 2026-12-04 · Owner of plan: Claude · Implementer: Codex

## 1. Goal

Make the app hold up with real batch sizes (1,000+ rows), remove layout jumps, and make navigation predictable for clinic staff. No change to validation logic, PhenoAge math, or the printed A4 report content.

### Acceptance criteria

- [x] App header is sticky on every page that has it; the report/print toolbar is sticky on report pages. Nothing scrolls under them unreadably (solid white bg + bottom hairline).
- [x] Records table always reserves room for **10 rows** (`min-height`), every row has the **same fixed height**, and switching tab/search/page does **not** change the table card height or move content below it.
- [x] Records list is **paginated** (default 10 per page, choice 10 / 25 / 50). A 1,000-row CSV gives a page height under ~1,600px at 1440×900 (today: 46,974px).
- [x] Filter, search, page and page size live in the URL (`/?status=ready&q=BGT&page=3&size=25`). Back from a report returns to **the same filter, page and scroll position**.
- [x] Back buttons behave consistently (rules in §4.4).
- [x] Batch print never renders more than **50 reports** at once; larger sets are split into parts; staff can also select specific ready rows and print only those.
- [x] Loading states: CSV import (no frozen UI), print preparation (progress), lazy report route (skeleton). No fake delays.
- [x] Count-up animation on summary-card numbers and the two age numbers on the on-screen report; disabled under `prefers-reduced-motion`; never wrong in print.
- [x] No horizontal shift when a modal opens; tab labels don't change width when activated.
- [x] Mobile (≤ 640px): summary cards compact, table readable without horizontal scroll, all tabs reachable.
- [x] `npm run build`, `npm test`, `npm run test:e2e` all pass (update e2e only where behaviour intentionally changed).

## 2. What I found (verified in the browser, 1440×900, plus 375×812)

| # | Issue | Evidence |
|---|---|---|
| 1 | Header `position: static` — scrolls away. | `getComputedStyle(.app-header).position === 'static'` |
| 2 | Table height jumps with filter: 498 → 186 → 93 → 312px. Rows are 46px or 67px depending on whether the reason wraps. The "Hiển thị x / y" line below jumps with it. | measured row heights `46/67/47/47/67/47/67/66` |
| 3 | 1,000-row CSV: every row rendered, document 46,974px tall; import took ~2.1s on the main thread (spinner frozen). | |
| 4 | "In tất cả báo cáo sẵn sàng (667)" renders 667 A4 sheets in one page: 745,081px, ~2s freeze, unusable print dialog. | |
| 5 | "Quay lại danh sách" is a plain `<Link to="/">`: filter resets to "Tất cả", scroll resets to top. Filter/search are `useState` in `RecordsPage`. | went to page "Sẵn sàng", scrolled, opened report, back → `Tất cả`, `scrollY 0` |
| 6 | `RootLayout` always `scrollTo(0,0)` on pathname change, so even browser Back loses position. | `src/components/layout/RootLayout.tsx` |
| 7 | `Modal` sets `body.overflow = hidden` → scrollbar disappears → whole page shifts ~15px right. | `src/components/ui/Modal.tsx` |
| 8 | Active tab switches to `font-semibold` → label gets wider → tabs shift horizontally. | `.record-tab.active` in `index.css` |
| 9 | Summary cards filter the table but have no active/pressed state. | `SummaryCards.tsx` |
| 10 | Mobile: three full-width summary cards fill the first screen; tab "Cần kiểm tra lại" is clipped with no scroll hint; table needs horizontal scroll (min-width 900px). | screenshot at 375px |
| 11 | Counts are not localised: "1000 hồ sơ" (should be "1.000"). | `RecordsPage.tsx` |
| 12 | Empty search state has no action to recover. | `RecordTable.tsx` |

## 3. Context

- Stack: React 19, react-router-dom 7, Tailwind 4 (`@theme` tokens in `src/styles/index.css`), lucide-react, Vite 7, Vitest (node), Playwright (`playwright.config.ts`, baseURL `http://127.0.0.1:5173`, `reducedMotion: 'reduce'`, reuses a running dev server).
- Design system: `docs/design/DESIGN.md`. Rules that matter here: white canvas, one emerald (`--color-primary #3ecf8e`) filled button per viewport with **near-black text**, 6px button radius, 12px card radius, hairline `#dfdfdf`, weight ≤ 600, no gradients, soft shadows only. Status colours are the existing `.status-ready/.status-missing/.status-review` tints — reuse them, add no new accent colours.
- Reuse: `Button`, `Modal`, `StatusBadge` + `STATUS_CONFIG`, `RecoveryState`, `formatNumber/formatDate` in `src/lib/format.ts`, `PATHS/reportPath` in `src/app/router/paths.ts`.
- Audience is 50+: keep body text ≥ 14px in the app, click targets ≥ 40px (44px on mobile), never colour-only status.
- **E2E tests rely on table semantics**: `getByRole('row')` counts (header row + data rows) and `getByRole('cell', { name: 'BGT-006' })`. So:
  - do **not** add filler `<tr>` rows for the min-height — use CSS `min-height` on the container;
  - the mobile layout must keep `<table>/<tr>/<td>` and restyle with CSS (same technique already used for `.biomarker-table` at ≤ 600px);
  - keep accessible names: "Nhập tệp kết quả", "Nhập dữ liệu", "Quay lại danh sách", "Xem báo cáo", "Xem chi tiết", tab buttons "Tất cả (8)", "Sẵn sàng", "Thiếu dữ liệu", "Cần kiểm tra lại", "In tất cả báo cáo sẵn sàng (3)", searchbox "Tìm mã khách", "Hướng dẫn", "Đóng".
- Data stays in memory only (BatchProvider). Do not add persistence, network calls or new dependencies except where stated (none needed).

## 4. Steps

### 4.1 Router: data router + scroll restoration (fixes #5, #6)

- `src/app/router/AppRouter.tsx`: switch to `createBrowserRouter(createRoutesFromElements(...))` with the same route tree; export `router`.
- `src/app/App.tsx`: `<BatchProvider><RouterProvider router={router} /></BatchProvider>`.
- `src/components/layout/RootLayout.tsx`: render `<ScrollRestoration getKey={location => location.pathname + location.search} />`; remove the manual `window.scrollTo(0,0)` but keep moving focus to `#main-content` (with `preventScroll: true`) on PUSH navigations only (`useNavigationType() !== 'POP'`). Keep the legacy `#/` hash redirect.
- Report and print routes become lazy (`lazy: () => import(...)`, or `React.lazy` + `<Suspense fallback={<ReportSkeleton/>}>`), see 4.6.

### 4.2 URL-driven list state + pagination (fixes #3, #11)

- New `src/features/records/useRecordQuery.ts`: wraps `useSearchParams`. Reads/validates `status` (`all|ready|missing|review`, default `all`), `q` (string), `page` (int ≥ 1, clamp to last page), `size` (`10|25|50`, default 10). Setters use `replace: true` for typing in search and `replace: false` for tab/page changes. Changing `status`, `q` or `size` resets `page` to 1. Omit params equal to defaults so `/` stays clean (keeps the `toHaveURL('http://127.0.0.1:5173/')` assertions valid).
- Search: filter with `useDeferredValue(q)`; keep the input controlled by local state so typing stays instant.
- `RecordsPage.tsx`: replace `useState` filter/search with the hook; compute `filtered` then `pageRecords = filtered.slice(...)`.
- New `src/features/records/components/Pagination.tsx`, rendered **inside the table card footer** (fixed height 56px, top hairline):
  - left: `Hiển thị 11–20 trong 1.000 hồ sơ` (vi-VN number format, `aria-live="polite"`), replaces the current "Hiển thị x / y" paragraph;
  - center/right: `‹ Trước` · page numbers with ellipsis (1 … 4 5 6 … 100, max 7 slots) · `Sau ›`; current page `aria-current="page"`; disabled ends; buttons 40×40, 6px radius, active page = ink border + medium weight (not emerald);
  - right: `Số dòng: [10 ▾]` native `<select>`;
  - when the filtered set fits in one page, still render the footer with the count, but hide the page buttons (footer height stays the same).
- On page change: if the table top is above the viewport (under the sticky header), scroll it into view (`scroll-margin-top` = header height); keep focus on the clicked pager control.
- Format every count with `Intl.NumberFormat('vi-VN')` (add `formatCount` to `src/lib/format.ts`): header subtitle, tabs, summary cards, print button.

### 4.3 Table: fixed rows, min-height, no jumps, mobile (fixes #2, #8, #9, #10, #12)

- `index.css` + `RecordTable.tsx`:
  - row height fixed: `--row-h: 56px` (`td { height: var(--row-h) }`). Reason cell: single line, `text-overflow: ellipsis`, `title={full reason}`; keep the `(+n)` suffix outside the clipped span so it is always visible. Full list stays in the details modal.
  - table body area `min-height: calc(10 * var(--row-h))` on a wrapper around the `<table>` (header row excluded). The empty state ("Không tìm thấy hồ sơ phù hợp.") is centered inside that reserved area and gets a secondary button **"Xóa bộ lọc"** (resets status + q).
  - `table-layout: fixed` with the existing column widths so column widths don't change between pages/filters.
  - Add a selection checkbox column first (see 4.5). Only `ready` rows get an enabled checkbox; others render an empty cell (not a disabled checkbox).
- Tabs: keep `font-weight: 500` for both states; active = ink colour + 2px emerald-deep underline only. Show the count on every tab: `Sẵn sàng (3)` … **but** keep the accessible names the tests use — put counts in a `<span aria-hidden>` and leave `aria-label` = plain label for status tabs, and keep the "Tất cả (8)" accessible name as is.
- Summary cards: `aria-pressed` + active style (ink 1px border + `canvas-soft` bg) when `status` matches; clicking the active card returns to `all`. Numbers use `tabular-nums`.
- Mobile ≤ 640px:
  - summary cards: 3-column compact grid (icon above number, label below, 13px label), height ≤ 96px;
  - tabs: horizontally scrollable with a right-edge fade (`mask-image`) and `scroll-snap`; active tab scrolled into view;
  - table → card rows via CSS on the same `<table>` (hide `thead` visually, `tr` as grid: row 1 code + badge, row 2 date, row 3 reason (2-line clamp), row 4 action right-aligned; checkbox top-right). Remove the "Vuốt ngang bảng…" hint. Min-height rule is disabled on mobile (cards have variable height there; jumping is acceptable on a single column).
  - page-number buttons collapse to `‹  3 / 100  ›`.

### 4.4 Back-button rules (fixes #5)

One small component `src/components/ui/BackLink.tsx`: `<BackLink fallback="/" label="Quay lại danh sách" />`.
- If `location.state?.from` exists (set by the list when linking out), render a link to that exact `from` (pathname + search) and on click call `navigate(-1)` when the previous history entry is that list (track with `location.state.from` + `window.history.state?.idx > 0`), so ScrollRestoration restores the scroll position; otherwise `navigate(from)`.
- Without state (direct URL, reload): link to `fallback`.
- Look: secondary button style on report/print toolbar (as today), text style with `ArrowLeft` 16px on the upload page (as today). Same label everywhere: **"Quay lại danh sách"**.
- Where it is used:
  - `RecordTable` "Xem báo cáo" links pass `state={{ from: location.pathname + location.search }}`.
  - "Nhập tệp kết quả" link on the list passes the same state.
  - Print navigation from the list passes the same state.
  - `ReportPage` (single + print) and `UploadPage` use `BackLink`.
- After a successful import, navigate to `/` with `replace: true` (back from the list should not land on a stale upload form) and drop old query params (new batch = page 1, status all).
- Browser Back must behave the same as the button (covered by ScrollRestoration + URL state).

### 4.5 Batch print redesign (fixes #4)

Constant `MAX_PRINT_BATCH = 50` in `src/features/reports/print.ts`.

Records toolbar right side:
- Default: primary button **"In tất cả báo cáo sẵn sàng (N)"** where N = number of ready records **in the whole batch** (unchanged meaning, keeps test).
  - N ≤ 50 → navigate to `/print` directly (current behaviour).
  - N > 50 → open `PrintBatchModal` (below).
- When 1+ rows are selected (checkbox column), the toolbar right side becomes a **selection bar**, same height so nothing jumps: `Đã chọn 5 hồ sơ` · secondary `Bỏ chọn` · primary `In 5 báo cáo`. Header checkbox selects/deselects all *ready rows on the current page* (indeterminate state supported). Selection survives page changes, is cleared on new import, and is capped at 50 (checkboxes beyond that are disabled with a tooltip "Tối đa 50 báo cáo mỗi lần in").
- `PrintBatchModal` (reuse `Modal`, wide): title "In báo cáo sẵn sàng"; text "Có 667 báo cáo sẵn sàng. Để trình duyệt in ổn định, báo cáo được chia thành 14 phần, mỗi phần tối đa 50 trang A4."; a list of parts, each row: `Phần 3` · `BGT-0101 → BGT-0150` · `50 báo cáo` · secondary button `Mở để in`. Scrollable list area max-height 50vh. Footer hint: "Mẹo: chọn khổ A4, tắt đầu trang/chân trang của trình duyệt."
- Print route `/print`: reads either `?part=k` (1-based; slice of all ready records in batch order, size 50) or a selection from `BatchProvider` (`printSelection: string[]`, set before navigating; add to context). No param and no selection → all ready records if ≤ 50, otherwise redirect to part 1. Invalid part → existing `RecoveryState`.
- Print toolbar (sticky): `BackLink` · centre text `Phần 3/14 · 50 báo cáo` (or `5 báo cáo đã chọn`) · prev/next part buttons when in part mode · primary `In / Lưu PDF (50)`.
- Progressive render (see 4.6) so the page never blocks; print button disabled until all sheets are mounted and `document.fonts.ready` resolved.

### 4.6 Loading states

- **CSV import** (`UploadPage.tsx`, `lab-processing.ts` untouched): move parsing into a module worker `src/lib/lab-processing.worker.ts` (`new Worker(new URL('./lab-processing.worker.ts', import.meta.url), { type: 'module' })`) that calls `processLabCsv` and posts back the records; fallback to the current synchronous call if `Worker` is unavailable or throws. Remove the artificial `setTimeout(80)`. While busy: button shows spinner + "Đang kiểm tra dữ liệu…", dropzone and "Đổi tệp"/"Dùng tệp mẫu" disabled, a one-line status under the button `Đang kiểm tra 1.000 dòng…` (row count = line count − 1, computed cheaply before posting). Errors still go to the existing `error-banner`.
- **Lazy report/print route**: `ReportSkeleton` = sticky toolbar placeholders + one A4-proportioned sheet with grey blocks (title bar, two big number blocks, bar, 9 table rows), `#ededed` blocks, subtle shimmer (disabled under reduced motion). Same outer size as the real sheet to avoid shift.
- **Print preparation**: render sheets in chunks of 5 per animation frame; show `Đang chuẩn bị báo cáo 15/50…` with a thin progress bar in the toolbar; real sheet slots get a fixed A4 aspect placeholder until mounted.
- **Print button** on single report: while awaiting `document.fonts.ready`, show spinner + "Đang chuẩn bị…", disabled.
- No skeleton on the records list itself — data is already in memory; a fake loading delay is not allowed.

### 4.7 Count-up animation

- New hook `src/hooks/useCountUp.ts`: `useCountUp(target: number, { duration = 700, decimals = 0 })` → animated number; rAF loop, easeOutCubic; starts from 0 on first mount and from the previous value on change; returns `target` immediately if `matchMedia('(prefers-reduced-motion: reduce)')` matches; snaps to `target` on `beforeprint`.
- Component `src/components/ui/AnimatedNumber.tsx`: renders the animated value inside `<span aria-hidden="true" class="tabular-nums">` plus `<span class="sr-only">{final formatted}</span>`; accepts a `format` fn (`formatCount`, `formatAge`). Reserve width with `min-width: <final string length>ch` to avoid jitter.
- Use on: summary-card counts; `AgeComparison` chronological + biological age **only on the single-report screen** (pass `animate` prop from `ReportPage` when not batch print). Batch print renders final values directly. The `.age-range` bar may grow in with a CSS `transform: scaleX` keyframe (origin left, 600ms) — already neutralised in print by the existing `@media print` / reduced-motion rules; verify.

### 4.8 Global layout-shift fixes (fixes #1, #7)

- `html { scrollbar-gutter: stable; }` in `@layer base`, so modal `overflow: hidden` and short/long pages don't shift content horizontally.
- `.app-header`: `sticky top-0 z-40 bg-white` (no translucency/blur, per design) + existing bottom hairline; height fixed 56px.
- `.report-actions`: becomes a full-width sticky toolbar (`top: 0`, white bg, bottom hairline, inner content max-width 816px), hidden in print (already `.no-print`).
- Records table card: `scroll-margin-top: 72px`.
- Selection bar and default toolbar share one fixed-height container (40px) — swapping them must not move the table.

## 5. Tests

Run all, fix until green:

```
npm run build
npm test
npm run test:e2e
```

Notes:
- A dev server may already be running on 127.0.0.1:5173 (Playwright reuses it). That is this project; leave it running.
- Update existing e2e only where behaviour intentionally changed (e.g. removed "Vuốt ngang" hint). Keep the PDF one-page assertions passing.
- Add e2e tests (new file `tests/ux.spec.ts`):
  1. Import a generated 1,000-row CSV (build it in the test from `src/data/lab_batch.csv` rows with unique `client_code`s) → 10 data rows visible, `Hiển thị 1–10 trong 1.000 hồ sơ`, `document.documentElement.scrollHeight < 1600` at 1440×900.
  2. Table card height is identical (±1px) for tabs "Tất cả", "Thiếu dữ liệu", "Sẵn sàng" and for a no-match search (sample data).
  3. Go to `?status=ready&page=2` (1,000-row batch), scroll down, open "Xem báo cáo", click "Quay lại danh sách" → URL keeps `status=ready&page=2`, active tab "Sẵn sàng", scrollY restored (±50px). Same with `page.goBack()`.
  4. Header is sticky: after scrolling 800px, `.app-header` `getBoundingClientRect().top === 0`.
  5. 1,000-row batch → click "In tất cả báo cáo sẵn sàng (…)" → modal lists parts; "Mở để in" on part 2 → ≤ 50 `article`s and toolbar shows "Phần 2/".
  6. Select 2 ready rows → selection bar → "In 2 báo cáo" → exactly 2 `article`s.
  7. Opening the help modal does not change `document.querySelector('main').getBoundingClientRect().left`.
- Unit tests (Vitest, node): page-range helper (ellipsis logic) and `useRecordQuery` parsing/clamping logic — extract the pure functions into `src/features/records/pagination.ts` and test them in `pagination.test.ts`.

## 6. Out of scope — do not touch

- `src/lib/lab-processing.ts`, `src/lib/phenoage.ts`, `src/lib/biomarkers.ts` logic and their tests (worker only *imports* `processLabCsv`).
- Printed report content/wording and the `@media print` sizing (only add what 4.7 requires).
- Persistence across reload, backend, auth, new npm dependencies.
- `docs/` other than this plan; do not regenerate `output/` assets by hand.
- Do not commit during implementation (superseded by the user's subsequent request to commit the completed work).

## 7. Implementation verification

- Implemented and checked against the criteria above: **57 unit tests**, **44 Playwright tests**, and the production build pass.
- The generated 1,000-row fixture renders 10 records initially, has fixed 56px desktop rows, and remains below the 1,600px page-height limit. Page sizes 25/50 reserve their full body area even when a filter leaves fewer records.
- Tests cover browser Back and the back link restoring list query/scroll, fast successive query updates, search/pager focus, sticky headers, stable modal/selection layouts, mobile pagination and reachable tabs.
- Print tests cover splitting large batches into parts, at most 50 mounted reports, selected records across pages, progress, lazy loading, invalid parts, final animated numbers in print, browser printing during preparation, and one-page A4 PDFs.
- CSV validation/math and their original tests remain unchanged. Worker tests also cover cancellation, validation errors, infrastructure failure, and unsupported browsers.
- The existing dev server is left running. Implementation was initially left uncommitted; the user subsequently requested local commits. Pushing is a separate step.
