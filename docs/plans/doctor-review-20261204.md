# Plan — Doctor review screen + "Duyệt" gate + connected navigation

Date: 2026-12-04 · Plan: Claude · Implementer: Codex
Brief §2.2: "Màn hình bác sĩ: xem số liệu và đơn vị gốc, các cờ; bác sĩ bấm 'Duyệt' thì báo cáo mới in được."
Builds on the committed work (records list with pagination/selection, print center, brief-rule fixes).

## 1. Goal

1. A full **doctor review page** per record: original values and units, converted values, plausible range, flags, issues, computed ages, and a report preview.
2. **Approval gate**: a ready report can be previewed but can only be printed after the doctor clicks **Duyệt**. Batch printing only contains approved reports.
3. Pages feel **connected**: one shared header with navigation on every page, consistent toolbars, cross-links (list ⇄ review ⇄ report ⇄ print), previous/next record navigation, and return links that come back to where the doctor was.

### Acceptance criteria

- [ ] `/records/:recordId` shows the review page for any record (ready, missing, review). Unknown id → existing "Không tìm thấy" recovery.
- [ ] Review page lists, for all 9 markers: original value, original unit, converted value + standard unit, plausible range, and a per-row state (Hợp lệ / Ngoài miền / Thiếu / Không phải số / Đơn vị không hỗ trợ / Cờ).
- [ ] Ready records show chronological age, biological age (the doctor screen may say "PhenoAge"), difference (same displayed rounding as the report), the flags that will appear on the report, and a scaled preview of the A4 report.
- [ ] Ready + not approved: primary button **Duyệt báo cáo**. Approved: "Đã duyệt lúc HH:mm" + **Bỏ duyệt** (secondary) + primary **Xem báo cáo**. Non-ready records have no approve button, only the issue list and the guidance to fix the source file.
- [ ] `/reports/:id` of a ready but unapproved record: report visible, print button disabled, banner "Báo cáo chưa được bác sĩ duyệt" with a link to the review page. Approved: prints as today.
- [ ] `/print` and the list's batch print contain **only approved** reports. Parts (50 per part) are computed over approved reports.
- [ ] Shared header (brand · Hồ sơ · Nhập tệp · In báo cáo (N) · Hướng dẫn) on list, upload, review, report, print and 404 pages, with the current section highlighted; hidden in print.
- [ ] Approvals reset when a new file is imported (same rule as selections). In-memory only, no persistence, no backend.
- [ ] `npm run build`, `npm test`, `npm run test:e2e` pass.

## 2. Design (follow `docs/design/DESIGN.md`)

White canvas, near-black ink, hairline `#dfdfdf` borders, 12px card radius, 6px buttons, weight ≤ 600, no gradients. **One emerald filled button per viewport** (dark text on emerald). Status tints = existing `.status-ready/.status-missing/.status-review`. Approval uses neutral styling, not a new colour:
- `Đã duyệt` tag: white bg, 1px ink border, `Check` icon, ink text, 13px, full radius.
- `Chờ duyệt` tag: `canvas-soft` bg, 1px `#c7c7c7` border, muted text, `Clock` icon.

### 2.1 Shared header (`src/components/layout/Header.tsx`)

`[● PhenoAge Report]   Hồ sơ   Nhập tệp   In báo cáo (2)                    Hướng dẫn`
- Links are `NavLink`s; active = ink text + 2px emerald-deep underline (same style as list tabs); inactive = muted.
- "Hồ sơ" is active on `/` and `/records/*` and `/reports/*`; "Nhập tệp" on `/upload`; "In báo cáo" on `/print`.
- "In báo cáo (N)": N = approved count; when N = 0 the link is still visible but leads to `/print`, which shows the existing empty recovery with a new text (§3.6).
- "Hồ sơ" link returns to the last list URL the doctor used (store the last `/` + search in `BatchProvider` as `lastListUrl`, updated by `RecordsPage`); fallback `/`.
- Mobile (< 640px): the three links move into a second header row, horizontally scrollable, same style as tabs. Header stays sticky.
- Render the header on **all** pages: move report and print routes under `PageLayout` (or render `<Header />` inside them). The print center layout must subtract the header height (CSS variable `--header-h: 56px`, desktop; 100px on mobile when it wraps).
- Help modal steps: update to 4 steps: Nhập tệp → Kiểm tra danh sách → Mở hồ sơ, xem số liệu gốc và bấm Duyệt → In báo cáo đã duyệt.

### 2.2 Records list changes

