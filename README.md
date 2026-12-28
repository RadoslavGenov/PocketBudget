# PocketBudget

A public budgeting app with private accounts. Anyone with a Google account can sign in. Each person gets their own categories and transaction history.

## Features

- Record income and expenses with amount, category, date, and an optional note
- Edit an entry in the same form used to create it
- Confirm before deleting an entry
- Group monthly activity by category and show spending and income charts
- Create categories with a name, color, and icon
- Keep each account's budget private with a revocable, app-managed Google sign-in session
- Extend the session while the user is active and expire it after 60 days without activity

The app starts in EUR. This first version uses one currency.

## Code layout

- `src/App.tsx` routes between privacy, authentication, and the signed-in dashboard.
- `src/features/app/useBudgetController.ts` owns browser session state and budget actions.
- `src/features/auth/` contains the sign-in screen.
- `src/features/budget/` contains the dashboard composition and the overview, entry, activity, and category components.
- `src/lib/` contains API access, shared data types, money/date helpers, icon mappings, and budget calculations.
- `worker/index.ts` owns the HTTP API and authentication/session handling.
- `mobile/` is the Expo and React Native app; its layout is documented in `mobile/README.md`.

## Run locally

Requirements: Node.js 22.19 or newer and npm. This project has Node.js 22.23.4 installed through nvm; select it in a terminal with `nvm use 22.23.4` before building or deploying.

```sh
npm install
npm run db:local
```

Create a `.dev.vars` file in the project root for a Google OAuth client that includes this authorized redirect URI:

```text
http://localhost:5173/api/auth/google/callback
```

Put the client values in `.dev.vars` (the file is git-ignored):

```dotenv
GOOGLE_CLIENT_ID="your-local-web-client-id"
GOOGLE_CLIENT_SECRET="your-local-client-secret"
```

Then start the app:

```sh
npm run dev
```

Open the localhost URL printed by Vite. OAuth callback URLs must match the Google client exactly.

## Deploy on Cloudflare

### 1. Create a Google OAuth client

In [Google Cloud Console](https://console.cloud.google.com/), create or select a project and open Google Auth Platform:

1. Configure the app as **External**. Use **PocketBudget** as the app name and an email address you monitor as the support email (Google displays it to users).
2. On the Branding page, set the homepage to `https://my-personal-budget.trackbudget.workers.dev/` and the privacy policy to `https://my-personal-budget.trackbudget.workers.dev/privacy`. The app serves a public description at `/` and its privacy policy at `/privacy`.
3. Leave the logo empty for now; Google says uploading one triggers verification. The terms of service link is optional and can remain blank until a terms page exists.
4. Keep the requested sign-in scopes to `openid`, `email`, and `profile`.
5. Create an OAuth client of type **Web application**.
6. Add this exact authorized redirect URI:

   ```text
   https://my-personal-budget.trackbudget.workers.dev/api/auth/google/callback
   ```

For local development, also add `http://localhost:5173/api/auth/google/callback`. Use the External testing stage while setting up, then publish the app when it is ready for any Google account to sign in. If Google requires domain ownership verification for the homepage or privacy URL, use a custom domain you own; the current `workers.dev` hostname is Cloudflare-managed. The app does not request Google Drive, Gmail, or other Google data.

### 2. Sign in to Cloudflare and check the D1 database

Sign in to the Cloudflare CLI:

```sh
npx cf auth login
```

This project already has a D1 database ID in `wrangler.jsonc`. If you are setting up a new Cloudflare account instead, create the database and replace that ID:

```sh
npx cf d1 create --name personal-budget
```

Apply the migrations to the remote database:

```sh
npm run db:remote
```

The second migration creates users, sessions, user-owned categories, and user-owned transactions. New accounts start with no transactions and receive their own starter categories. No budget records are imported.

### 3. Add the Google client secrets

Log Wrangler in if needed:

```sh
npx wrangler login
```

Add the Google client ID and secret to the Worker. Wrangler will prompt for each value; don’t put secret values in `wrangler.jsonc` or source files.

```sh
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

### 4. Make only this Worker public

After the Google secrets are set and the new Worker is deployed, open **Workers & Pages > my-personal-budget > Access**. Add a Worker-level policy with decision **Bypass** and include **Everyone** for **All traffic**. This makes the page and its sign-in endpoint reachable to any visitor; the app's own Google session then protects each person's budget API.

Keep the account-wide **All Workers** Access rule. Cloudflare applies the more specific Worker rule first, so this Worker-level bypass makes only `my-personal-budget` public while the account-wide rule continues to protect the other Workers. Do not create a separate hostname-based self-hosted Access application for this Worker: hostname rules take precedence over Worker rules and could leave an extra login page in front of the app.

### 5. Build and deploy

```sh
npm run build
npm run deploy
```

Open `https://my-personal-budget.trackbudget.workers.dev`. Select **Continue with Google** and complete sign-in. Google should return to the exact callback URL configured in step 1.

### 6. Check the account separation

Use two Google accounts to confirm the behavior:

1. Sign in with the first account and add an entry.
2. Sign out, then sign in with the second account. It should have an empty transaction list and only its own categories.
3. Add an entry to the second account, then switch back. The first account should still show only its own entry.
4. Confirm editing and deleting entries work, with a confirmation before deletion.

## Security details

- Google’s stable account subject identifies a user. Email is only used as profile information.
- The Worker validates Google’s signed identity token and OAuth state before creating an account session.
- The browser receives a random `Secure`, `HttpOnly`, `SameSite=Lax` session cookie. D1 stores only its SHA-256 hash.
- Every category and transaction query is scoped to the user found through the session. The API does not trust a user ID sent by the browser.
- Signing out revokes the session in D1. A session expires after 60 days without activity; activity extends its expiry.
- The old single-user category and transaction tables are left unused by the public API. The new app uses separate user-owned tables.

## Free tier and backups

Cloudflare currently lists 100,000 Worker requests per day on Workers Free and 5 million D1 row reads plus 100,000 writes per day on D1 Free. If a D1 daily read or write cap is reached, queries of that type can fail until the limit resets. Check the Cloudflare dashboard for current limits.

To export the remote database to a local SQL file:

```sh
npx wrangler d1 export personal-budget --remote --output=personal-budget-backup.sql
```

Keep the backup somewhere private. The backup file is git-ignored.
