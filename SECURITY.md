# Security policy

sudokUI is a free, open-source sudoku app run by one maintainer. It is mostly
a static web app, but [sudokui.app](https://sudokui.app) also runs a small
Cloudflare Worker (share pages, the daily's results, anonymous play counts,
the feedback form and a private dashboard). Reports that help keep that safe
are very welcome.

## Supported versions

Only what is live on [sudokui.app](https://sudokui.app), built from the
`main` branch, is supported. Fixes go out there; there are no back-ported
releases. If you run your own copy, update from `main`.

| Version                      | Supported |
| ---------------------------- | --------- |
| sudokui.app / latest `main`  | Yes       |
| Older commits, forks, copies | No        |

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Report it privately through GitHub:
[**Report a vulnerability**](https://github.com/AImenes/sudokUI/security/advisories/new)
(the Security tab of this repository → *Report a vulnerability*).

If you cannot use GitHub, write to **feedback@sudokui.app** with
"Security" in the subject line. Do not send it through the in-app feedback
form if the report contains anything you would not want stored with an
ordinary feedback message.

Please include, as far as you can:

- what is affected (a URL path, an `/api/` route, a file in `src/` or `worker/`)
- steps to reproduce, or a minimal proof of concept
- what an attacker could do with it, and what they would need first
- your name or handle, if you would like to be credited

## What to expect

This is a one-person project, so these are honest targets, not an SLA:

- **Acknowledgement** within 5 days
- **First assessment** (confirmed or not, and how serious) within 14 days
- **Fix** as soon as practical; a serious issue on the live site takes
  priority over everything else

You will be kept informed along the way. Once a fix is live, the issue can be
published as a GitHub security advisory, crediting you unless you prefer
not to be named. Please give a reasonable chance to fix it before you
disclose it publicly; 90 days is the default, sooner if we agree it is fixed.

## Scope

**In scope**

- The live site at `sudokui.app` and its Worker routes: `/p/*`, `/daily/*`,
  `/advent/*`, `/api/*` and `/admin`
- The source in this repository: the app (`src/`), the Worker (`worker/`),
  database migrations (`migrations/`), build scripts and CI workflows
- Examples of what matters: bypassing the access check on `/admin`; script
  injection (XSS) through a shared link, an imported puzzle, a scanned photo
  or a preview page; writing to or reading from the database in ways the API
  does not intend; leaking data from other players; abusing the feedback
  route to send e-mail to arbitrary addresses; a supply-chain risk in the
  build or CI

**Out of scope**

- Denial of service, load or flood testing, and findings that only show a
  rate limit can be exceeded with enough traffic
- Spam or fake entries on the daily's anonymous times, unless they bypass a
  check the code clearly intends to enforce
- Missing security headers, cookie flags or TLS settings without a concrete
  attack that uses them
- Vulnerabilities in Cloudflare, GitHub, browsers or third-party services
  themselves (report those to their owners)
- Issues that need a compromised device, a malicious browser extension or
  physical access
- Social engineering of the maintainer or of players
- Automated scanner output without a demonstrated impact

## Safe harbour

Good-faith research that follows this policy is welcome and will not be
pursued legally. Please:

- test against your own data and stay away from other players' data
- do not degrade the site for others (no DoS, no mass requests)
- stop and report as soon as you have shown the issue; do not pivot
  further or keep access
- do not try to reach the `/admin` dashboard beyond showing that its access
  check can be bypassed

Thank you for helping keep sudokUI safe.
