# Testing on dev

Use `dev` for integration. Start new work from the latest `origin/dev` and open pull requests into `dev`. Existing work can target `dev` directly. Check both GitHub CI jobs and the deployed build identifier before testing. Production still deploys from `main`.

| Worker | Git branch | Custom domain | Deploy command |
| --- | --- | --- | --- |
| sudokui | main | sudokui.app | `npx wrangler deploy` |
| sudokui-dev | dev | dev.sudokui.app | `npx wrangler deploy --env dev` |

## Cloudflare setup

1. In Zero Trust → Access → Applications, add a self-hosted application for the entire host `dev.sudokui.app`. Allow the testers’ email addresses. A one-time PIN works with an iPad.
2. In Workers & Pages create a separate Worker named `sudokui-dev`. A blank Hello World Worker is enough. Under its build settings connect `AImenes/sudokUI` at the repository root. Set the **production branch of this Worker** to `dev`. Disable builds for other branches on this Worker.
3. Set the build command to `npm run build` and the deploy command to `npx wrangler deploy --env dev` before the first repository deployment. Check the Worker name and branch before saving. When Wrangler warns that production bindings are absent from dev, leave them absent. Add no secrets, database, analytics, email binding or Cron Trigger.
4. Run the dev build. Under the new Worker's Domains & Routes add `dev.sudokui.app` as a custom domain. Cloudflare handles DNS and the certificate. Keep workers.dev and version URLs disabled. The Access policy should cover every path on this hostname. Leave the existing `sudokui` Worker on `main`.
5. Verify a private browser window asks for Access. After login check the commit in Settings against the latest `dev` commit. The Worker sets `X-SudokUI-Environment: dev` and `X-Robots-Tag: noindex, nofollow`. Test in a browser first. An installed PWA may need a fresh login when the Access session expires.

## What to expect

The new origin has its own saves and service worker. The app and share routes run normally. Only the static assets binding reaches the app. Cloudflare takes no game results, telemetry or feedback through these app endpoints on dev. As expected, `/admin` returns 404 and a published daily's summary returns 503. Use disposable test games. For backend tests, provision separate resources and review the dev entry point first.

For a local check, run `npm run build`, then `npx wrangler deploy --dry-run --env dev`. Only `ASSETS` should appear. Run `npx wrangler dev --local --env dev` to serve that Worker locally.

## Release

After review and testing, open a separate release PR from `dev` into `main`. Every push to `main` can deploy before its post-push checks finish. Wait for release approval. 2.2.3 counts YouTube by itself from `YOUTUBE_FROM` in `worker/telemetry.ts`, set to 28 December 2026: if the version goes live on a later UTC day, set that day first ([why](online-goals.md#visits-from-youtube-version-223-december-2026)). Keep the long-lived `dev` branch. Merge `main` back into `dev` after a squash, signed release or production hotfix so they share history again.

[Cloudflare guide to Wrangler environments](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/#wrangler-environments) · [Branch control](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)
