# Lampang Lit Up · TAT pilot
- Customer demo: `public/tat/`. No real submissions, analytics, cookies, or browser storage. The six Hyundai sample images are visibly nonredeemable and must not ship in the live campaign.
- Separate origin at deployment: publish only the `/tat/` asset tree and the dedicated Worker; the dashboard will link to the resulting customer URL. Never deploy the whole OHO site to the customer origin.
- `worker.mjs` and `001_registrations.sql` are staging candidates, not wired to any deployed app. Configure an isolated D1 binding TAT_DB, an ASSETS binding, and Worker-first routing for /tat/api/* on that dedicated origin. Never use Motor Expo D1 12 or the OHO accounting database. Keep TAT_REGISTRATION_ENABLED unset by default.
- Before live collection: get approved privacy and retention requirements, real voucher art and issue rules, rate limiting / anti-abuse controls, and approved staff access. Then switch HTML to live, provide the approved notice, and test using synthetic data at the exact customer origin.
- Google Login, Drive, authenticated staff portal, unique QR creation, and voucher redemption are not part of this draft. The voucher renderer accepts image or QR-image descriptors for future work. Do not use static shared QR images to claim unique issuance.

## Separate Worker preview and protected Excel
From the repository root, run `node tat/package-assets.mjs` then `npx wrangler deploy --config tat/wrangler.jsonc` with an authorized Cloudflare account. The isolated asset package contains only the customer /tat/ subtree, and registration is disabled. Update the OHO Production dashboard's fourth button to the verified separate Worker URL only after deployment.

The staff-only `/tat/staff/` route links to the `.xlsx` download. Put a randomly generated ASCII password of at least 24 characters in the Worker secret TAT_EXPORT_PASSWORD. Keep it out of source, chats and URLs. Its absence keeps staff access off. The report reads the separate TAT D1 and uses Bangkok time. This is an Excel download, not synchronization to Excel Online or Drive. Never send the report or staff link as the customer link.
