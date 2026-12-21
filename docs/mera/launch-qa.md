# Mera QR release review

Local branch `codex/mera-launch` based on `2c1ae05` in hidenkeys/Gabrieltosh. No remote deployment. All business records below belong to an isolated PostgreSQL preview.

## What changed

- The public QR now opens a real demo. Signup shows password guidance. The setup flow identifies the signed-in owner, shows progress and protects unfinished uploads.
- Owners can configure branding, add menu photos and dietary details, preview their actual branch menu, create multiple tables by area and capacity, retry QR generation and see launch checks. Staff invitations respect permissions.
- Guests can filter the menu and reach dishes sooner on small screens. Staff can search permitted pages, tables and areas. Kitchen tickets highlight long waits and sort oldest first. The order and kitchen views apply consistent payment gates.
- Branch trends and product rankings use recorded sales. Operations cards open filtered work. QR print controls wait for images. The authenticated workspace loads separately and the server negotiates compressed static assets.

## Functional checks

1. Used demo verification on mobile and created Juniper Test Kitchen, Ikeja. Added coconut rice at ₦3,200 with a vegan tag and coconut allergen, set a palette and enabled cash and POS. Created three four-seat Terrace tables. The branch QR and all three table images loaded at 1024 pixels.
2. Launched, opened the branch and table links and checked closed-hours browsing. Extended hours for the test venue. Submitted Table 1 order M-25AB6E0C with the note “Extra napkins”. Verified the price, table, dietary information and note in staff views.
3. Accepted, started, marked ready and served. Reviewed the outstanding balance, recorded local cash and completed the order. The dashboard returned to zero active orders and reported ₦3,200 net sales. The product report showed one sale.
4. Checked a separate prepaid drink order at ₦1,500. Preparation required payment first. Recorded a kitchen invitation locally. The demo showed delivery as unsent.

Checked representative browser widths from 320 through 2560 pixels across public pages, guest ordering, authentication, dashboard and QR management. Sampled orders, kitchen, tables, menu, stock, transactions and people through 1920 pixels. Corrected narrow header overflow. Width checks do not establish physical device or assistive technology compatibility.

## Engineering checks

- Production build passed. The lazy staff chunk remains 663 kB minified, about 187 kB gzipped, above the Vite warning threshold.
- Full suite with company, venue and Mera PostgreSQL tests enabled passed 1,283 with one skip. The separate PostgreSQL run passed 9 including the skipped worker test. After delivery and compact menu changes, 149 focused tests and the static asset test passed. The full suite predates those final changes.
- Integration fixtures use valid contacts and separate rate-limit state for independent scenarios. Production limits remain in place.

## Local Lighthouse results

| Page | Mobile performance | Mobile LCP | Desktop performance | Desktop LCP |
| --- | ---: | ---: | ---: | ---: |
| QR landing | 96 | 2.6 s | 100 | 0.8 s |
| Signup | 88 | 3.6 s | 100 | 0.8 s |
| Workspace sign-in | 95 | 2.8 s | 100 | 0.6 s |
| Guest menu | 98 | 2.3 s | 100 | 0.5 s |

All eight lab runs scored 100 on automated accessibility, with zero measured blocking time and layout shift below 0.1. Only the guest menu met 2.5 seconds on mobile. Signup measured the email verification unavailable state. Its largest element was the message displayed after the identity capabilities request. Recheck with the configured provider. These results do not measure authenticated dashboard performance, field INP or WCAG conformance.

## Remaining release work

A dedicated pre-launch test order mode, category analytics, average preparation time and staff MFA policy remain open. Verify live email and SMS, Google authentication, payment settlement and physical QR and receipt printing in a configured environment. Run physical phone and screen reader checks, verify mobile performance on the deployed origin and repeat the full suite at release. Keep demo verification separate from live registration.
