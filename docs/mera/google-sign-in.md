# Google sign-in

Mera offers "Sign in with Google" on the workspace sign-in page and "Continue with Google" on owner sign-up. It uses Google Identity Services ID tokens: the browser gets a signed token from Google and posts it to `POST /api/mera/v1/identity/google`, and the server checks the signature against Google's public keys, the audience (our client ID), the issuer, expiry and that Google has verified the email. There is no client secret and no redirect URI.

## Google Cloud setup

Mera has its own Google Cloud project (separate from Zidi) so the Google popup shows the Mera name and logo.

1. OAuth consent screen / Branding: app name **Mera**, External audience, authorized domain `meratechnologies.com`, scopes `openid`, `email`, `profile`. Publish the app so any Google account can sign in.
2. Create an OAuth client of type **Web application** with these Authorized JavaScript origins:
   - `https://meratechnologies.com`
   - `https://mera-web-staging.up.railway.app`
   - `http://localhost:5173` and `http://localhost:3000` (local development)
3. Leave redirect URIs empty. Do not configure the client secret anywhere.

Google does not accept wildcard origins, so the button is hidden on venue subdomains (`cafe.meratechnologies.com` and so on); staff there keep email and password sign-in.

## Server setting

Set `GOOGLE_OAUTH_CLIENT_ID` on the `mera-web` service and redeploy. An empty value hides the option and the sign-in route answers 404. A comma-separated list accepts several client IDs as token audiences; the button uses the first.

The server needs outbound HTTPS to `www.googleapis.com` (signing keys, cached per Google's `Cache-Control`). The page loads `https://accounts.google.com/gsi/client`; the Content-Security-Policy, `Cross-Origin-Opener-Policy: same-origin-allow-popups` and `Referrer-Policy: strict-origin-when-cross-origin` headers in `server/app.js` allow this.

## Account rules

- The Google account is linked by its stable Google ID in `mera_google_accounts`, so a later email change at Google still opens the same Mera account.
- An existing account with the same email signs in and keeps its role. An account already linked to a different Google ID is refused.
- A pending email sign-up (inactive, unverified owner identity with the same email) is verified by Google and activated.
- Other inactive accounts stay locked. Platform operator (`admin`) accounts must use password and authenticator.
- A new email creates a verified owner identity (`verification_mode = 'google'`) with an unusable random password, then opens owner setup. The recipient allowlist (`MERA_EMAIL_ALLOWED_RECIPIENTS` / `MERA_EMAIL_RECIPIENT_POLICY`) still applies to new accounts.
- Owner checks accept `verification_mode` `provider` or `google`.

Tests: `tests/mera-google-identity.test.js` (server, with locally signed tokens) and `tests/mera-google-signin-ui.test.tsx` (button). No live Google credentials are needed.