- **Status column**: for ready rows render `StatusBadge` + approval tag (`Đã duyệt` / `Chờ duyệt`) on the same line (wrap allowed on mobile card layout).
- **Action column** (keep accessible names used by tests where noted):
  - approved → `Xem báo cáo →` (link to report, unchanged name);
  - ready, not approved → `Xem và duyệt →` (link to `/records/:id`);
  - missing / review → `Xem chi tiết →` (now a **link** to `/records/:id`; the `RecordDetails` modal is removed).
  - All links carry `state={{ from, fromIndex }}` as today so return links restore the list.
- **Summary card "Sẵn sàng"**: sub-line `2/3 đã duyệt` under the label (muted, 13px).
- **Toolbar print button**: label `In báo cáo đã duyệt (N)`; disabled when N = 0 with `title="Chưa có báo cáo nào được duyệt"`. When ready-unapproved > 0, show a muted text button before it: `3 hồ sơ chờ duyệt` → sets the list filter to Sẵn sàng (status=ready). > 50 approved → existing parts modal, computed over approved.
- **Selection bar** (selection is still for ready rows only, max 50): `Đã chọn k hồ sơ` · `Bỏ chọn` · secondary `Duyệt u hồ sơ` (only if u = selected-and-unapproved > 0) · primary `In a báo cáo` (a = selected-and-approved; disabled if 0). `Duyệt u hồ sơ` opens a confirm `Modal`: title "Duyệt u báo cáo", text "Anh/Chị xác nhận đã xem số liệu gốc và các cờ của các hồ sơ sau:", list of client codes (scrollable, max 40vh), buttons `Hủy` / primary `Xác nhận duyệt`. After confirming: toast (§2.5).

### 2.3 Review page `/records/:recordId` (new `src/features/review/ReviewPage.tsx` + components in `src/features/review/components/`)

Layout desktop (max-width 1376px like the list, two columns ≥ 1024px: main 1fr + right rail 360px):

```
Header (shared)
┌ toolbar (sticky under header) ───────────────────────────────────────────────────┐
│ ← Quay lại danh sách      ‹ BGT-001   Hồ sơ 2/8   BGT-004 ›      [Duyệt báo cáo] │
└──────────────────────────────────────────────────────────────────────────────────┘
BGT-003 · Lê Thị Ví Dụ                                  [✓ Sẵn sàng] [Chờ duyệt]
Ngày sinh 05/01/1972 · Nữ · Lấy mẫu 22/11/2026 · Bản ghi 3
┌ main ──────────────────────────────────────────┐ ┌ right rail ───────────────────┐
│ Kết quả tính (ready only)                      │ │ Xem trước báo cáo             │
│  Tuổi theo năm sinh 54,9 │ Tuổi sinh học        │ │ [scaled A4 HealthReport]      │
│  (PhenoAge) 41,0 │ Chênh lệch −13,9 năm         │ │ Mở báo cáo →                  │
│                                                │ │                               │
│ Số liệu xét nghiệm                             │ │ Điều nên trao đổi với bác sĩ   │
│  Chỉ số | Giá trị gốc | Đơn vị gốc | Quy đổi   │ │  (flags, as on the report)    │
│  | Miền hợp lý | Đánh giá                       │ │                               │
│  9 rows                                        │ │ Duyệt (status card)           │
│                                                │ │                               │
│ Vấn đề cần xử lý (non-ready only, full list)   │ │                               │
└────────────────────────────────────────────────┘ └───────────────────────────────┘
```

- **Toolbar**: `BackLink` (label `Quay lại danh sách`, returns to `state.from` or `lastListUrl`), record navigator `‹ prevCode · Hồ sơ i/n · nextCode ›` over the **current list order** (the filtered list from the URL the doctor came from: parse `state.from` search with `parseRecordQuery`, apply the same filter as the list; fallback: whole batch order). Keyboard: `[` / `]` or `J` / `K` for prev/next (not arrows, to avoid conflicts with tables/inputs); hint text muted. Right side: the single primary action:
  - ready + unapproved → `Duyệt báo cáo` (emerald). Secondary text button next to it: `Duyệt và mở hồ sơ chờ duyệt tiếp theo` (only when another unapproved ready record exists in the current order).
  - ready + approved → `Xem báo cáo` (emerald, link to report with `state.from` = this review URL) and a secondary `Bỏ duyệt`.
  - not ready → no primary button.
