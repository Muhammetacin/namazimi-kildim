# Development rules

- Final Design v1.3 (`docs/design/namazimi-kildim-v1.3.html`, approved by the owner on 2026-11-28) is the approved reference and supersedes v1.1; no unapproved redesign. Changes since v1.1 are listed in `docs/design/CHANGELOG-v1.3.md`.
- Expo + React Native + TypeScript + pnpm; iOS, Android, PWA.
- Offline-first; no account or cloud storage in MVP. Never log personal prayer data.
- Keep domain logic independent of UI and platform storage.
- Work by NK ticket and epic branch. Require tests, CI, review and explicit epic acceptance before merging main.
- Unrecorded prayers are not proof of missed prayers. Sunrise ends Fajr; verify calculation methods against local timetables, including DST and high latitudes.
- No fake test results; document device/platform gaps.
- Versioning (owner decision 2026-12-16): every completed NK ticket raises the minor version (1.1.0, 1.2.0 …), a bugfix raises the patch version (1.2.1), and completing an epic is a major release (2.0.0, then 3.0.0 …). Bump `version` in both `app.json` and `package.json` in the ticket's own commit; build numbers stay with EAS. Epic targets: EPIC 11 → 2.0.0, EPIC 12 → 3.0.0.
- Product focus (owner decision 2026-12-16): the app only helps to pray and track the five daily prayers. No extras such as qibla, imsakiye/Ramadan calendar or Hijri calendar.

- GitHub Free private repository: owner approved temporary waiver of server-enforced branch protection. Check all required jobs for the exact PR head and review before merging; no direct main changes.

## CI cadence

- Every commit runs frozen install, lint, format, typecheck, Jest and web/native exports.
- Draft PRs defer Android/iOS smoke unless the push includes native-impact changes (native configuration, dependencies, platform services or CI/smoke tooling). A push to a draft PR is judged by its own changes; opening, reopening or converting to draft compares with the base branch. If in doubt, run smoke early by marking the PR ready for review.
- At epic completion, mark the PR ready for review to trigger full CI. Both native smoke jobs must actually complete successfully, along with quality, for the exact current head SHA before squash merging. Skipped jobs do not satisfy the merge gate.
- A new commit invalidates previous final validation. Never merge on stale results; main pushes also run full CI.

## Test specialist (owner decision 2026-12-17)

- Every ticket and every PR is checked by the test specialist (`.claude/agents/test-specialist.md`) before it is merged: a separate agent that did not write the change. It plans every state of each changed behaviour (every toggle on → off → on, restart, old data, languages, fit), adds missing tests at domain, component, Playwright and Maestro level, proves a bugfix test fails on the old code, runs everything and reports in Dutch.
- Merge only when its verdict is "klaar om te mergen" for the current head commit and all CI jobs (quality, web-browsers, android-smoke, ios-smoke) passed for that commit. A new commit needs a new check.
- Every new user-visible feature ships with a Maestro flow (listed in `scripts/maestro.sh`) and a component test of its full round trip.
