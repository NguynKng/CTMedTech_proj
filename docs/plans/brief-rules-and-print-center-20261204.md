# Plan — Brief-rule fixes + "Print center" for batch printing

Date: 2026-12-04 · Plan: Claude · Implementer: Codex
Builds on `docs/plans/ui-ux-improvements-20261204.md` (already implemented, tests green).

## 1. Goal

A. Close the remaining gaps between the website and the brief (`docs/brief/Bai tap thuc hanh vong 2.pdf`, §2.1, §4.3–4.6).
B. Replace the batch print page (`/print`) — today a long vertical stack of up to 50 A4 sheets the doctor must scroll through — with a **print center**: a list of reports on the left, one A4 page previewed at a time that fits the screen (no scrolling), quick navigation, and the ability to leave a report out before printing.

### Acceptance criteria

- [x] Client report heading uses "Anh/Chị", never "bạn" (§4.5).
- [x] Printed report: every body text ≥ 12pt, including the disclaimer (§4.5). Each report still prints on exactly **one** A4 page (existing PDF tests stay green).
- [x] The age difference shown on the report always equals the two displayed (1-decimal) ages subtracted.
- [x] The records list states the reason for every non-ready record **without cutting it off** at ≥ 1024px wide (§2.1.2); missing metrics are listed together ("Thiếu: CRP, RDW").
- [x] Wording when the biological age is higher stays calm, without diagnosis or promises (§4.5).
- [x] `/print` shows one fitted A4 preview + a report list; ←/→ keys and Prev/Next switch reports; nothing in the preview area needs vertical scrolling at 1280×800 or larger.
- [x] Doctor can untick reports to leave them out; the print button count and the printed PDF follow it.
- [x] Printing (button or Ctrl+P) outputs every included report, one per A4 page, in list order.
- [x] Mobile (≤ 768px) usable: report picker on top, preview scaled to the width.
- [x] `npm run build`, `npm test`, `npm run test:e2e` pass.

## 2. Findings (verified in code and in the browser)

| # | Brief rule | Problem | Where |
|---|---|---|---|
| R1 | §4.5 "Xưng Anh/Chị" | Heading is "Báo cáo tuổi sinh học của **bạn**". | `HealthReport.tsx` |
| R2 | §4.5 "phần thân từ 12 pt" | Print CSS: `.report-footer` (disclaimer) 10pt, `.report-header > p` (mã khách, ngày) 9pt. | `index.css` `@media print` |
| R3 | §4.3 display rounding | Difference uses unrounded values: e.g. 58,64 / 48,36 → shows 58,6 and 48,4 but "10,3 năm". A 60-year-old will do the subtraction. | `AgeComparison.tsx` |
| R4 | §2.1.2 "nói rõ vì sao" | With the fixed 56px rows, the reason is cut with "…" for 4 of 5 review records at 1280px (BGT-002 ×2, BGT-005, BGT-007). The full text is only in a tooltip/modal. | `RecordTable.tsx`, `index.css` |
| R5 | §4.5 "không làm khách hoảng sợ" | When the biological age is higher the sentence ends bluntly ("cao hơn khoảng X năm…"). | `AgeComparison.tsx` |

Checked and **fine** (do not change): unit normalisation and conversion factors (§4.2), formula and 365.25-day age, 1-decimal display (§4.3), plausible ranges and the four flag thresholds/texts (§4.4), no "PhenoAge" or banned words on the client report (the app header/titles are doctor screens, which are allowed), name only on the client's own report, URLs use the client code (no name), no `console.*` with personal data, generated files git-ignored (§4.6).

## 3. Context

- Stack and design rules: see the previous plan §3 and `docs/design/DESIGN.md` (white canvas, one emerald filled button per viewport with dark text, 6px buttons, 12px cards, hairlines `#dfdfdf`, no gradients, soft shadows only, weight ≤ 600).
- Relevant files: `src/features/reports/ReportPage.tsx` (contains `PreparedReports`, progressive mounting, `beforeprint` flush, part navigation), `components/HealthReport.tsx`, `AgeComparison.tsx`, `ReportSkeleton.tsx`, `print.ts` (`MAX_PRINT_BATCH = 50`), `src/app/providers/BatchProvider.tsx` (`printSelection`), `src/components/ui/BackLink.tsx`, `src/lib/format.ts`, `src/styles/index.css`.
- `/print` input stays the same: `?part=k` or `printSelection` from the provider; > 50 ready without part → redirect to part 1; invalid part → recovery. Keep that logic.
- The single-report route `/reports/:id` keeps its current layout (one sheet, scrolls normally). Only `/print` gets the print center.
- Tests that count `getByRole('article')` on `/print` (`tests/app.spec.ts:61`, `tests/ux.spec.ts:90,95,106,257,265`) will change meaning — see §5.

