# Release: TestFlight, Google Play and production (NK-069–NK-073)

Everything that needs the owner's accounts is listed here in order. Secrets never go into the repository: Expo/Apple/Google credentials live in EAS or in GitHub repository secrets.

## 1. Accounts (owner)

| Account                 | Cost            | Needed for                                  |
| ----------------------- | --------------- | ------------------------------------------- |
| Expo (expo.dev)         | free            | EAS Build in the cloud (no Mac)             |
| Apple Developer Program | 99 USD per year | TestFlight and the App Store                |
| Google Play Console     | 25 USD once     | Android beta (internal testing), Play Store |

## 2. Connect the project to EAS (once)

1. On a computer with Node: `npx eas-cli login`, then in the repository `npx eas-cli init`. This writes `extra.eas.projectId` (and `owner`) into `app.json`: commit that change (it is not a secret).
2. expo.dev → Account settings → Access tokens → create a token. GitHub → Settings → Secrets and variables → Actions → New repository secret `EXPO_TOKEN`.
3. iOS credentials: `npx eas-cli credentials` (or the first build) creates the distribution certificate and provisioning profile in EAS with your Apple ID. For automatic TestFlight upload create an App Store Connect API key (App Store Connect → Users and Access → Integrations) and add it with `npx eas-cli credentials` → iOS → App Store Connect API key.
4. Android: EAS creates the upload keystore on the first production build. For automatic upload to Play add a Google service account key in EAS (`npx eas-cli credentials` → Android → Google Service Account). Play requires the very first upload of a new app to be done by hand in the Play Console.

## 3. Build profiles (`eas.json`, NK-069)

| Profile       | iOS                           | Android                           | Use                |
| ------------- | ----------------------------- | --------------------------------- | ------------------ |
| `development` | simulator build               | APK                               | local testing      |
| `preview`     | internal (registered devices) | APK                               | quick device tests |
| `production`  | App Store build → TestFlight  | AAB → Play internal track (draft) | beta and release   |

Version numbers: `app.json` `version` is the user-facing version (1.0.0 since 2026-12-01, 2.0.0 with EPIC 11 and 3.0.0 with EPIC 12 on 2026-12-16); minor per ticket, patch per bugfix, major per completed epic (see `AGENTS.md`); build numbers are managed remotely by EAS (`appVersionSource: remote`, `autoIncrement`).

Run: GitHub → Actions → "EAS build (TestFlight / Play)" → Run workflow (platform, profile, submit). Without `EXPO_TOKEN` the workflow stops with an explanation.

## 4. Beta (NK-070)

- iPhone: after a production iOS build with submit, the build appears in App Store Connect → TestFlight (processing takes 10–30 minutes). Add yourself as internal tester; install the TestFlight app and the build.
- Android: today already via the test APK ([deploy.md](deploy.md)); with Play: internal testing track, testers by e-mail address.
- Feedback and findings: GitHub issues with the label `beta`, device and app version in each issue.

## 5. Store preparation (NK-071, NK-072)

Texts: [store/listing.md](store/listing.md). Privacy answers: [store/privacy-forms.md](store/privacy-forms.md). Privacy policy URL: https://muhammetacin.github.io/namazimi-kildim/privacy/ (publisher and contact are in `scripts/privacy_content.py`; after a change run `python3 scripts/generate-privacy.py`).

Screenshots: iPhone 6.9" (1320 × 2868) and 6.5" (1284 × 2778), Android phone (1080 × 1920 or more). Screens: Saat, Vakitler, Takip (month with data), Gün Detayı, Ayarlar, onboarding welcome. The CI smokes print screenshots of all these screens; store sizes are taken on a device or simulator of that size (NK-076).

Play Console also asks for: app category (Lifestyle), content rating questionnaire (no user content, no ads), target audience (13+; not designed for children), the "Exact alarm" declaration (reason: prayer-time reminders at the start of each prayer time), data safety (see privacy-forms.md).

## 6. Production release (NK-073)

Release checklist:

1. All required checks green on the exact commit (quality, web-browsers, android-smoke, ios-smoke incl. Maestro).
2. Owner device test NK-076 done and recorded in `docs/verification.md`.
3. Publisher and contact in the privacy policy (done: Muhammet Cin, muhammetacin@gmail.com); store listings complete.
4. Owner's written release approval in the release issue.
5. iOS: submit the TestFlight build for App Review; Android: promote the internal build to production with a staged rollout (start at 20 %).
6. Web: `main` is already live; tag the release commit `v<version>`.

### Rollback plan

- **Web:** revert the merge commit on `main` (pull request); the Pages workflow publishes the previous version, and the service worker offers it as an update ("Yenile").
- **Android:** halt the staged rollout in the Play Console; fix and ship a new build with a higher version code (Play does not allow downgrades).
- **iOS:** remove the version from sale or stop the phased release in App Store Connect; ship a fixed build (App Store does not allow downgrades; expedited review can be requested).
- **Data:** all data is local and the storage schema is versioned (`docs/storage.md`); a release must never change the schema without a migration test. Users can export a backup at any time.

## Preview of an epic branch (2026-12-01)

While an epic is built on its `epic-*` branch, main stays the released version. The newest epic branch is published next to it:

- Web: https://muhammetacin.github.io/namazimi-kildim/preview/ (rebuilt on every push to the branch, via `preview-trigger.yml` → `pages.yml` on main). It keeps its data in its own IndexedDB database (`namazimi-kildim-preview`) and its own service-worker caches (`nkp-`), so trying it never touches the real records.
- Android: pre-release `android-preview` with app id `com.namazimikildim.app.preview` and the name "Namazımı Kıldım! (test)"; it installs next to the released app.
- `scripts/preview-variant.js` makes these changes in CI only; nothing is committed.
