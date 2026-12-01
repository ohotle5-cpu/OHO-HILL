# Deploy OHO HILL staging from GitHub

This manual workflow deploys only the existing `oho-hill-auth-staging` Worker. It does not apply remote D1 migrations, change routes or Access policies, create Google credentials, or deploy production. Complete the initial staging setup in [SETUP.md](SETUP.md) and verify its Google-only Access gate before the first run.

1. In GitHub, create the `oho-hill-staging` environment, limit it to `main`, and set a required reviewer if supported.
2. In that environment, add `CLOUDFLARE_ACCOUNT_ID` as a variable and `CLOUDFLARE_API_TOKEN` as a secret. Use a Cloudflare account API token scoped to editing only the existing staging Worker (no production, D1 writes, routes, or Access administration). Never commit credentials.
3. On GitHub, choose Actions → Deploy OHO HILL staging → Run workflow on main. The workflow checks the configured Worker and D1 binding, runs the source checks, and dry-runs the bundle before deploying.
4. Verify the deployment and then test login on the staging URL. First check that signed-out users cannot access private routes. Do not use real records until signed-in and signed-out checks pass.

Google OAuth still needs separate setup. The Google Client Secret goes directly into Cloudflare Access, not in this repository or the deployment workflow. Confirm the URL protected by Access before exposing private pages. This workflow does not wire the document form to D1.
