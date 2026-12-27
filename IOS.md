# iPhone app

The iPhone app bundles the React frontend with Capacitor 8 and uses the same Supabase backend as the website. It requires iOS 15 or newer. Scanning a sticker without opening the app first requires an iPhone XS, XR or newer.

## How scanning works

1. Hold the top of an unlocked iPhone near a sticker. iOS shows a banner.
2. Tap the banner. Chip In opens at that sticker, and an assigned chore logs for a signed-in household member.

iOS always requires the banner tap. The app does not read NFC itself, so it needs no NFC permission. This works once the release setup below is complete; until then the banner opens Safari.

Stickers written with the old `therealbiebs.github.io/IDidTheDishes` address still open Safari. iOS checks app links at the domain root, which a project Pages site cannot provide.

## Build

Requires macOS with Xcode 26 or newer, and Node 22 or newer.

```sh
npm ci
npm run ios:sync
npm run ios:open
```

Select a team under **Signing & Capabilities**, choose your iPhone, and press Run. Run `npm run ios:sync` again after every frontend change.

A free Apple ID can run the Debug build for 7 days at a time, under a bundle ID of your own. Only the Release build uses `App.entitlements`, because Associated Domains needs a paid Apple Developer account.

Supabase Auth's redirect allowlist must include `io.github.therealbiebs.ididthedishes://auth/callback`. The Android app uses the same address.

## Test scans without a paid account

The app also accepts `io.github.therealbiebs.ididthedishes://scan?tag=<sticker uuid>`. To open it from a sticker:

1. In Shortcuts, choose **Automation → + → NFC**, then scan the sticker.
2. Choose **Run Immediately**.
3. Add an **Open URLs** action with the address above, using the UUID after `?tag=` in the sticker's link.

## Release setup

1. Enable **Associated Domains** for `io.github.therealbiebs.ididthedishes` in the Apple Developer account.
2. Publish this file at `https://chip-in.homes/.well-known/apple-app-site-association`, replacing `TEAMID`. It has no file extension and must be served without a redirect.

   ```json
   {
     "applinks": {
       "details": [
         {
           "appIDs": ["TEAMID.io.github.therealbiebs.ididthedishes"],
           "components": [
             { "/": "/", "?": { "tag": "?*" } },
             { "/": "/", "?": { "invite": "?*" } }
           ]
         }
       ]
     }
   }
   ```

   Placing it in `public/.well-known/` includes it in the site build. Confirm it is live after deploying.
3. Archive the Release build and install it through TestFlight.
4. On a physical iPhone, test a sticker with the app closed, in the background and open, and signed out.

## Not included yet

- Phone notifications. The push backend only supports Firebase tokens from Android.
- Writing stickers. Use the Android app's Tag workshop.
