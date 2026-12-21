# Mera QR experience review

## Scope and baseline

Chrome contained three distinct production surfaces. The owner was on People & access with More expanded. The diner was viewing order tracking for Table 2. The company homepage showed a service demo and two general calls to action. At 1456 pixels each page fit the viewport, although the staff page repeated the venue identity and exposed a long invitation form. Production remained read-only. Detailed functional tests use a separate Bing Chun database on loopback. The earlier local build at c139424 is the implementation baseline.

## Issue register

P0 marks potential blockers, P1 major usability problems, P2 consistency and P3 cosmetic details. Risks from code inspection are distinguished from observed issues.

| Priority and surface | Job and working behavior to protect | Finding and design decision | Size |
|---|---|---|---|
| P0 risk · guest items | Select the correct product and quantity at the server price | Image and stepper compete with the name at 320px. Separate the action from the description and wrap long content. | Phone |
| P1 · workspace | Switch venue and navigate only to permitted tools | Service contains unrelated tasks and QR sits under More. Regroup pages and surface QR alongside menu tools. | Both |
| P1 · overview | Check actual trading figures and act on open orders | Dense metrics and a wide live list make service status hard to scan. Separate date selection, sales and actionable orders. Use branch dates. | Both |
| P1 · orders and preparation | Find waiting orders and update permitted stages | A wide grid inside a small dashboard panel hides essential context. Use compact records and preserve payment and ticket gates. | Both |
| P1 · menu and stock | Create, edit and find products without losing stock state | An empty catalogue needs guidance even for editors. Keep the first action nearby and filters readable. | Both |
| P1 · tables and QR | Identify tables and open printable codes | Finding the QR section required knowing the settings hierarchy. Keep printable active addresses and table search. | Both |
| P1 · people | Check existing access and invite staff | The full role catalogue competes with staff records. Retain permission descriptions, selection and branch scope. | Both |
| P1 · checkout | Review totals and submit once | An empty basket exposes checkout fields too early. Lead with an actionable empty state. Preserve quotes, recovery and payment options. | Both |
| P1 · public pages | Understand QR ordering and try a menu | Generic product navigation adds a detour. Offer a direct QR path, readable demonstration and accessible mobile menu. | Both |
| P2 · registration | Verify owner identity or return to sign-in | The unavailable state described internal sender configuration. Explain the impact and keep existing access visible. | Both |
| P2 · forms and settings | Choose records in a dialog without losing edits | Escape could close the whole sheet when a choice list was open. Close one layer at a time and keep keyboard selection visible. | Both |
| P2 · guest navigation | Browse categories and track an order | Repeated Menu titles and generic copy pushed dishes down. Retain venue identity, table context and order recovery. | Phone |
| P3 · brand | Keep venues recognizable | Reduce repeated headings and respect custom colours, photos and labels. | Both |

## Component decisions

Use the existing Hanken Grotesk interface type and Castoro display face, forest green actions and warm neutral surfaces. Keep tabular numbers, 6px control corners, 12px panels and 44px touch targets as defaults. Use short opacity and position transitions with reduced-motion alternatives. Keep staff information dense enough for service. Let venue imagery, prices and dish descriptions lead the guest menu.

## Local run

Use Node and the repository lockfile. From the project root run the following commands on a development machine with the embedded PostgreSQL prerequisites.

```sh
npm ci
npm run build
MERA_PREVIEW_INSTANCE=studio MERA_PREVIEW_PORT=3034 MERA_PREVIEW_DB_PORT=55478 npm run preview:mera
```

Use the existing running preview first. The launcher creates a local admin on first launch and prints its generated password once. A new instance slug creates a separate database. Rebuild and restart the preview together because the server caches the static asset manifest.

- [Workspace](http://127.0.0.1:3034/mera/workspace)
- [Guest menu](http://127.0.0.1:3034/mera/menu/bing-chun/20000000-0000-4000-8000-000000000001)
- [QR website](http://127.0.0.1:3034/mera/qr)
- [Company site](http://127.0.0.1:3034/mera/)
