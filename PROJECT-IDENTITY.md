# Chip In project

Open `Chip In.code-workspace` in VS Code, or open this folder directly.
The React/Vite app, Android project, Supabase SQL sources and Git repository live here at the project root. Run npm commands here.

- Package and application display name: **Chip In** (`chip-in` in npm).
- Live site: https://chip-in.homes/
- APK artifact name for new builds: **ChipIn-Android**.
- `work/`: local QA helpers, migration helpers, logs and tool caches.
- `outputs/`: existing APKs, screenshots and other generated artifacts.
- `outputs/relocation-backup/`: a recoverable duplicate created during relocation; not used by builds or tests.
- `firebase-service-account.json`: the existing local backend credential, kept ignored. Do not commit it or put it in the Android app.

Some internal identifiers intentionally retain the original name so existing users and stickers keep working:

- Android application ID and Firebase registration: `io.github.therealbiebs.ididthedishes`.
- Native sign-in callback: `io.github.therealbiebs.ididthedishes://auth/callback`.
- Existing GitHub repository URL and old sticker host/path: `TheRealBiebs/IDidTheDishes`.
- The Android debug-signing cache key, browser preference keys, secure-storage keys, database/Vault keys and Firebase project identifiers.

These are compatibility identifiers rather than product branding. Changing them requires a separate migration and can otherwise lose local sessions or prevent installing an update over the existing Android app. The Java code namespace and native bridge are branded Chip In independently of the stable Android application ID.

The original workspace remains as a backup because automatic approval review blocked recursive cleanup during relocation. Continue development in this folder.