## 4. Steps

### 4.1 Brief-rule fixes

**R1** `HealthReport.tsx`: heading → `Báo cáo tuổi sinh học của Anh/Chị`. Update any test/assertion that looks for the old heading text ("Báo cáo tuổi sinh học của bạn" is used in `tests/app.spec.ts` and `tests/ux.spec.ts` — update them).

**R2** `index.css` `@media print`:
- `.report-footer` → 12pt (both paragraphs), line-height 1.35.
- `.report-header > p` → 11pt (metadata line, not body text, but readable).
- Recover the space by tightening, in this order, until each report fits one A4 page again: `.age-scale` height/margins, `.report-section` margin-top 14px → 10px, `.biomarker-table` cell padding 5px → 4px vertical, `.report-title` margin. **Do not** reduce any body text below 12pt. Check with the existing PDF page-count tests on BGT-001/003/004 **and** on a report with 3 doctor flags (BGT-004 has 3) — that is the tallest case.

**R3** `AgeComparison.tsx`: compute `shownChrono = round1(chronologicalAge)`, `shownBio = round1(biologicalAge)`, `shownDiff = round1(shownBio - shownChrono)` (helper `round1` in `src/lib/format.ts`, half away from zero, float-safe via `Math.round((x + Number.EPSILON) * 10) / 10` with sign handling). Use `shownDiff` for the sentence, the "nearly equal" check (`shownDiff === 0`) and the bar range width. Markers keep their exact positions. Do **not** change `phenoage.ts` or the stored result. Add a unit test for the helper and the 58.64 / 48.36 case.

**R4** reasons in the list, without touching validation logic:
- `src/types/lab.ts`: add optional `short?: string` to `RecordIssue`.
- `src/lib/lab-processing.ts`: when calling `addIssue`, also pass a short form. **Only add the text; do not change any condition, status, order or existing `message`.** Short forms:
  - duplicate → `Trùng mã khách và ngày lấy mẫu`
  - non-numeric → `${label} “${source}” không phải số đo chính xác`
  - out of range → `${label} ${value} ${unit} ngoài miền ${min}–${max}`
  - unsupported unit → `Đơn vị ${label} “${rawUnit}” không hỗ trợ`
  - invalid / future / before-birth dates → keep as is (already short)
  - missing items → `short` = the bare label (e.g. `RDW`, `ngày sinh`, `đơn vị CRP`) so the UI can join them.
- New `src/features/records/reason.ts` → `reasonSummary(record): { text: string; extra: number }`:
  - status `missing`: `Thiếu: ${missingShorts.join(', ')}` (all missing items in one line).
  - status `review`: first review issue's `short ?? message`; `extra` = remaining review issues + (missing issues ? 1 : 0).
  - unit-test it with the sample CSV records (BGT-002, 005, 006, 007).
- `RecordTable.tsx`: show `reasonSummary` text; `(+n)` stays visible outside the clamp; full list still in `title` and in the details modal.
- CSS: row height 56px → **64px**; reason cell `-webkit-line-clamp: 2` instead of one-line ellipsis. Update the reserved min-height (`10 × 64px`) and any test that hard-codes 56. Requirement: at 1024, 1280 and 1440px wide no sample reason is clamped (add an e2e check: for each `.reason-cell` text element, `scrollHeight <= clientHeight + 1`).

**R5** `AgeComparison.tsx`, when `shownDiff > 0` append a second, calm sentence in the insight box: `Đây là ước tính tại thời điểm lấy mẫu. Anh/Chị có thể trao đổi với bác sĩ về chế độ ăn uống, vận động và giấc ngủ phù hợp.` When `shownDiff < 0` or `0`, keep the current text. No banned words (§4.5: trẻ hóa, đảo ngược tuổi, chống lão hóa, anti-aging); add a unit/e2e check that the rendered report text contains none of them and does not contain "PhenoAge".

### 4.2 Print center (`/print`)

Replace the body of `PreparedReports` when `batchPrint` is true with a new component `src/features/reports/print-center/PrintCenter.tsx` (+ small subcomponents in the same folder). Keep `ReportPage` routing/part/selection logic as is and pass it the resolved `records`, `part`, `parts`, `selected`.

**Layout (desktop ≥ 1024px)** — full viewport height below the sticky toolbar, no page scroll:

