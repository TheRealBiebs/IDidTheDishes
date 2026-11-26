# iPhone chip scans and isolated sign-ins

Safari Private Browsing uses a separate ephemeral session for each tab, including cookies. Moving Supabase tokens from localStorage into JavaScript cookies would not reliably share authentication between those tabs. This static GitHub Pages app also has no server to issue HttpOnly authentication cookies. Existing browser/native Supabase session storage is retained.

Source: [WebKit tracking prevention — Private Browsing](https://webkit.org/tracking-prevention/).

When a scan opens a signed-out tab, expand **Already signed in in another tab or the app?**, then **Copy chip link**. Open the signed-in Chip In tab or installed PWA, choose **Overview → Open a chip link**, paste, and open. A configured member chip logs immediately; an unclaimed chip follows the existing admin-only claim flow. Only the public chip URL is copied, never authentication credentials. Clipboard denial offers manual copying/pasting. This is an explicit user handoff, not shared authentication.

Non-auth preferences and retry metadata fall back to page memory if browser storage is blocked. Supabase already uses memory storage when localStorage is unavailable. Memory-only sessions/metadata cannot survive a page exit or full OAuth redirect; the copied chip can be reopened after signing in. There is no promise of persistent login in private browsing.

The manifest requests `launch_handler.client_mode: navigate-existing` for supporting browsers. Safari does not support this field, so it cannot force NFC links into the installed iPhone PWA or reuse a Safari private tab. Safari and the installed PWA may have separate sign-ins. A future native iPhone app with associated HTTPS links can provide a different launch path; none is implemented here.

Sources: [Chrome launch handler documentation](https://developer.chrome.com/docs/web-platform/launch-handler), [MDN browser compatibility data](https://github.com/mdn/browser-compat-data/blob/main/manifests/webapp/launch_handler.json).

Before release, test on a physical iPhone with the reporter's privacy configuration: signed-in private tab plus a fresh NFC tab; installed PWA plus fresh NFC tab; clipboard permission denied/manual paste; configured member chip, foreign household chip and unclaimed chip. Automated isolated browser contexts verify the handoff logic but do not reproduce Safari's OS-level NFC handling.
