# Mera QR overhaul audit (2026-12-22)

Baseline: branch `mera-overhaul` at `1a6a89d` (Codex app pass imported), local isolated preview, Bing Chun demo data. Screens checked at 320, 375, 768, 1280 and 1440px with Playwright. Codex's own register is in `studio-review.md`; this file records what an independent pass found on top of it.

Constraints that stay: online payments stay off (guests record cash, transfer or POS at the venue); no backend rewrites; no fake analytics; Castoro (display) + Hanken Grotesk (UI), forest green on warm neutrals; the public website keeps its current layout and "Table 04"-style QR hero unless the owner approves a preview.

## P0

| Surface | Finding | Width |
|---|---|---|
| Workspace, every page | "Ready to go live" card (10-row checklist) sits above the content of Orders, Menu & stock, People and every other page, not only Overview. Expanded, it fills the whole first screen. | Both |
| Workspace, phone | The "Ready to go live" card renders twice, stacked. | Phone |
| Workspace header | Location code "SUR" next to the location picker wraps to "SU / R". | Desktop |

## P1

| Surface | Finding | Width |
|---|---|---|
| Workspace header | Organization and Location pickers look like editable text fields. Header repeats venue identity already in the sidebar. Phone header shows only the location. | Both |
| Orders | Vague heading ("Every order, with responsibility"), an info banner, a collapsed history toggle, a search, six filter pills and a second "More order filters" toggle before any order. The refund request form sits on the same page under the list. | Both |
| People | Row header column has its own grey background; action label repeats the full name ("Review Mera demonstration owner"); invite form and role catalogue share the page with the staff list. | Both |
| Point of sale, Menu & stock, People | 24 to 37 text elements under 12px each. | Both |
| Workspace, all pages | Card inside card, large internal padding, engineering copy ("Requests move no money. Another authorized staff member must review them."). | Both |
| Guest menu, phone | Four stacked control rows (tabs, search, fulfilment switch, category chips) take about 400px before the first dish. 20 to 34 controls under 32px tall. | Phone |
| Guest menu | Prices show kobo (₦3,200.00) on whole-naira menus. Desktop cards leave a large empty band between name and price. | Both |

## P2

- Guest menu at 320px: fulfilment choice options extend past the viewport inside their scroller.
- Workspace sign-in console shows a 404 and a 401 on first load (expected unauthenticated checks; confirm the 404).
- Lazy staff chunk is 663 kB minified (187 kB gzip).

## Delivery plan

1. Workspace shell: checklist only on Overview (a one-line "5 of 10 launch steps done" link elsewhere, hidden when complete), no duplicate on phone, compact header with real pickers, single heading per page, phone header with venue and location, type floor 12px, one container level.
2. Guest ordering: fulfilment asked at the basket, compact sticky header with search and categories, whole-naira prices, 44px targets, tighter cards, product sheet, basket and tracking polish.
3. Workspace pages: Orders (list first, filters in one row, refunds moved to their own panel), Menu & stock, Tables & QR, People, Overview dashboard, Preparation tickets.
4. Website: preview to the owner before any change ships.
5. Integration, full suite, browser QA at all widths, local demo.
