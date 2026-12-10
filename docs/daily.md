# Daily homepage

Public route: https://thoots.me/daily (Pages may normalize to /daily/).
Plain HTML/CSS/JS, built alongside the existing portfolio and /spurs/.
No build command is needed. Repository root remains the Pages output directory.
The required jose 6.1.3 JWT helpers are bundled in lib/vendor/jose.js, with the MIT license alongside. Pages can build Functions without npm installation. After dependency updates, regenerate the committed bundle with npm ci and npm run bundle:auth.

## Connections

- Weather: Open-Meteo Indianapolis, Fahrenheit, three days. Shared edge cache 30 minutes.
- Football: existing `FOOTBALL_API_KEY` server secret; Premier League fixtures for Tottenham, 45-day window, six-hour shared edge cache. Oxford fixtures are parsed separately from the official men’s page at https://www.oufc.co.uk/fixture/list/62. Use UTC epoch kickoff timestamps, fixture status, and home/away team names. The combined response has a six-hour shared edge cache. No Championship query is made. Tottenham remains league-only; Oxford includes fixtures listed by the club. If markup changes or the next kickoff is unconfirmed, Oxford displays unavailable independently of Tottenham. No Google scraping, browser automation, or paid service is needed. Keep the club source link visible.
- Games: editable links in daily/index.html.
- Calendar: local browser dates, previous/next month, no events.
- Theme: dark default; localStorage `daily-theme` stores appearance only.

## Personal tasks (fail closed until configured)

Create a Cloudflare Access self-hosted application for `thoots.me/api/daily/private/*` with an email allow policy for the owner only; leave /daily public. Use email one-time PIN if desired. Protect the same path on every enabled pages.dev/preview hostname or keep those deployments without personal secrets. JWT verification remains mandatory on every hostname even where the edge policy is absent.

Set production Pages secrets/variables (never commit values):
- TODOIST_API_TOKEN: prefer a read-only OAuth token (`data:read`). A personal API token has broader provider permissions even though this app only issues GET requests.
- DAILY_OWNER_EMAIL: exact allowed owner email.
- CF_ACCESS_TEAM_DOMAIN: `https://YOUR-TEAM.cloudflareaccess.com`, no trailing slash.
- CF_ACCESS_AUD: the Access application audience.

Existing FOOTBALL_API_KEY is reused. Do not copy production secrets into previews by default. Redeploy after changing variables.

Sign-in navigates to /api/daily/private/login, which Access intercepts; after a verified owner session it returns to /daily/. Tasks fetch /api/daily/private/tasks; only signed app JWTs with correct issuer, audience, expiry and owner email may reach Todoist. Never authorize using dev_auth cookie or identity headers alone. No task content is placed in static files, logs or persistent/shared caches. Today uses the Todoist account's timezone and excludes overdue tasks; first 50 returned, with a link for more. No task completion controls.

## Verification and release

Run npm ci and npm test. Preview with `npx wrangler pages dev .` (do not publish .dev.vars). Verify root and /spurs/ remain unchanged, weather loads, both club payloads, desktop widths and light/dark persistence, leap-year/month navigation, signed-out access and forged-session denial on production and preview URLs. Configure Access before adding the Todoist token. Review provider quotas (cache is per edge location, not a global request ceiling). Existing site-wide DEV_PASSWORD middleware remains unchanged and is not trusted for task access.

Deploy via the existing Git-integrated Cloudflare Pages production branch. Verify the live page contains its own title rather than Pages' fallback root page. Roll back through Cloudflare deployment history, or revert the homepage commit through GitHub. Never remove or rotate other site secrets as part of this release.

## Interface updates — December 10, 2026

Daily-game links use locally hosted SVG symbols in daily/icons.svg, including separate symbols for the three NYT puzzles. Football rows use simple decorative team shield icons, preserved during loading and unavailable states; these are custom symbols, not official club crests. All icons are hidden from screen readers while text labels remain accessible. The calendar Today button returns to the browser’s current month and keeps the existing current-date highlight. Asset URLs are versioned for this release so existing visitors receive the matching script and styles.