- **Identity block**: client code (h1, 28px, weight 600), name (doctor screen may show it), DOB, sex (F → Nữ, M → Nam, other → raw value), sample date, record number. **Do not show the phone number.** Status badge + approval tag.
- **Kết quả tính** (ready only): three stat cells (hairline-separated): `Tuổi theo năm sinh`, `Tuổi sinh học (PhenoAge)`, `Chênh lệch` — values from the same displayed-rounding helpers as `AgeComparison` (`round1`), with `±` sign.
- **Số liệu xét nghiệm** table (`ReviewBiomarkerTable.tsx`), one row per `BIOMARKERS` entry:
  - `Chỉ số` (label) · `Giá trị gốc` (`record.raw[key]` or `Chưa có`) · `Đơn vị gốc` (`record.raw[unitColumn]` or the fixed unit for markers without a unit column; `—` if missing) · `Quy đổi` (`formatNumber(values[key]) + unit`, or `—`) · `Miền hợp lý` (`min–max unit`) · `Đánh giá` tag.
  - Đánh giá derives from `record.issues` by `field` (issue for the marker key or its unit column) and `record.flags`: priority Thiếu (missing) > Không phải số / Đơn vị không hỗ trợ / Ngoài miền (review) > Cờ (value triggers a doctor flag; amber tint) > Hợp lệ (muted text with check). To know which marker a flag belongs to, add **`flagMarker(values)`-free mapping in the review feature**: reuse the thresholds by importing a new exported helper from `lab-processing.ts` — `getDoctorFlagDetails(values): { key: BiomarkerKey; message: string }[]` — and make `getDoctorFlags` return `getDoctorFlagDetails(values).map(d => d.message)` so the texts and thresholds stay single-sourced. Existing flag tests must stay green unchanged.
  - Rows with a converted value show the conversion factor on hover/title when the unit differs (e.g. `4,1 g/dL × 10 = 41 g/L`).
- **Vấn đề cần xử lý** (non-ready only): full `record.issues` list (messages, not short forms), same visual as the old modal box, and the existing guidance sentence ("Vui lòng kiểm tra với phòng xét nghiệm, cập nhật tệp nguồn rồi nhập lại…").
- **Right rail** (ready only): `Xem trước báo cáo` card with the A4 `HealthReport` scaled to the rail width (reuse the fitting logic of `print-center/PrintPreview.tsx` — extract a small `ScaledSheet` component if needed), `Mở báo cáo →` link; flags card (same texts as the report); approval card: `Chờ duyệt` explanation "Báo cáo chỉ in được sau khi bác sĩ duyệt." or `Đã duyệt lúc 11:52, 04/12/2026`.
- Tablet/mobile (< 1024px): single column; right rail moves below the table; the preview card collapses to a `Mở báo cáo →` link plus a small thumbnail (max-height 320px). The toolbar wraps: back + primary action on row 1, record navigator on row 2. Table becomes card rows on ≤ 640px (same CSS-only technique as the records table, keep `<table>` semantics).
- Page title: `Hồ sơ BGT-003 · PhenoAge Report`.

### 2.4 Report page and print center

- `/reports/:id`, ready + unapproved: amber-free neutral banner at the top of the sheet area (no-print): `Báo cáo chưa được bác sĩ duyệt. Chỉ in được sau khi duyệt.` + link button `Mở màn hình duyệt` (to `/records/:id`, carrying the current `state.from`). Print button disabled with title `Cần bác sĩ duyệt trước khi in`. Also block `Ctrl+P` output: add class `report-unapproved` to `<main>` and in `@media print` hide `.report-unapproved .report-sheet` and show a one-line print-only text `Báo cáo chưa được duyệt.` instead.
- Report toolbar gets a secondary link `Số liệu gốc` → `/records/:id` (so the doctor can jump back to the review). `BackLink` label: if `state.from` starts with `/records/`, label `Quay lại hồ sơ`; otherwise `Quay lại danh sách`.
- `/print`: resolve records from **approved** ready records (parts, selection, default). Print center sidebar rows show the `Đã duyệt` tag only implicitly (all are approved) — no change there. If there are ready-but-unapproved records, show a muted line at the top of the sidebar: `3 báo cáo chờ duyệt không có trong danh sách in` with a link to `/?status=ready`.

### 2.5 Approval state + toast

- `BatchProvider`: `approvals: Record<string, { approvedAt: Date }>`; `approve(ids: string[])`, `unapprove(id: string)`; `isApproved(id)`; cleared in `setBatch` (with selections). Only ids of `ready` records may be approved (guard in `approve`).
- Also expose `lastListUrl` / `setLastListUrl` (§2.1).
- New `src/components/ui/Toast.tsx` + small provider (in `BatchProvider` or its own `ToastProvider` wrapping the router): bottom-centre, ink bg `#171717`, white text, 6px radius, Level-2 shadow, auto-hide 5s, `role="status"`, optional action button (`Hoàn tác`). Used for: `Đã duyệt BGT-003` (+ Hoàn tác → unapprove), `Đã duyệt 5 hồ sơ` (+ Hoàn tác), `Đã bỏ duyệt BGT-003`. Respect reduced motion (no slide).

