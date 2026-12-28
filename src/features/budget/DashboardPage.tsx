import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { CreditCard, Eye, EyeOff, KeyRound, LockKeyhole, LogOut, RefreshCw, ShieldCheck } from 'lucide-react'
import type { BudgetUser, Category, Transaction, TransactionType } from '../../lib/types'
import { formatMoney } from '../../lib/money'
import type { BudgetGroup } from '../../lib/budget'
import type { CategoryDraft, EntryDraft } from './types'
import { OverviewCard } from './components/OverviewCard'
import { EntryForm } from './components/EntryForm'
import { ActivityList } from './components/ActivityList'
import { CategoryDialog } from './components/CategoryDialog'

export type DashboardPageProps = {
  user: BudgetUser
  balance: number
  balanceHidden: boolean
  onToggleBalance: () => void
  passwordFormOpen: boolean
  setPasswordFormOpen: (open: boolean) => void
  newPassword: string
  setNewPassword: (value: string) => void
  authSaving: boolean
  onSavePassword: (event: FormEvent<HTMLFormElement>) => void
  signingOut: boolean
  onSignOut: () => void
  error: string
  onReload: () => void
  month: Date
  isCurrentMonth: boolean
  monthIncome: number
  monthExpenses: number
  monthTransactions: Transaction[]
  expenseGroups: BudgetGroup[]
  incomeGroups: BudgetGroup[]
  loading: boolean
  expandedGroups: Set<string>
  onChangeMonth: (direction: number) => void
  onChooseType: (type: TransactionType) => void
  editingId: string | null
  setEditingId: (id: string | null) => void
  entryDialogOpen: boolean
  setEntryDialogOpen: (open: boolean) => void
  draft: EntryDraft
  setDraft: Dispatch<SetStateAction<EntryDraft>>
  availableCategories: Category[]
  saving: boolean
  onSaveTransaction: (event: FormEvent<HTMLFormElement>) => void
  onCancelEdit: () => void
  categoryDraft: CategoryDraft
  setCategoryDraft: Dispatch<SetStateAction<CategoryDraft>>
  categoryDialog: boolean
  setCategoryDialog: (open: boolean) => void
  categorySaving: boolean
  iconSearch: string
  setIconSearch: (value: string) => void
  onSaveCategory: (event: FormEvent<HTMLFormElement>) => void
  onToggleGroup: (categoryId: string) => void
  onEditTransaction: (transaction: Transaction) => void
  onDeleteTransaction: (transaction: Transaction) => void
}

export function DashboardPage(props: DashboardPageProps) {
  const { user, balance, balanceHidden, onToggleBalance, passwordFormOpen, setPasswordFormOpen, newPassword, setNewPassword, authSaving, onSavePassword, signingOut, onSignOut, error, onReload } = props

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Pocket Budget home"><span className="brand-mark"><CreditCard size={21} strokeWidth={2.2} /></span><span>Pocket<span className="brand-light">Budget</span></span></a>
        <div className="account-actions">
          <div className="secure-badge"><ShieldCheck size={16} /></div>
          <span className="account-email" title={user.email}>{user.displayName || user.email}</span>
          <button type="button" className="sign-out-button set-password-button" onClick={() => setPasswordFormOpen(!passwordFormOpen)} aria-label="Set password" title="Set password"><KeyRound size={15} />Set password</button>
          <button type="button" className="sign-out-button" onClick={onSignOut} disabled={signingOut}><LogOut size={15} />{signingOut ? 'Signing out…' : 'Sign out'}</button>
        </div>
      </header>
      {passwordFormOpen && <form className="password-link-form" onSubmit={onSavePassword}>
        <label className="form-label">Add or change your password for {user.email}<input className="text-input" type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
        <button className="save-button" disabled={authSaving}>{authSaving ? 'Saving…' : 'Save password'}</button>
      </form>}

      <main id="home" className="dashboard">
        <section className="intro-row">
          <div className="total-balance-block">
            <div className="balance-heading"><p className="eyebrow header-total">TOTAL BALANCE</p><button type="button" className="balance-visibility-toggle" aria-label={balanceHidden ? 'Show total balance' : 'Hide total balance'} aria-pressed={balanceHidden} title={balanceHidden ? 'Show total balance' : 'Hide total balance'} onClick={onToggleBalance}>{balanceHidden ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
            <strong className={`total-balance-amount ${balance < 0 ? 'negative' : 'positive'}`}>{balanceHidden ? '******' : formatMoney(balance)}</strong>
          </div>
        </section>

        {error && <div className="alert" role="alert"><span>{error}</span><button type="button" onClick={onReload} aria-label="Retry"><RefreshCw size={15} /></button></div>}

        <section className="work-grid">
          <div className="dashboard-top-card">
            <OverviewCard month={props.month} isCurrentMonth={props.isCurrentMonth} monthExpenses={props.monthExpenses} monthIncome={props.monthIncome} expenseGroups={props.expenseGroups} onChangeMonth={props.onChangeMonth} chooseType={props.onChooseType} setEditingId={props.setEditingId} setEntryDialogOpen={props.setEntryDialogOpen} />
            <EntryForm entryDialogOpen={props.entryDialogOpen} editingId={props.editingId} draft={props.draft} availableCategories={props.availableCategories} saving={props.saving} setEntryDialogOpen={props.setEntryDialogOpen} setDraft={props.setDraft} setCategoryDraft={props.setCategoryDraft} setCategoryDialog={props.setCategoryDialog} chooseType={props.onChooseType} onSave={props.onSaveTransaction} onCancelEdit={props.onCancelEdit} />
          </div>
          <ActivityList loading={props.loading} monthTransactions={props.monthTransactions} expenseGroups={props.expenseGroups} incomeGroups={props.incomeGroups} expandedGroups={props.expandedGroups} onToggleGroup={props.onToggleGroup} onEdit={props.onEditTransaction} onDelete={props.onDeleteTransaction} />
        </section>
      </main>
      <footer className="footer"><span>Made for your money and your eyes only.</span><span><a href="/privacy">Privacy policy</a><LockKeyhole size={13} /> Protected by a private sign-in</span></footer>
      <CategoryDialog open={props.categoryDialog} draft={props.categoryDraft} saving={props.categorySaving} iconSearch={props.iconSearch} setDraft={props.setCategoryDraft} setIconSearch={props.setIconSearch} onClose={() => props.setCategoryDialog(false)} onSave={props.onSaveCategory} />
    </div>
  )
}
