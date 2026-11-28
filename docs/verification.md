# Foundation verification

- CI: frozen pnpm install, lint, formatting, typecheck, Jest, web export and native JS export.
- Android: build release APK, install on emulator, launch and verify application title.
- iOS: build unsigned release for simulator, install, launch and verify process remains running.
- The initial CI run with the committed lockfile passed lint, typecheck, Jest and web export. Final CI and simulator results must be confirmed on the final PR head before merge.
- GitHub Free private repository: main is not protected. Owner explicitly waived server-enforced protection on 2026-11-27; manual verification of all final CI jobs and review remains mandatory.

## Epic 02 coverage and gaps

- Covered by CI on the PR head: lint, formatting, type check, Jest (tokens, WCAG contrast, component accessibility props, icon geometry, stepper states, tab configuration), web export, native JS bundles and Android/iOS startup smoke.
- Not covered by any job: visual comparison with Final Design v1.3 at 390 px on a real screen, VoiceOver/TalkBack traversal, web refresh and deep links, flag emoji rendering on Windows browsers and RTL layout. The screens are still placeholders; these checks are tracked in NK-036, NK-049, NK-064 and NK-067, or done on a device by the owner.
