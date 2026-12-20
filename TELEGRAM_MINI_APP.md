# Mommy Telegram Mini App

## Current implementation

The React/Vite Mommy application is prepared to run inside Telegram's Mini App webview:

- Loads Telegram's official `telegram-web-app.js` bridge before the app bundle.
- Calls `Telegram.WebApp.ready()` and `expand()` when opened inside Telegram.
- Applies Mommy's soft pink Telegram header/background colors.
- Reads Telegram viewport and safe-area values into CSS variables.
- Continues to work as a regular browser/PWA when Telegram is not present.

## Configure the bot

1. Open Telegram and contact **@BotFather**.
2. Run `/newbot`, choose a display name (for example, Mommy) and a unique username ending in `bot`.
3. Keep the bot token private. Never put it in React, Vite environment variables prefixed with `VITE_`, GitHub source, or a message to ChatGPT.
4. Once the production HTTPS URL is ready, use BotFather's Mini App settings to configure the **Main Mini App** URL.
5. Configure the menu button to open the same URL. Telegram's documented menu-button route is BotFather `/setmenubutton`.
6. Test the app from Telegram on iOS and Android.

## Current URL

Vite is configured with the GitHub Pages base path `/Mommy/`. The expected Pages URL is:

`https://hacksore-erik.github.io/Mommy/`

Confirm GitHub Pages is enabled and that this URL loads successfully before registering it in BotFather. A stable custom HTTPS domain is preferable before public launch.

## Authentication and security — required before public launch

At present, Mommy's existing Supabase email/password authentication remains the sign-in flow. The Mini App bridge does **not** treat Telegram's client-side `initDataUnsafe` as proof of identity.

For Telegram-native sign-in, add a server-side verification endpoint (for example, a Supabase Edge Function) that:

1. Receives the raw `Telegram.WebApp.initData` string.
2. Validates its HMAC signature using the bot token stored only as a server secret.
3. Rejects stale `auth_date` values.
4. Maps the verified Telegram user to an existing Mommy account or creates a linked account.
5. Returns a short-lived authenticated session without exposing the bot token or Supabase service-role key.

Do not expose family records based only on a Telegram user ID supplied by the browser.

## Deployment checklist

- [ ] Verify the GitHub Pages URL and HTTPS.
- [ ] Create the bot with @BotFather.
- [ ] Set Main Mini App and menu-button URLs.
- [ ] Implement server-side Telegram initData verification and account linking.
- [ ] Test existing Supabase sign-in, onboarding, family data, and care logs inside Telegram.
- [ ] Test viewport/safe areas on Telegram iOS and Android.
- [ ] Add monitoring and production error reporting.

Official docs: https://core.telegram.org/bots/webapps


## Secure Telegram account linking

Mommy keeps its existing Supabase email/password session. Inside Telegram, a signed-in user can use **Привязать Telegram** to link the current Telegram identity to the current Mommy account.

- The `telegram-link` Edge Function validates the Supabase access token with Supabase Auth.
- It independently validates Telegram `initData` using the server-side `TELEGRAM_BOT_TOKEN` and rejects data older than one hour.
- Telegram IDs and Mommy user IDs are unique in `public.telegram_accounts`; an identity already linked to another account is rejected.
- The table has RLS enabled and no client policies. Only the server-side function writes to it.
- This is account linking, not passwordless Telegram sign-in. A user must first sign in to Mommy using the existing email/password flow.

Required Supabase secret: `TELEGRAM_BOT_TOKEN`. Never add it to Vite variables, GitHub, or frontend code.
