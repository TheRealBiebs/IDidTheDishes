# chip-in.homes cutover

Prepared locally; do not deploy the new chip URL generator until the domain serves the app over HTTPS and Supabase allows its callback.

1. GitHub repository Settings → Pages → Custom domain: `chip-in.homes`. This repository uses GitHub Actions, so a CNAME file alone does not configure Pages.
2. Spaceship Advanced DNS: replace the parking records for the apex with the following. Keep unrelated mail and verification records.

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | therealbiebs.github.io |

3. Once GitHub has issued the certificate, enable Enforce HTTPS. DNS/certificate provisioning can take up to 24 hours.
4. Supabase Auth → URL Configuration: set Site URL to `https://chip-in.homes/`, add `https://chip-in.homes/` to Redirect URLs, and retain the old GitHub URL, localhost development URLs and Android callback. Google OAuth's Supabase callback stays `https://oqciivgizvuzuxxzhglq.supabase.co/auth/v1/callback`; its client secret does not need changing.
5. Deploy the domain compatibility files, then verify the new root, Google sign-in return, and an old sticker URL's redirect with its `tag` query intact. Use an invalid/test token, not a household's real chore, for redirect checks.
6. Ship an updated Android APK. Older APKs only recognize the GitHub host. The updated native manifest, Java NFC validator and JS lifecycle accept both hosts; permanently locked old stickers do not need rewriting.

New chip URLs: `https://chip-in.homes/?tag=<existing-uuid-format>`. Existing sticker tokens/claims remain in the same Supabase project. Native and browser scanners retain the explicit old host/path allowlist.

The browser and PWA login sessions, installation and notification permissions belong to their origin. Users will need to sign in on the new domain, install its PWA, and enable notifications there. Existing marketing QR PNG/SVG and push notification destinations intentionally still use the old URL until the redirect is verified; they must continue to work through GitHub's redirect. Do not delete the repository/Pages site or old link support.

Sources: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site and https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages
