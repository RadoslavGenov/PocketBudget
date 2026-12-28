import { CreditCard } from 'lucide-react'

export function PrivacyPage() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Pocket Budget home">
          <span className="brand-mark"><CreditCard size={21} strokeWidth={2.2} /></span>
          <span>Pocket<span className="brand-light">Budget</span></span>
        </a>
        <a className="privacy-home-link" href="/">Back to PocketBudget</a>
      </header>
      <main className="privacy-page">
        <article className="privacy-content">
          <p className="eyebrow">POCKETBUDGET</p>
          <h1>Privacy policy</h1>
          <p className="privacy-updated">How PocketBudget handles sign-in and budget information.</p>
          <h2>Information we store</h2>
          <p>When you sign in with Google, PocketBudget receives and stores your Google account identifier, email address, and, when provided, display name. PocketBudget also stores the income and expense entries, notes, dates, and categories you add.</p>
          <h2>How we use Google information</h2>
          <p>Google account information is used only to create your PocketBudget account, identify your account when you return, and keep your budget associated with you. PocketBudget does not request access to Gmail, Google Drive, contacts, or other Google services.</p>
          <h2>Storage and sharing</h2>
          <p>Account and budget data are stored in Cloudflare D1 for PocketBudget to provide the service. Cloudflare processes data as the hosting and database provider. PocketBudget does not sell personal information or use Google account data for advertising.</p>
          <h2>Sessions and your choices</h2>
          <p>Web sign-in uses a secure browser cookie. Mobile sign-in stores a revocable credential in device secure storage. Both sessions expire after 60 days without activity. You can sign out at any time. You can edit or delete individual budget entries in the app. To request deletion of your account and its remaining data, contact the support email shown on the Google sign-in consent screen.</p>
          <h2>Contact</h2>
          <p>For privacy questions or account deletion requests, use the support email shown on the PocketBudget Google sign-in consent screen.</p>
          <a className="privacy-back-button" href="/">Return to PocketBudget</a>
        </article>
      </main>
      <footer className="footer"><span>Made for your money and your eyes only.</span><span>Privacy policy</span></footer>
    </div>
  )
}
