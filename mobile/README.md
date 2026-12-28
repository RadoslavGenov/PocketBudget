# PocketBudget Mobile

Native PocketBudget for iOS and Android, built with Expo and React Native. The app talks to the same Cloudflare Worker and D1 data as the web app.

## Code layout

- `App.tsx` provides safe areas and selects the authentication or dashboard screen.
- `src/hooks/usePocketBudget.ts` coordinates native session, budget, and modal actions.
- `src/api.ts` is the typed Worker client and secure session storage adapter.
- `src/domain/` holds date, grouping, and display helpers plus screen state types.
- `src/screens/` contains the authentication and dashboard layouts.
- `src/components/` contains activity, entry and category modals, shared modal primitives, and account sheets.
- `src/styles.ts` and `src/theme.ts` keep native layout and palette out of the screen components.

## Run locally

Requirements: Node.js 22.13 or newer, npm, and an Android emulator or iOS simulator. A physical phone can also use an Expo development build.

```sh
cd mobile
cp .env.example .env
npm install
npm start
```

The API base URL is read from `EXPO_PUBLIC_API_BASE_URL`. For a local Worker dev server, point it at the host and port shown by `npm run dev -- --host 0.0.0.0` from the repository root. Android emulators usually reach the host through `http://10.0.2.2:5173`; iOS simulators can use `http://localhost:5173`. A physical phone needs the Mac's LAN address and the dev server bound to the network. The production URL in `.env.example` can be used after the native Worker routes and migration have been deployed.

Run the app on a simulator with `npm run android` or `npm run ios` when the required native toolchain is installed. The Google sign-in callback uses the `pocketbudget://auth/callback` app scheme, so use a development build when checking the sign-in handoff.

## Shared Worker setup

The native app needs the `/api/native/auth/*` routes in `worker/index.ts` and migration `0007_native_sessions.sql`. The migration adds the native OAuth callback settings and short-lived, proof-key-bound exchange codes. It does not change or replace web cookie sessions. Set `MOBILE_APP_SCHEME=pocketbudget` in the Worker environment, run the migration on the target D1 database, then deploy the updated Worker before pointing the app at that environment.

For local development, the root `npm run db:local` command applies the local migrations. For a production database, review the migration and deploy the Worker through the existing root project workflow; this repository change does not apply the remote migration or deploy the Worker.

## Build profiles

`eas.json` contains development, internal preview, and production profiles. Run `npx eas-cli@latest login` and `npx eas-cli@latest build:configure` to connect this project to an Expo account and create its EAS project ID. Then use `npx eas-cli@latest build --profile development --platform android` or the corresponding `ios` command. Production builds require the Apple and Google Play developer accounts and valid signing setup. Store upload and publication are not part of this project setup.

The identifiers currently configured in `app.json` are `com.pocketbudget.mobile` for both platforms. Check availability and ownership before creating public store records. The project still needs final app-store icon and screenshot assets, a verified support contact, account-deletion handling, and actual store metadata entered in the publisher consoles.