```
┌ toolbar (sticky, 64px) ────────────────────────────────────────────────────────┐
│ ← Quay lại danh sách │ In báo cáo · Phần 2/14 ‹ › │ 48/50 được chọn │ [In / Lưu PDF (48)] │
├ sidebar 320px ───────────────┬ preview ───────────────────────────────────────────┤
│ 🔍 Tìm mã khách…             │                                                  │
│ ☑ Chọn tất cả (48/50)        │        ┌──────────── A4 sheet ────────────┐       │
│ ─────────────────────────── │        │  (scaled to fit height & width)   │       │
│ ☑ BGT-0101 · 20/11/2026      │        │                                   │       │
│   −10,2 năm · 1 lưu ý   ●    │        └───────────────────────────────────┘       │
│ ☑ BGT-0102 …   (active row)  │     ‹ Trước   Báo cáo 3 / 50   Sau ›   [Vừa trang ▾] │
│ ☐ BGT-0104 … (excluded, dim) │                                                  │
└──────────────────────────────┴──────────────────────────────────────────────────┘
```

- **Toolbar**: `BackLink` left; centre `In báo cáo` + part label `Phần 2/14` with the existing ‹ › part buttons (only in part mode) or `5 báo cáo đã chọn` (selection mode); right: `48/50 được chọn` (muted) and the single emerald primary `In / Lưu PDF (48)`. While sheets are still mounting: button shows spinner `Đang chuẩn bị 15/50…` and is disabled (keep the existing progressive mount + `beforeprint` flush). Thin progress bar along the toolbar bottom edge while preparing; hide it when done.
- **Sidebar** (`PrintReportList.tsx`), its own scroll area:
  - search input (filters the list only, not what is printed);
  - "Chọn tất cả" checkbox with indeterminate state;
  - one row per report: checkbox (include in print), `clientCode · sampleDate`, second line muted: difference as `−10,2 năm` / `+3,1 năm` / `≈ bằng tuổi` (from R3's displayed values) and `n lưu ý` when the report has doctor flags (small amber dot, text label too — never colour only);
  - clicking the row (not the checkbox) makes it the active preview; active row = `canvas-soft` bg + 2px ink left border; `aria-current="true"`;
  - excluded rows: text muted, line not struck through; the preview of an excluded report shows a small banner `Báo cáo này sẽ không được in` with a `Thêm lại` text button.
  - Keep the active row scrolled into view when changing with the keyboard.
- **Preview** (`PrintPreview.tsx`):
  - shows **one** `HealthReport` sheet, scaled with `transform: scale(s)` where `s = min(availableHeight / sheetHeight, availableWidth / sheetWidth, 1)`, computed with a `ResizeObserver` on the preview area; sheet keeps true A4 proportions (210:297) on screen so the preview matches the PDF; centred, Level-1 shadow, white page on `#fafafa`.
  - zoom control: `Vừa trang` (default, fit) / `100%` (actual size, preview area then scrolls). Native `<select>` or two-option segmented control.
  - footer row under the sheet: `‹ Trước` · `Báo cáo 3 / 50` · `Sau ›`.
  - keyboard: ←/→ previous/next, Home/End first/last, when focus is not in an input. Add a visually hidden hint and a small muted hint text `Dùng phím ← → để chuyển báo cáo`.
  - active index stored in the URL as `&view=3` with `replace: true` (survives reload within the session; invalid → 1).
- **Print output**: keep one off-screen print container (`.print-sheets`) holding every *included* report in list order (`display: none` on screen, `display: block` in `@media print`, each sheet `break-after: page`, last `auto`). The preview renders its own single `HealthReport` (screen only, `no-print`). Mount the print container progressively as today, and flush all on `beforeprint`. Excluding/including updates the container immediately.
- **Defaults**: all reports included. Selection mode (from list checkboxes) arrives with all selected included. "In / Lưu PDF" disabled with tooltip `Chọn ít nhất 1 báo cáo` when 0 are included.
- **Print settings hint**: a `Hướng dẫn in` text button in the toolbar opens the existing `Modal` with 3 short steps (Khổ A4 · Lề mặc định · Tắt "Đầu trang và chân trang"; chọn "Lưu dưới dạng PDF" để lưu tệp).
- **Mobile (< 768px)**: sidebar collapses into a full-width `<select>`-style picker above the preview (`Báo cáo 3/50 · BGT-0103 ▾`, opens a bottom sheet list with the same rows and checkboxes); preview fits the width (`s = availableWidth / sheetWidth`) and the page scrolls vertically (acceptable on phones). Toolbar wraps to two rows: back + print button on row 1, part label on row 2.
- **Tablet (768–1023px)**: sidebar 260px, same behaviour as desktop.
- **Empty/edge**: if all reports are excluded the preview still works; button disabled. If the list search finds nothing, show `Không tìm thấy báo cáo` in the sidebar.
- Accessibility: sidebar is a `<nav aria-label="Danh sách báo cáo sẽ in">` containing a list; preview region `aria-label="Xem trước báo cáo 3 trên 50"`, `aria-live="polite"` on the `Báo cáo 3 / 50` counter.
- Remove the old `.batch-print-note` paragraph and the vertical `batch-report-stack` on `/print`. Keep `SheetSkeleton` for the preview while the lazy route loads.

### 4.3 Styles

All new CSS in `index.css` under a `/* Print center */` block. Use existing tokens. Nothing in the print center may appear in print except `.print-sheets` (add `.print-center-ui { display:none }` to `@media print`, and make sure `.print-sheets` is the only printed content on `/print`).

## 5. Tests

Run all and fix until green:

```
npm run build
npm test
npm run test:e2e
```

Update existing tests (intentional changes):
- Heading text "…của bạn" → "…của Anh/Chị" everywhere.
- On `/print`, `getByRole('article')` now finds only the visible preview (1). Replace those assertions with the number of included sheets in the print container: `await expect(page.locator('.print-sheets article')).toHaveCount(n)` and/or the sidebar row count. Keep **every** PDF page-count assertion (`page.pdf(...)` uses print media, so the container is printed).
- Row height 56 → 64 wherever hard-coded.

New tests:
- Unit: `round1` + R3 case; `reasonSummary` for BGT-002/005/006/007; banned-word / "PhenoAge" check on the rendered report text (e2e is fine for this).
- E2E `tests/print-center.spec.ts`:
  1. Sample batch → "In tất cả báo cáo sẵn sàng (3)" → 3 sidebar rows, preview shows BGT-001, `document.scrollingElement.scrollHeight <= innerHeight` at 1280×800 (no page scroll), sheet bounding box fully inside the viewport.
  2. ArrowRight → preview shows BGT-003; URL has `view=2`; Home/End work.
  3. Untick BGT-003 → button `In / Lưu PDF (2)`; `page.pdf()` has 2 pages; untick all → button disabled.
  4. 1,000-row batch, part 2 → sidebar 50 rows, toolbar `Phần 2/14`, part › goes to part 3 and resets `view`.
  5. Mobile 390×844: picker visible, no horizontal overflow, preview fits width.
  6. Print font sizes: `page.emulateMedia({ media: 'print' })` on a report → computed `font-size` of `.report-footer p`, `.biomarker-table td`, `.doctor-notes li`, `.age-insight` ≥ 16px (12pt).
  7. Reasons not clamped at 1024/1280/1440 on the sample list (R4).

## 6. Out of scope — do not touch

- Validation conditions, statuses, conversion factors, ranges, flag thresholds/texts, formula (`lab-processing.ts` only gets the extra `short` text; `phenoage.ts`, `biomarkers.ts` untouched).
- The single-report page layout (`/reports/:id`) apart from R1–R3, R5 which live inside the shared report component.
- Records list features from the previous plan (pagination, selection, part modal) except R4.
- New npm dependencies, backend, persistence.
- `package.json` scripts and `playwright.config.ts` (if the sandbox needs flags, pass them on the command line, do not commit them to config).
- Do not commit during implementation (superseded by the user's subsequent request to commit and push the completed work).


## 7. Verification

- Completed on 2026-12-04. Production build passes; **78 unit tests** and **58 Playwright tests** pass.
- Final browser run used `node node_modules/@playwright/test/cli.js test --output=tmp/print-center-final-tests` to isolate trace files from other test runs. The Playwright configuration and npm scripts remain unchanged.
- Sample reports BGT-001/003/004 each print on one A4 page. A report with all four doctor flags also fits one page. Excluding one sample report produces two PDF pages in the original order; printing all samples produces three pages.
- Verified fit-to-page preview without desktop page scrolling at 1280x800, keyboard and URL navigation, actual-size zoom, mobile picker, exclusion/re-inclusion, print help, part changes, and the fifty-report limit.
- Verified complete sample reason summaries at 1024/1280/1440px and print body text at least 12pt, including both disclaimer paragraphs.
- Validation conditions, conversions, ranges, doctor flags, and the PhenoAge formula remain unchanged; validation only adds short display text. No new dependencies were added. Implementation was initially left uncommitted; the user subsequently requested commits and a push.
