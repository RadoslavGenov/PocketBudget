import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  CreditCard,
  KeyRound,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react'
import { api } from './lib/api'
import { CategoryIcon, iconChoices } from './lib/icons'
import { dateInputValue, displayMonth, formatMoney, formatShortDate, monthKey } from './lib/money'
import type { BudgetUser, Category, CategoryInput, Transaction, TransactionInput, TransactionType } from './lib/types'
import './App.css'

const swatches = [
  '#EBA252',
  '#6FA58E',
  '#6E91C5',
  '#BE83A2',
  '#D98D3B',
  '#9B83C7',
  '#7F91A5',
  '#D5B95B',
  '#6BB7B0',
  '#8A9B91',
  '#C98536',
  '#347B57',
  '#5E6FC2',
  '#AA6F45',
  '#E6B66F',
  '#48A7A0',
  '#7B65A8',
  '#87944B',
  '#536D85',
  '#B18439'
]

type Draft = {
  type: TransactionType
  amount: string
  categoryId: string
  transactionDate: string
  note: string
}

const emptyDraft = (
  type: TransactionType = 'income',
  transactionDate = dateInputValue()
): Draft => ({
  type,
  amount: '',
  categoryId: '',
  transactionDate,
  note: ''
})

function dateForMonth(month: Date) {
  const today = new Date()
  const day = Math.min(
    today.getDate(),
    new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  )
  return dateInputValue(new Date(month.getFullYear(), month.getMonth(), day))
}

function initialAuthMessage() {
  const code = new URLSearchParams(window.location.search).get('auth')
  if (code) window.history.replaceState(null, '', window.location.pathname)
  if (code === 'not-configured') return 'Google sign-in is not configured yet. Add the OAuth client settings from the deployment guide.'
  if (code === 'cancelled') return 'Google sign-in was cancelled. You can try again when you are ready.'
  if (code === 'error') return 'Google sign-in could not be completed. Please try again.'
  return ''
}

function amountToCents(value: string) {
  const normalized = value.trim().replace(',', '.')
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(normalized)) return null
  const [whole, fraction = ''] = normalized.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

