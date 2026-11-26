# iPhone chip scans and isolated sign-ins

Safari Private Browsing uses a separate ephemeral session for each tab, including cookies. Moving Supabase tokens from localStorage into JavaScript cookies would not reliably share authentication between those tabs. This static GitHub Pages app also has no server to issue HttpOnly authentication cookies. Existing browser/native Supabase session storage is retained.

Source: [WebKit tracking prevention — Private Browsing](https://webkit.org/tracking-prevention/).

The copy/paste chip-link handoff has been removed from Overview and scan pages. It did not solve automatic NFC scanning into the signed-in iPhone PWA. Configured member chips still log automatically when opened in a signed-in context, and unclaimed chips retain the admin-only claim flow. Separate private tabs may require separate sign-ins.

Non-auth preferences and retry metadata fall back to page memory if browser storage is blocked. Supabase already uses memory storage when localStorage is unavailable. Memory-only sessions/metadata cannot survive a page exit or full OAuth redirect. There is no promise of persistent login in private browsing.

The manifest requests `launch_handler.client_mode: navigate-existing` for supporting browsers. Safari does not support this field, so it cannot force NFC links into the installed iPhone PWA or reuse a Safari private tab. Safari and the installed PWA may have separate sign-ins. A future native iPhone app with associated HTTPS links can provide a different launch path; none is implemented here.

Sources: [Chrome launch handler documentation](https://developer.chrome.com/docs/web-platform/launch-handler), [MDN browser compatibility data](https://github.com/mdn/browser-compat-data/blob/main/manifests/webapp/launch_handler.json).

Physical iPhone testing remains necessary for OS-level NFC handling with the reporter's privacy configuration. Automated browser checks do not reproduce Safari's launch behavior. The manifest and blocked-storage handling do not resolve private-tab authentication isolation.
