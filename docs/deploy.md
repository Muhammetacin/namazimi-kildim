# Deployment and test builds (NK-063)

## Web: GitHub Pages

- Workflow `.github/workflows/pages.yml`: every push to `main` builds the web export and publishes it at https://muhammetacin.github.io/namazimi-kildim/.
- **One-time setting (repository owner):** Settings → Pages → Build and deployment → Source: **GitHub Actions**. GitHub does not allow the workflow to switch this on with its own token.
- No secrets are used. Owner decision 2026-11-30: GitHub Pages (free for this public repository, same place as the code).
- Preview before merge: the CI job `web-browsers` builds every pull request and tests it in three browsers; the deployed site always shows `main`.

## Android test APK

- Workflow `.github/workflows/android-apk.yml`: every push to `main` builds the release APK and publishes it on the pre-release **android-test** (https://github.com/Muhammetacin/namazimi-kildim/releases/tag/android-test), file `namazimi-kildim-test.apk`. The release notes name the commit.
- Install on the phone: open the release page on the phone, download the APK, open it and allow installing apps from the browser or file manager once.
- Signed with the default debug key: fine for testing, not for the Play Store. A later store build (Epic 10) has another signature, so the test app must be uninstalled first; export the data before (Ayarlar → "Verileri dışa aktar").

## iPhone

Native: TestFlight via EAS Build (prepared after Epic 09; needs an Apple Developer account and an Expo account, credentials as GitHub secrets only). Web: the published site in Safari, "Ana Ekrana Ekle".
