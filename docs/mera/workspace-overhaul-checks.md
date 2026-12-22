# Mera workspace overhaul checks

22 December 2026

## Build and tests

- `npx tsc --noEmit -p .` passed with zero errors.
- `npm run build` passed. Vite warned about a 670.91 kB workspace chunk (189.14 kB gzip). A temporary local directory gave Vite write access to its cache while using the existing dependencies. The original dependency symlink was restored.
- `git diff --check` passed.
- The 45 TSX files passed all 391 tests. Across all 57 files, 439 tests passed, 2 failed and none were skipped.
- Both failures occurred when the sandbox denied Express permission to listen on `127.0.0.1` with `EPERM`. They affected the partial handoff test in `mera-fulfillment.test.js` and the public directory and consent test in `mera-qr.test.js`.
- A separate run of those two files passed all 7 tests using a temporary in-memory HTTP adapter. It ran the original Express routes and assertions without opening a TCP socket. The table below records the standard run only.

## Responsive review

Chrome rendered the workspace at 320, 375, 768, 1024, 1280, 1440 and 2160 CSS pixels wide, each at 900 pixels high. The review covered Orders, order details with the refund sheet, menu products, stock, staff, invitations and roles, POS, tables, QR codes, preparation and Overview.

Across those 77 checks there was no horizontal page overflow, visible body text below 12px or measured control below 44 × 44px. The control check covered visible buttons, links, inputs, selects and disclosure headings in the main content. It excluded native radio buttons and checkboxes inside labels.

The sandbox blocked the PostgreSQL preview and local HTTP listeners, so the browser used a temporary local build with test fixtures. The Overview browser check covered unavailable figures. Component tests covered populated reporting data and location scope. These checks did not exercise a live venue or initiate any payments.

## Results by file

Each file ran with `node --test --import tsx <file>`.

| File | Passed | Failed | Skipped |
|---|---:|---:|---:|
| `tests/mera-ui-pilot.test.tsx` | 11 | 0 | 0 |
| `tests/mera-multi-location.test.tsx` | 16 | 0 | 0 |
| `tests/mera-staff-phones.test.tsx` | 22 | 0 | 0 |
| `tests/mera-workspace.test.tsx` | 86 | 0 | 0 |
| `tests/mera-workspace-entry-order.test.tsx` | 2 | 0 | 0 |
| `tests/mera-workspace-presentation.test.tsx` | 5 | 0 | 0 |
| `tests/mera-workspace-shift-recovery.test.tsx` | 4 | 0 | 0 |
| `tests/mera-workspace-reservation-recovery.test.tsx` | 4 | 0 | 0 |
| `tests/mera-access-recovery.test.tsx` | 8 | 0 | 0 |
| `tests/mera-density-controls.test.tsx` | 4 | 0 | 0 |
| `tests/mera-dialog-focus.test.tsx` | 5 | 0 | 0 |
| `tests/mera-finance-entry-v2.test.tsx` | 5 | 0 | 0 |
| `tests/mera-finance-operations-ui.test.tsx` | 9 | 0 | 0 |
| `tests/mera-finance-records.test.tsx` | 2 | 0 | 0 |
| `tests/mera-item-fulfillment.test.tsx` | 15 | 0 | 0 |
| `tests/mera-item-kinds-ui.test.tsx` | 7 | 0 | 0 |
| `tests/mera-live-order-card.test.tsx` | 3 | 0 | 0 |
| `tests/mera-management-ui.test.tsx` | 6 | 0 | 0 |
| `tests/mera-management-utilities.test.tsx` | 10 | 0 | 0 |
| `tests/mera-member-access.test.tsx` | 6 | 0 | 0 |
| `tests/mera-menu-import-ui.test.tsx` | 9 | 0 | 0 |
| `tests/mera-menu-management.test.tsx` | 7 | 0 | 0 |
| `tests/mera-menu-publication.test.tsx` | 11 | 0 | 0 |
| `tests/mera-operational-primitives.test.tsx` | 4 | 0 | 0 |
| `tests/mera-order-history-dates.test.tsx` | 1 | 0 | 0 |
| `tests/mera-order-history-ui.test.tsx` | 6 | 0 | 0 |
| `tests/mera-order-responsibility-ui.test.tsx` | 5 | 0 | 0 |
| `tests/mera-overview-activity.test.tsx` | 7 | 0 | 0 |
| `tests/mera-overview-attention.test.tsx` | 5 | 0 | 0 |
| `tests/mera-overview-service.test.tsx` | 8 | 0 | 0 |
| `tests/mera-payment-entry.test.tsx` | 5 | 0 | 0 |
| `tests/mera-pos-context.test.tsx` | 4 | 0 | 0 |
| `tests/mera-preparation-guards.test.tsx` | 12 | 0 | 0 |
| `tests/mera-preparation.test.tsx` | 5 | 0 | 0 |
| `tests/mera-printing-qr-ui.test.tsx` | 9 | 0 | 0 |
| `tests/mera-reporting.test.tsx` | 14 | 0 | 0 |
| `tests/mera-role-management-ui.test.tsx` | 4 | 0 | 0 |
| `tests/mera-role-manager-guards.test.tsx` | 10 | 0 | 0 |
| `tests/mera-service-attention.test.tsx` | 1 | 0 | 0 |
| `tests/mera-staff-selection.test.tsx` | 5 | 0 | 0 |
| `tests/mera-stock-adjustment-review.test.tsx` | 13 | 0 | 0 |
| `tests/mera-stock-history-ui.test.tsx` | 1 | 0 | 0 |
| `tests/mera-stock-transfers-ui.test.tsx` | 3 | 0 | 0 |
| `tests/mera-table-service-ui.test.tsx` | 6 | 0 | 0 |
| `tests/mera-visit-tools-ui.test.tsx` | 6 | 0 | 0 |
| `tests/mera-catalog-price.test.js` | 2 | 0 | 0 |
| `tests/mera-fulfillment.test.js` | 0 | 1 | 0 |
| `tests/mera-member-assignment.test.js` | 6 | 0 | 0 |
| `tests/mera-preparation-projection.test.js` | 3 | 0 | 0 |
| `tests/mera-preparation-role-service.test.js` | 3 | 0 | 0 |
| `tests/mera-qr-preview.test.js` | 4 | 0 | 0 |
| `tests/mera-qr.test.js` | 5 | 1 | 0 |
| `tests/mera-refund-requests.test.js` | 2 | 0 | 0 |
| `tests/mera-station-ticket-projection.test.js` | 4 | 0 | 0 |
| `tests/mera-stock-history.test.js` | 1 | 0 | 0 |
| `tests/mera-stock-transfers.test.js` | 8 | 0 | 0 |
| `tests/mera-workspace-admin.test.js` | 10 | 0 | 0 |
| Total | 439 | 2 | 0 |
