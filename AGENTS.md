# Working in thoots-website

## Before editing

- Check `git status -sb` and the current branch. Preserve unrelated work.
- For Daily or homelab changes, read the relevant guide in `docs/daily.md` or
  `docs/homelab-widget.md`. Update it when setup or behavior changes.
- Keep changes focused. Follow the existing JavaScript module and CSS patterns.

## Privacy and deployment

- Keep private homelab data behind server-side owner verification. Never put
  secrets or private metrics in static assets, test fixtures, logs, or PRs.
- Keep `.dev.vars`, `.env` files, and `homelab/daily-metrics/config.json` local.
  Use placeholders when documenting configuration.
- Get explicit approval before deploying, changing live Cloudflare settings,
  or modifying running homelab services.

## Validation

- Use `npm ci` for a fresh install. Run `npm test` for code changes and add
  regression coverage for behavior changes. For private endpoints, cover
  both authorized and denied requests.
- When updating jose, run `npm run bundle:auth` and review the generated files
  in `lib/vendor/`. Keep the version in the bundle banner accurate.
- For UI changes, check desktop and mobile layouts. For docs, verify paths,
  links, and commands against the repository.
- Report what passed, what failed, and anything you could not verify.

## Git workflow

- Start new tasks on a feature branch from up-to-date main when the working
  tree is clean. Continue an existing task on its current feature branch.
- Stage only intended files. Review `git diff --cached` and run
  `git diff --cached --check` before committing.
- When asked to publish changes, commit with a descriptive message, push
  the feature branch to origin, and open or update a pull request with a
  summary and validation results. Otherwise keep changes local.
- Do not push directly to main, force-push, or merge without explicit approval.
