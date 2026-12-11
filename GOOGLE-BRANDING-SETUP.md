# Free Google sign-in branding

Status: not submitted. Google Cloud browser access was declined. The app's Google OAuth client and Supabase callback must remain in place.

In the existing Google Cloud project that owns client `432211795895-2ntno6m6mllctlj7q3bcjo5r26bb0dlv.apps.googleusercontent.com`, open Google Auth Platform → Branding:

| Field | Value |
| --- | --- |
| App name | Chip In |
| User support email | andrewpbieber@gmail.com |
| Logo | public/icon-512.png |
| Application home page | https://chip-in.homes/?view=welcome |
| Privacy policy | https://chip-in.homes/privacy.html |
| Terms of service | Leave empty until a terms page has been prepared and published; do not enter an unavailable URL |
| Authorized domain | chip-in.homes; retain provider domains already required by the existing client |
| Developer contact | An address the app owner monitors |

Verify `chip-in.homes` in Google Search Console using an account that is also an owner/editor of the Google Cloud project. A Domain property will generate a unique TXT value to add at Spaceship; do not invent or reuse a verification value from another domain. Keep that TXT record after verification.

In Audience, use the appropriate External/production publishing setting for friends outside test users. In Data Access, keep the existing basic sign-in permissions (`openid`, email and profile); don't add Gmail/Drive scopes. Submit Branding for verification in the Verification Center. Google approval is required before the name/logo are shown to everyone; no immediate UI change is guaranteed.

Keep the existing authorized redirect URI unchanged:
`https://oqciivgizvuzuxxzhglq.supabase.co/auth/v1/callback`

This free route verifies the **Chip In name/logo**. It does not rename the Supabase auth host to chip-in.homes. A provider domain may still be shown in parts of Google's flow.

References:
- https://support.google.com/cloud/answer/15549049?hl=en
- https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
- https://supabase.com/docs/guides/auth/social-sign-in/auth-google