## 3. Implementation steps

1. `lab-processing.ts`: add `getDoctorFlagDetails`, make `getDoctorFlags` derive from it (texts/thresholds unchanged). Unit test the new function (keys + messages for the 4 flags).
2. `BatchProvider`: approvals, `lastListUrl`, reset rules. Unit-test pure helpers if extracted.
3. Routes/paths: `PATHS.review = '/records/:recordId'`, `reviewPath(id)`. Keep `/records` (no id) redirecting to `/`. Render the shared header on every page (§2.1). Update `docs/ROUTING.md`.
4. Header with nav + help text update.
5. Review page and components (§2.3). Delete `RecordDetails.tsx` and its usage.
6. Records list changes (§2.2) incl. selection bar approve flow + confirm modal + toast.
7. Report page gate + toolbar link + print-blocking CSS (§2.4).
8. Print center: approved-only resolution + sidebar notice. Print button in list uses approved counts; parts modal uses approved records.
9. Toast component.
10. README "Sử dụng" section: describe the approval step (do **not** touch any "Docker" section — Claude adds it). Update the last README paragraph that says the approval workflow does not exist.
11. CSS in `index.css` under `/* Header nav */`, `/* Review page */`, `/* Toast */` blocks; existing tokens only.

## 4. Tests

```
npm run build
npm test
npm run test:e2e
```

Update existing tests where behaviour intentionally changed:
- Flows that print or call `page.pdf()` on reports/batch must approve first. Add a helper in `tests/helpers.ts`: `approve(page, codes)` that opens `/records/:id` via the list link `Xem và duyệt` and clicks `Duyệt báo cáo` (or uses selection + `Duyệt u hồ sơ` for many). **Keep every PDF one-page / page-count assertion.**
- `In tất cả báo cáo sẵn sàng (N)` → `In báo cáo đã duyệt (N)`.
- The "Xem chi tiết" dialog test → now navigates to `/records/:id` and checks `Thiếu RDW.` on the page.
- 1,000-row tests: approve via selection in pages of 50, or add a test-only shortcut? **No test-only code in the app.** Use the selection bar: select all on page (size 50) → `Duyệt 50 hồ sơ` → confirm, repeated as needed (keep test run time reasonable: approve 2 pages = 100 reports for the parts test and assert `Phần 1/2`).

New e2e `tests/review.spec.ts`:
1. Sample: BGT-003 `Xem và duyệt` → review page shows 9 rows with original value/unit/converted/range; albumin row for BGT-002-like data shows `g/dL` original and converted `g/L` (use BGT-002 record: original `4,1 g/dL` → `41 g/L`); no phone number text on the page (`+84-000` absent).
2. Report of unapproved BGT-003 → banner visible, print button disabled; `page.emulateMedia({ media: 'print' })` → `.report-sheet` hidden.
3. Approve on review page → toast `Đã duyệt BGT-003` → `Xem báo cáo` → print button enabled → `page.pdf()` 1 page. `Hoàn tác` in toast reverts to `Chờ duyệt`.
4. Prev/next navigator follows the list filter: come from `?status=ready` → navigator shows `Hồ sơ 1/3`, next goes to BGT-003, then BGT-004.
5. List: selection bar `Duyệt 2 hồ sơ` → confirm modal lists codes → after confirm both rows show `Đã duyệt`, button `In báo cáo đã duyệt (2)` → print center has 2 sheets in `.print-sheets`.
6. Header: nav link `Hồ sơ` active on review/report pages; `In báo cáo (N)` count updates after approving; after a new import approvals reset to 0.
7. BGT-006 (missing) review page: no approve button, issue `Thiếu RDW.` visible, RDW row tagged `Thiếu`.
8. BGT-004 review: rows with flags tagged `Cờ` (BGT-004 has 3 flags) and the flags card lists the same 3 texts as the report.
9. Mobile 390×844: review page has no horizontal overflow; primary action reachable without horizontal scroll.

## 5. Out of scope — do not touch

- Validation conditions, statuses, conversion factors, ranges, flag thresholds/texts, formula (`phenoage.ts`, `biomarkers.ts`); `lab-processing.ts` only gets `getDoctorFlagDetails` with `getDoctorFlags` derived from it.
- Printed report content and A4 sizing (`HealthReport` and its print CSS), except the unapproved print-block rule.
- `package.json` scripts, `playwright.config.ts`, `vite.config.ts`, `Dockerfile`, `docker/`, `.dockerignore`. If the sandbox needs flags, pass them on the command line only.
- No persistence, backend, new npm dependencies.
- Do not commit.
