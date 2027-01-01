# Animal Balloons — 1.1.0 trial
Educational game by Studio Tasvir Sazan Nab.

- App ID: `ir.nabtasvir.animalballoons`
- Android versionName 1.1.0, versionCode 2 (current baseline APK: 1.0 / 1).
- Web entry: `www/index.html`, game logic: `www/game.js`.
- All 51 animals, backgrounds, fonts and existing 18 MP3 clips preserved. Other animals use a locally installed Persian voice only, if available.
- Existing `ab2` localStorage key retained. Updates migrate legacy progress; new state restores exact target/order, count, score and album. Record retained after starting a new game.
- Android `@capacitor/app` handles Back and backgrounding. Confirm exit from home only.
- Android build creates legacy/adaptive app icons from the studio-provided image, removes Internet permission, disables backup and mixed content/cleartext.
- `npm ci && npm test` runs the automated logic tests.
- A push to the trial branch produces a **signed test APK artifact only**. Build checks app ID, version, original signing certificate fingerprint, plugin presence and permissions. Do not publish without approval.
- Test on a real phone: install over existing version (do not uninstall or clear data), enable airplane mode and turn Wi-Fi off, start/resume, check Persian rendering and audio, pause, Back, confirm/cancel exit, verify saved data, album, icon and rotate/small screens. Report errors before merging or publishing.
- Never commit the keystore or passwords. The existing GitHub Actions secrets are used only during signing.
