# PocketBudget store preparation

## Listing draft

- **App name:** PocketBudget
- **Category:** Finance
- **Short description:** A private, simple way to track monthly income and expenses.
- **Full description:** Keep your personal budget clear with PocketBudget. Record income and expenses, create categories with your own colors and icons, review monthly totals, and see how spending is divided across categories. Your entries stay with your account, and the balance can be hidden on screen for privacy.
- **Suggested keywords:** budget, expenses, income, spending, money tracker, personal finance, monthly budget
- **Support URL:** `https://my-personal-budget.trackbudget.workers.dev/` (confirm the current published support destination before submission)
- **Privacy policy URL:** `https://my-personal-budget.trackbudget.workers.dev/privacy`

## Data disclosure draft

Confirm each answer against the deployed Worker and the final app before entering the Apple App Privacy and Google Play Data safety forms.

- **Account information:** email address, display name when provided, and a Google account identifier when Google sign-in is used.
- **Budget data:** amounts, dates, notes, entry type, and user-created categories and their icon/color settings.
- **Purpose:** account creation and sign-in, storing and showing the user's budget, and syncing the same budget between web and mobile.
- **Sharing and advertising:** PocketBudget does not sell personal information and does not use Google account data for advertising. Cloudflare hosts the Worker and D1 database and processes data to provide the service.
- **Authentication:** the native session credential is stored in iOS Keychain or Android Keystore through Expo SecureStore and sent to the Worker over HTTPS. Google sign-in uses the system browser and requests only `openid`, `email`, and `profile` scopes.
- **Deletion:** the current policy directs account-deletion requests to the support email on the Google OAuth consent screen. Confirm that email and document the support process before submission; the mobile app currently supports deleting individual budget entries, not deleting an account.

## Release checklist

- Confirm the `com.pocketbudget.mobile` identifiers are available and keep them stable after creating store records.
- Add the final 1024 × 1024 app icon and any platform-specific icon assets.
- Capture current iPhone and Android screenshots from release builds.
- Confirm the public privacy and support URLs, OAuth consent-screen support email, and account-deletion process.
- Review App Store privacy answers and Google Play Data safety answers against the production data flow.
- Connect the Expo project with `eas build:configure`, configure signing, and create preview builds on both platforms.
- Complete an internal review of sign-in, account data isolation, privacy masking, entry CRUD, category creation, and month navigation.
- Enter the listing and privacy details in App Store Connect and Google Play Console, then prepare the first production builds.
- Submit and publish only after a separate release decision.