function App() {
  const [user, setUser] = useState<BudgetUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authMessage, setAuthMessage] = useState(initialAuthMessage)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authName, setAuthName] = useState('')
  const [authSaving, setAuthSaving] = useState(false)
  const [passwordFormOpen, setPasswordFormOpen] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [draft, setDraft] = useState<Draft>(() =>
    emptyDraft('income', dateForMonth(month))
  )
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [categoryDialog, setCategoryDialog] = useState(false)
  const [categoryDraft, setCategoryDraft] = useState<CategoryInput>({
    name: '', type: 'expense', color: swatches[0], icon: 'utensils',
  })
  const [categorySaving, setCategorySaving] = useState(false)
  const [iconSearch, setIconSearch] = useState('')
  const [entryDialogOpen, setEntryDialogOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set()
  )
  const [balanceHidden, setBalanceHidden] = useState(false)

  async function submitPasswordAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthSaving(true)
    setAuthMessage('')
    try {
      if (authMode === 'signup') await api.passwordSignup(authEmail, authPassword, authName)
      else await api.passwordLogin(authEmail, authPassword)
      const { user: nextUser } = await api.session()
      setUser(nextUser)
      if (nextUser) void loadData()
    } catch (authError) {
      setAuthMessage(authError instanceof Error ? authError.message : 'Could not sign in.')
    } finally {
      setAuthSaving(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setAuthSaving(true)
    try {
      await api.setPassword(user.email, newPassword)
      setPasswordFormOpen(false)
      setNewPassword('')
      setAuthMessage('Password sign-in is ready for this account.')
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Could not save your password.')
    } finally {
      setAuthSaving(false)
    }
  }

  async function loadData() {
    setError('')
    try {
      const [nextCategories, nextTransactions] = await Promise.all([api.categories(), api.transactions()])
      setCategories(nextCategories)
      setTransactions(nextTransactions)
      setDraft((current) => ({
        ...current,
        categoryId: nextCategories.some((category) => category.id === current.categoryId && category.type === current.type)
          ? current.categoryId
          : nextCategories.find((category) => category.type === current.type)?.id ?? '',
      }))
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load your budget.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    const handleAuthRequired = () => {
      setUser(null)
      setLoading(false)
      setAuthMessage('Your sign-in expired. Sign in with Google to continue.')
    }
    window.addEventListener('budget-auth-required', handleAuthRequired)

    void api.session()
      .then(({ user: sessionUser }) => {
        if (!active) return
        setUser(sessionUser)
        if (sessionUser) void loadData()
      })
      .catch(() => {
        if (active) setAuthMessage('Could not check your sign-in. Please reload and try again.')
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })

    return () => {
      active = false
      window.removeEventListener('budget-auth-required', handleAuthRequired)
    }
  }, [])

  const monthTransactions = useMemo(() => transactions.filter((transaction) => transaction.transactionDate.startsWith(monthKey(month))), [transactions, month])
  const monthIncome = monthTransactions.filter((transaction) => transaction.type === 'income').reduce((total, transaction) => total + transaction.amountCents, 0)
  const monthExpenses = monthTransactions
    .filter((transaction) => transaction.type === 'expense')
    .reduce((total, transaction) => total + transaction.amountCents, 0)
  const allTimeBalance = transactions.reduce((total, transaction) => total + (transaction.type === 'income' ? transaction.amountCents : -transaction.amountCents), 0)
  const expenseGroups = useMemo(() => {
    const expenses = monthTransactions.filter((transaction) => transaction.type === 'expense')
    const totals = new Map<string, { category: Category | undefined; total: number; items: Transaction[] }>()
    for (const transaction of expenses) {
      const group = totals.get(transaction.categoryId) ?? {
        category: categories.find((category) => category.id === transaction.categoryId), total: 0, items: [],
      }
      group.total += transaction.amountCents
      group.items.push(transaction)
      totals.set(transaction.categoryId, group)
    }
    return [...totals.entries()].map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => b.total - a.total)
  }, [categories, monthTransactions])
  const incomeGroups = useMemo(() => {
    const incomes = monthTransactions.filter((transaction) => transaction.type === 'income')
    const totals = new Map<string, { category: Category | undefined; total: number; items: Transaction[] }>()
    for (const transaction of incomes) {
      const group = totals.get(transaction.categoryId) ?? {
        category: categories.find((category) => category.id === transaction.categoryId), total: 0, items: [],
      }
      group.total += transaction.amountCents
      group.items.push(transaction)
      totals.set(transaction.categoryId, group)
    }
    return [...totals.entries()].map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => b.total - a.total)
  }, [categories, monthTransactions])
  const availableCategories = categories.filter((category) => category.type === draft.type)
  const now = new Date()
  const isCurrentMonth =
    month.getFullYear() === now.getFullYear() &&
    month.getMonth() === now.getMonth()
  const isPrivacyPage = window.location.pathname === '/privacy'

  function chooseType(type: TransactionType) {
    setDraft((current) => ({
      ...current,
      type,
      categoryId: categories.find((category) => category.type === type)?.id ?? '',
    }))
  }

  function startEdit(transaction: Transaction) {
    setEditingId(transaction.id)
    setDraft({
      type: transaction.type,
      amount: (transaction.amountCents / 100).toFixed(2),
      categoryId: transaction.categoryId,
      transactionDate: transaction.transactionDate,
      note: transaction.note,
    })
    setError('')
    setEntryDialogOpen(true)
  }

  function cancelEdit() {
    setEditingId(null)
    setEntryDialogOpen(false)
    setDraft({
      ...emptyDraft(draft.type, dateForMonth(month)),
      categoryId:
        categories.find((category) => category.type === draft.type)?.id ?? ''
    })
  }

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountCents = amountToCents(draft.amount)
    if (!amountCents || !draft.categoryId || !draft.transactionDate) {
      setError('Add an amount, category, and date to save this entry.')
      return
    }
    const payload: TransactionInput = {
      type: draft.type,
      amountCents,
      categoryId: draft.categoryId,
      transactionDate: draft.transactionDate,
      note: draft.note.trim(),
    }
    setSaving(true)
    setError('')
    try {
      if (editingId) await api.updateTransaction(editingId, payload)
      else await api.createTransaction(payload)
      setEditingId(null)
      setDraft(emptyDraft(draft.type, dateForMonth(month)))
      setEntryDialogOpen(false)
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this entry.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteTransaction(transaction: Transaction) {
    const label = transaction.note.trim() || categories.find((item) => item.id === transaction.categoryId)?.name || 'this entry'
    if (!window.confirm(`Delete “${label}” for ${formatMoney(transaction.amountCents)}? This can’t be undone.`)) return
    try {
      await api.deleteTransaction(transaction.id)
      if (editingId === transaction.id) cancelEdit()
      await loadData()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete this entry.')
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!categoryDraft.name.trim()) return
    setCategorySaving(true)
    setError('')
    try {
      const category = await api.createCategory({ ...categoryDraft, name: categoryDraft.name.trim() })
      setCategories((current) => [category, ...current.filter((item) => item.id !== category.id)])
      setDraft((current) => ({ ...current, type: category.type, categoryId: category.id }))
      setCategoryDraft({ name: '', type: 'expense', color: swatches[0], icon: 'utensils' })
      setCategoryDialog(false)
    } catch (categoryError) {
      setError(categoryError instanceof Error ? categoryError.message : 'Could not add that category.')
    } finally {
      setCategorySaving(false)
    }
  }

  function changeMonth(direction: number) {
    const target = new Date(
      month.getFullYear(),
      month.getMonth() + direction,
      1
    )
    const now = new Date()
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    if (target > currentMonth) return
    setMonth(target)
    if (!editingId)
      setDraft((current) => ({
        ...current,
        transactionDate: dateForMonth(target)
      }))
  }

  function toggleCategoryGroup(categoryId: string) {
    setExpandedGroups((current) => {
      const next = new Set(current)
      if (next.has(categoryId)) next.delete(categoryId)
      else next.add(categoryId)
      return next
    })
  }

  async function signOut() {
    setSigningOut(true)
    setAuthMessage('')
    try {
      await api.logout()
      setUser(null)
      setCategories([])
      setTransactions([])
      setLoading(false)
      setError('')
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  if (isPrivacyPage) return <PrivacyPage />

  if (authLoading) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <a className="brand" href="#home" aria-label="Pocket Budget home">
            <span className="brand-mark"><CreditCard size={21} strokeWidth={2.2} /></span>
            <span>Pocket<span className="brand-light">Budget</span></span>
          </a>
          <div className="secure-badge"><ShieldCheck size={16} /><span>Private sign-in</span></div>
        </header>
        <main className="auth-page"><div className="auth-card auth-loading"><span className="spinner" /> Checking your private session…</div></main>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <a className="brand" href="#home" aria-label="Pocket Budget home">
            <span className="brand-mark"><CreditCard size={21} strokeWidth={2.2} /></span>
            <span>Pocket<span className="brand-light">Budget</span></span>
          </a>
          <div className="secure-badge"><ShieldCheck size={16} /><span>Your budget stays private</span></div>
        </header>
        <main id="home" className="auth-page">
          <section className="auth-card">
            <div className="auth-mark"><CreditCard size={24} /></div>
            <p className="eyebrow">A CALMER VIEW OF YOUR MONEY</p>
            <h1>Your budget, just for you<span className="hello-dot">.</span></h1>
            <p className="auth-copy">PocketBudget helps you record income and expenses, see monthly totals, and understand spending by category. Your entries stay private to your account.</p>
            <ul className="public-features">
              <li>Record and edit income or expenses</li>
              <li>Group entries by your own categories</li>
              <li>See a monthly spending chart and balance</li>
            </ul>
            {authMessage && <p className="auth-message" role="alert">{authMessage}</p>}
            <a className="google-login-button" href="/api/auth/google/start"><span className="google-mark">G</span>Continue with Google</a>
            <div className="auth-switch"><button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Sign in</button><button type="button" className={authMode === 'signup' ? 'active' : ''} onClick={() => setAuthMode('signup')}>Create account</button></div>
            <form className="email-auth-form" onSubmit={(event) => void submitPasswordAuth(event)}>
              {authMode === 'signup' && <label className="form-label">Name<input className="text-input" autoComplete="name" value={authName} onChange={(event) => setAuthName(event.target.value)} maxLength={120} /></label>}
              <label className="form-label">Email<input className="text-input" type="email" autoComplete="email" required value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} /></label>
              <label className="form-label">Password<input className="text-input" type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} minLength={12} maxLength={256} required value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} /></label>
              <button className="save-button" type="submit" disabled={authSaving}>{authSaving ? 'Please wait…' : authMode === 'signup' ? 'Create account' : 'Sign in with email'}</button>
              <p className="auth-foot"><LockKeyhole size={14} /> Passwords must be at least 12 characters. Password reset is not available; contact support if you lose access.</p>
            </form>
            <p className="auth-foot"><LockKeyhole size={14} /> Your categories and transactions are private to your account.</p>
          </section>
        </main>
        <footer className="footer"><span>Made for your money and your eyes only.</span><span><a href="/privacy">Privacy policy</a><LockKeyhole size={13} /> Protected by a private sign-in</span></footer>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Pocket Budget home">
          <span className="brand-mark">
            <CreditCard size={21} strokeWidth={2.2} />
          </span>
          <span>
            Pocket<span className="brand-light">Budget</span>
          </span>
        </a>
        <div className="account-actions">
          <div className="secure-badge">
            <ShieldCheck size={16} />
          </div>
          <span className="account-email" title={user.email}>
            {user.displayName || user.email}
          </span>
          <button
            type="button"
            className="sign-out-button set-password-button"
            onClick={() => setPasswordFormOpen((value) => !value)}
            aria-label="Set password"
            title="Set password"
          >
            <KeyRound size={15} />
            Set password
          </button>
          <button
            type="button"
            className="sign-out-button"
            onClick={() => void signOut()}
            disabled={signingOut}
          >
            <LogOut size={15} />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </header>
      {passwordFormOpen && (
        <form
          className="password-link-form"
          onSubmit={(event) => void savePassword(event)}
        >
          <label className="form-label">
            Add or change your password for {user.email}
            <input
              className="text-input"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={256}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </label>
          <button className="save-button" disabled={authSaving}>
            {authSaving ? 'Saving…' : 'Save password'}
          </button>
        </form>
      )}

      <main id="home" className="dashboard">
        <section className="intro-row">
          <div className="total-balance-block">
            <div className="balance-heading">
              <p className="eyebrow header-total">TOTAL BALANCE</p>
              <button
                type="button"
                className="balance-visibility-toggle"
                aria-label={
                  balanceHidden ? 'Show total balance' : 'Hide total balance'
                }
                aria-pressed={balanceHidden}
                title={
                  balanceHidden ? 'Show total balance' : 'Hide total balance'
                }
                onClick={() => setBalanceHidden((hidden) => !hidden)}
              >
                {balanceHidden ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <strong
              className={`total-balance-amount ${allTimeBalance < 0 ? 'negative' : 'positive'}`}
            >
              {balanceHidden ? '••••••' : formatMoney(allTimeBalance)}
            </strong>
          </div>
        </section>

        {error && (
          <div className="alert" role="alert">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadData()}
              aria-label="Retry"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        )}

        <section className="work-grid">
          <div className="dashboard-top-card">
            <div className="overview-column">
              <section className="card spending-card">
                <div
                  className="month-picker breakdown-month-picker"
                  aria-label="Choose month"
                >
                  <button
                    type="button"
                    className="icon-button month-arrow"
                    onClick={() => changeMonth(-1)}
                    aria-label="Previous month"
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <div className="month-name">
                    <span>MONTHLY OVERVIEW</span>
                    {displayMonth(month)}
                  </div>
                  <button
                    type="button"
                    className="icon-button month-arrow"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                    disabled={isCurrentMonth}
                  >
                    <ArrowRight size={17} />
                  </button>
                </div>
                <div className="spending-content">
                  {monthExpenses > 0 ? (
                    <div
                      className="donut"
                      style={{ background: donutGradient(expenseGroups) }}
                      role="img"
                      aria-label={`Spending by category. Expenses ${formatMoney(monthExpenses)}. Income ${formatMoney(monthIncome)}.`}
                    >
                      <div className="donut-hole">
                        <div className="donut-center-values">
                          <span className="donut-period">This month</span>
                          <div className="donut-center-row expense-center-value">
                            <span>Spent</span>
                            <strong>
                              {formatMoney(monthExpenses, { compact: true })}
                            </strong>
                          </div>
                          <div className="donut-center-row income-center-value">
                            <span>Earned</span>
                            <strong>
                              {formatMoney(monthIncome, { compact: true })}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="donut donut-empty"
                      role="img"
                      aria-label={`No spending recorded. Expenses ${formatMoney(monthExpenses)}. Income ${formatMoney(monthIncome)}.`}
                    >
                      <div className="donut-hole">
                        <div className="donut-center-values">
                          <span className="donut-period">This month</span>
                          <div className="donut-center-row expense-center-value">
                            <span>Spent</span>
                            <strong>
                              {formatMoney(monthExpenses, { compact: true })}
                            </strong>
                          </div>
                          <div className="donut-center-row income-center-value">
                            <span>Earned</span>
                            <strong>
                              {formatMoney(monthIncome, { compact: true })}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="spending-details">
                    <div
                      className="entry-launch-actions"
                      aria-label="Add an entry"
                    >
                      <button
                        type="button"
                        className="mobile-add-expense"
                        onClick={() => {
                          chooseType('expense')
                          setEditingId(null)
                          setEntryDialogOpen(true)
                        }}
                      >
                        <Plus size={19} />
                        Expense
                      </button>
                      <button
                        type="button"
                        className="mobile-add-income"
                        onClick={() => {
                          chooseType('income')
                          setEditingId(null)
                          setEntryDialogOpen(true)
                        }}
                      >
                        <Plus size={19} />
                        Income
                      </button>
                    </div>
                    {expenseGroups.length > 0 ? (
                      <div className="legend-list">
                        {expenseGroups.slice(0, 5).map((group) => {
                          const category = group.category
                          const share = Math.round(
                            (group.total / monthExpenses) * 100
                          )
                          return (
                            <div className="legend-row" key={group.id}>
                              <span
                                className="legend-dot"
                                style={{
                                  backgroundColor: category?.color ?? '#87928c'
                                }}
                              />
                              <span
                                className="legend-name"
                                style={{
                                  color: category?.color ?? '#87928c'
                                }}
                              >
                                {category?.name ?? 'Category'}
                              </span>
                              <span
                                style={{
                                  color: category?.color ?? '#87928c'
                                }}
                                className="legend-value"
                              >
                                {share === 0 ? '< 1' : share}%
                              </span>
                            </div>
                          )
                        })}
                        {expenseGroups.length > 5 && (
                          <p className="legend-more">
                            +{expenseGroups.length - 5} more categories
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="no-breakdown">No spending categories yet</p>
                    )}
                  </div>
                </div>
              </section>
            </div>

            <aside
              className={`entry-column ${entryDialogOpen ? 'entry-dialog-open' : ''}`}
              role={entryDialogOpen ? 'dialog' : undefined}
              aria-modal={entryDialogOpen ? true : undefined}
              aria-label="Add entry"
              onMouseDown={(event) => {
                if (entryDialogOpen && event.target === event.currentTarget)
                  setEntryDialogOpen(false)
              }}
            >
              <section
                className={`card entry-card ${editingId ? 'is-editing' : ''}`}
                id="entry-form"
              >
                <div className="entry-title-row">
                  <div>
                    <p className="eyebrow">
                      {editingId ? 'UPDATE YOUR RECORD' : 'QUICK & SIMPLE'}
                    </p>
                    <h2 className="entry-heading">
                      <span
                        className="entry-heading-mark"
                        aria-hidden="true"
                      ></span>
                      {editingId
                        ? `Edit ${draft.type}`
                        : `Create an ${draft.type}`}
                    </h2>
                  </div>
                  {entryDialogOpen && (
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => setEntryDialogOpen(false)}
                      aria-label="Close"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
                <form onSubmit={(event) => void saveTransaction(event)}>
                  <div
                    className="type-tabs"
                    role="tablist"
                    aria-label="Entry type"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={draft.type === 'expense'}
                      className={
                        draft.type === 'expense' ? 'active expense-tab' : ''
                      }
                      onClick={() => chooseType('expense')}
                    >
                      <ArrowDownLeft size={16} />
                      Expense
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={draft.type === 'income'}
                      className={
                        draft.type === 'income' ? 'active income-tab' : ''
                      }
                      onClick={() => chooseType('income')}
                    >
                      <ArrowUpRight size={16} />
                      Income
                    </button>
                  </div>

                  <label className="form-label amount-label" htmlFor="amount">
                    Amount
                  </label>
                  <div className="amount-input-wrap">
                    <span>€</span>
                    <input
                      id="amount"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0.00"
                      value={draft.amount}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          amount: event.target.value
                        }))
                      }
                      required
                    />
                    <small>EUR</small>
                  </div>

                  <div className="form-label-row">
                    <label className="form-label">Category</label>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        setCategoryDraft((current) => ({
                          ...current,
                          type: draft.type
                        }))
                        setCategoryDialog(true)
                      }}
                    >
                      <Plus size={13} /> Add New Category
                    </button>
                  </div>
                  <div className="category-picker">
                    {availableCategories.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        className={`category-choice ${draft.categoryId === category.id ? 'selected' : ''}`}
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            categoryId: category.id
                          }))
                        }
                        aria-pressed={draft.categoryId === category.id}
                      >
                        <span
                          className="category-icon"
                          style={{
                            backgroundColor: `${category.color}1e`,
                            color: category.color
                          }}
                        >
                          <CategoryIcon name={category.icon} size={17} />
                        </span>
                        <span>{category.name}</span>
                      </button>
                    ))}
                    {availableCategories.length === 0 && (
                      <p className="no-categories">
                        Create a category to start adding entries.
                      </p>
                    )}
                  </div>

                  <div className="form-two-col">
                    <div>
                      <label className="form-label" htmlFor="entry-date">
                        Date
                      </label>
                      <input
                        id="entry-date"
                        className="text-input"
                        type="date"
                        value={draft.transactionDate}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            transactionDate: event.target.value
                          }))
                        }
                        required
                      />
                    </div>
                    <div>
                      <label className="form-label" htmlFor="entry-note">
                        Note <span className="optional">optional</span>
                      </label>
                      <input
                        id="entry-note"
                        className="text-input"
                        type="text"
                        placeholder="What was it for?"
                        maxLength={240}
                        value={draft.note}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            note: event.target.value
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    {editingId && (
                      <button
                        className="cancel-button"
                        type="button"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      className={`save-button ${draft.type === 'expense' ? 'expense' : ''}`}
                      type="submit"
                      disabled={saving || availableCategories.length === 0}
                    >
                      {saving ? (
                        'Saving…'
                      ) : editingId ? (
                        <>
                          <Check size={17} /> Save changes
                        </>
                      ) : (
                        <>
                          <Plus size={17} />
                          Save {draft.type}
                        </>
                      )}
                    </button>
                  </div>
                </form>
                <p className="privacy-note">
                  <LockKeyhole size={13} /> Your budget is only visible to your
                  account
                </p>
              </section>
            </aside>
          </div>
          <section className="card activity-card">
            <div className="card-heading activity-heading">
              <div>
                <p className="eyebrow">YOUR ACTIVITY</p>
                <h2>Entries this month</h2>
              </div>
              <span className="entry-count">
                {monthTransactions.length}{' '}
                {monthTransactions.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            {loading ? (
              <div className="loading-line">
                <span className="spinner" /> Loading your entries…
              </div>
            ) : monthTransactions.length === 0 ? (
              <div className="list-empty">
                <div className="empty-illustration">
                  <ArrowDownLeft size={21} />
                  <ArrowUpRight size={21} />
                </div>
                <strong>Your month starts here</strong>
                <p>Record an expense or income to see it in this list.</p>
              </div>
            ) : (
              <div className="groups-wrap">
                {[
                  {
                    title: 'Expenses',
                    groups: expenseGroups,
                    type: 'expense' as const
                  },
                  {
                    title: 'Income',
                    groups: incomeGroups,
                    type: 'income' as const
                  }
                ].map(
                  ({ title, groups, type }) =>
                    groups.length > 0 && (
                      <div className="transaction-section" key={type}>
                        <div className="section-label">
                          <span>{title}</span>
                          <span>
                            {formatMoney(
                              groups.reduce(
                                (sum, group) => sum + group.total,
                                0
                              )
                            )}
                          </span>
                        </div>
                        {groups.map((group) => {
                          const color = group.category?.color ?? '#87928c'
                          const expanded = expandedGroups.has(group.id)
                          return (
                            <div
                              className="category-group"
                              key={group.id}
                              style={{ borderColor: `${color}66` }}
                            >
                              <button
                                className="group-heading"
                                type="button"
                                aria-expanded={expanded}
                                aria-controls={`category-entries-${group.id}`}
                                onClick={() => toggleCategoryGroup(group.id)}
                              >
                                <span
                                  className="group-disclosure"
                                  aria-hidden="true"
                                >
                                  {expanded ? (
                                    <ChevronDown size={15} />
                                  ) : (
                                    <ChevronRight size={15} />
                                  )}
                                </span>
                                <span
                                  className="category-icon"
                                  style={{
                                    backgroundColor: `${color}1e`,
                                    color
                                  }}
                                >
                                  <CategoryIcon
                                    name={group.category?.icon ?? ''}
                                    size={17}
                                  />
                                </span>
                                <span
                                  className="group-title"
                                  style={{ color: group.category?.color }}
                                >
                                  {group.category?.name ?? 'Category'}
                                  <small>{group.items.length}</small>
                                </span>
                                <strong className="group-total">
                                  {formatMoney(group.total)}
                                </strong>
                              </button>
                              {expanded && (
                                <div id={`category-entries-${group.id}`}>
                                  {group.items.map((transaction) => (
                                    <div
                                      className="transaction-row"
                                      key={transaction.id}
                                    >
                                      <button
                                        className="transaction-main"
                                        type="button"
                                        onClick={() => startEdit(transaction)}
                                        aria-label={`Edit ${transaction.note || group.category?.name || 'transaction'} for ${formatMoney(transaction.amountCents)}`}
                                      >
                                        <span className="transaction-note">
                                          {transaction.note.trim() ||
                                            group.category?.name ||
                                            'Entry'}
                                        </span>
                                        <span className="transaction-date">
                                          {formatShortDate(
                                            transaction.transactionDate
                                          )}
                                        </span>
                                      </button>
                                      <span
                                        className={`transaction-amount ${transaction.type}`}
                                      >
                                        {transaction.type === 'income'
                                          ? '+'
                                          : '−'}
                                        {formatMoney(transaction.amountCents)}
                                      </span>
                                      <button
                                        className="row-icon-button edit-button"
                                        type="button"
                                        onClick={() => startEdit(transaction)}
                                        aria-label={`Edit ${transaction.note || group.category?.name || 'entry'}`}
                                        title="Edit entry"
                                      >
                                        <Pencil size={14} />
                                      </button>
                                      <button
                                        className="row-icon-button delete-button"
                                        type="button"
                                        onClick={() =>
                                          void deleteTransaction(transaction)
                                        }
                                        aria-label={`Delete ${transaction.note || 'entry'}`}
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                )}
              </div>
            )}
          </section>
        </section>
      </main>
      <footer className="footer">
        <span>Made for your money and your eyes only.</span>
        <span>
          <a href="/privacy">Privacy policy</a>
          <LockKeyhole size={13} /> Protected by a private sign-in
        </span>
      </footer>

      {categoryDialog && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCategoryDialog(false)
          }}
        >
          <section
            className="category-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-dialog-title"
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">MAKE IT YOURS</p>
                <h2 id="category-dialog-title">New category</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setCategoryDialog(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={(event) => void saveCategory(event)}>
              <label className="form-label" htmlFor="category-name">
                Name
              </label>
              <input
                id="category-name"
                className="text-input modal-name"
                autoFocus
                placeholder="e.g. Weekend trips"
                maxLength={36}
                value={categoryDraft.name}
                onChange={(event) =>
                  setCategoryDraft((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
                required
              />
              <label className="form-label">Type</label>
              <div className="modal-type-toggle">
                <button
                  type="button"
                  className={
                    categoryDraft.type === 'expense'
                      ? 'active expense-modal-tab'
                      : 'expense-modal-tab'
                  }
                  onClick={() =>
                    setCategoryDraft((current) => ({
                      ...current,
                      type: 'expense'
                    }))
                  }
                >
                  <ArrowDownLeft size={15} /> Expense
                </button>
                <button
                  type="button"
                  className={
                    categoryDraft.type === 'income'
                      ? 'active income-modal-tab'
                      : 'income-modal-tab'
                  }
                  onClick={() =>
                    setCategoryDraft((current) => ({
                      ...current,
                      type: 'income'
                    }))
                  }
                >
                  <ArrowUpRight size={15} /> Income
                </button>
              </div>
              <label className="form-label" htmlFor="icon-search">
                Pick an icon
              </label>
              <input
                id="icon-search"
                className="text-input icon-search"
                type="search"
                placeholder="Search 50+ icons"
                value={iconSearch}
                onChange={(event) => setIconSearch(event.target.value)}
              />
              <div className="icon-grid">
                {iconChoices
                  .filter(([name]) =>
                    name
                      .replaceAll('-', ' ')
                      .includes(iconSearch.trim().toLowerCase())
                  )
                  .map(([name, Icon]) => (
                    <button
                      type="button"
                      key={name}
                      title={name.replaceAll('-', ' ')}
                      aria-label={`Choose ${name.replaceAll('-', ' ')} icon`}
                      aria-pressed={categoryDraft.icon === name}
                      className={categoryDraft.icon === name ? 'picked' : ''}
                      style={
                        categoryDraft.icon === name
                          ? {
                              color: categoryDraft.color,
                              borderColor: `${categoryDraft.color}99`,
                              backgroundColor: `${categoryDraft.color}1e`
                            }
                          : undefined
                      }
                      onClick={() =>
                        setCategoryDraft((current) => ({
                          ...current,
                          icon: name
                        }))
                      }
                    >
                      <Icon size={18} />
                      <span>{name.replaceAll('-', ' ')}</span>
                    </button>
                  ))}
              </div>
              <label className="form-label">Choose a color</label>
              <div className="swatch-row">
                {swatches.map((color) => (
                  <button
                    type="button"
                    key={color}
                    aria-label={`Choose ${color}`}
                    aria-pressed={categoryDraft.color === color}
                    className={categoryDraft.color === color ? 'chosen' : ''}
                    style={{ backgroundColor: color }}
                    onClick={() =>
                      setCategoryDraft((current) => ({ ...current, color }))
                    }
                  >
                    {categoryDraft.color === color && <Check size={14} />}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="save-button modal-save"
                disabled={categorySaving}
              >
                {categorySaving ? (
                  'Creating…'
                ) : (
                  <>
                    <Plus size={17} /> Create category
                  </>
                )}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

function PrivacyPage() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Pocket Budget home">
          <span className="brand-mark">
            <CreditCard size={21} strokeWidth={2.2} />
          </span>
          <span>
            Pocket<span className="brand-light">Budget</span>
          </span>
        </a>
        <a className="privacy-home-link" href="/">
          Back to PocketBudget
        </a>
      </header>
      <main className="privacy-page">
        <article className="privacy-content">
          <p className="eyebrow">POCKETBUDGET</p>
          <h1>Privacy policy</h1>
          <p className="privacy-updated">
            How PocketBudget handles sign-in and budget information.
          </p>

          <h2>Information we store</h2>
          <p>
            When you sign in with Google, PocketBudget receives and stores your
            Google account identifier, email address, and, when provided,
            display name. PocketBudget also stores the income and expense
            entries, notes, dates, and categories you add.
          </p>

          <h2>How we use Google information</h2>
          <p>
            Google account information is used only to create your PocketBudget
            account, identify your account when you return, and keep your budget
            associated with you. PocketBudget does not request access to Gmail,
            Google Drive, contacts, or other Google services.
          </p>

          <h2>Storage and sharing</h2>
          <p>
            Account and budget data are stored in Cloudflare D1 for PocketBudget
            to provide the service. Cloudflare processes data as the hosting and
            database provider. PocketBudget does not sell personal information
            or use Google account data for advertising.
          </p>

          <h2>Sessions and your choices</h2>
          <p>
            Web sign-in uses a secure browser cookie. Mobile sign-in stores a
            revocable credential in device secure storage. Both sessions expire
            after 60 days without activity. You can sign out at any time. You
            can edit or delete individual budget entries in the app. To request
            deletion of your account and its remaining data, contact the support
            email shown on the Google sign-in consent screen.
          </p>

          <h2>Contact</h2>
          <p>
            For privacy questions or account deletion requests, use the support
            email shown on the PocketBudget Google sign-in consent screen.
          </p>
          <a className="privacy-back-button" href="/">
            Return to PocketBudget
          </a>
        </article>
      </main>
      <footer className="footer">
        <span>Made for your money and your eyes only.</span>
        <span>Privacy policy</span>
      </footer>
    </div>
  )
}

function donutGradient(groups: { total: number; category?: Category }[]) {
  let position = 0
  const parts = groups.map((group) => {
    const start = position
    position += (group.total / groups.reduce((sum, item) => sum + item.total, 0)) * 100
    return `${group.category?.color ?? '#87928c'} ${start}% ${position}%`
  })
  return `conic-gradient(${parts.join(', ')})`
}

export default App
