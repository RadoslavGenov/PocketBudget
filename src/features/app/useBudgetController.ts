import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { BudgetUser, Category, Transaction, TransactionInput, TransactionType } from '../../lib/types'
import { api } from '../../lib/api'
import { amountToCents, dateForMonth, groupTransactions } from '../../lib/budget'
import { dateInputValue, monthKey } from '../../lib/money'
import { categoryPalette } from '../../lib/category-palette'
import type { CategoryDraft, EntryDraft } from '../budget/types'

function initialAuthMessage() {
  const code = new URLSearchParams(window.location.search).get('auth')
  if (code) window.history.replaceState(null, '', window.location.pathname)
  if (code === 'not-configured') return 'Google sign-in is not configured yet. Add the OAuth client settings from the deployment guide.'
  if (code === 'cancelled') return 'Google sign-in was cancelled. You can try again when you are ready.'
  if (code === 'error') return 'Google sign-in could not be completed. Please try again.'
  return ''
}

function emptyDraft(type: TransactionType = 'income', transactionDate = dateInputValue()): EntryDraft {
  return { type, amount: '', categoryId: '', transactionDate, note: '' }
}

export function useBudgetController() {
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
  const [draft, setDraft] = useState<EntryDraft>(() => emptyDraft('income', dateForMonth(month)))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [categoryDialog, setCategoryDialog] = useState(false)
  const [categoryDraft, setCategoryDraft] = useState<CategoryDraft>({ name: '', type: 'expense', color: categoryPalette[0], icon: 'utensils' })
  const [categorySaving, setCategorySaving] = useState(false)
  const [iconSearch, setIconSearch] = useState('')
  const [entryDialogOpen, setEntryDialogOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  const [balanceHidden, setBalanceHidden] = useState(false)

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
    } catch (passwordError) {
      setError(passwordError instanceof Error ? passwordError.message : 'Could not save your password.')
    } finally {
      setAuthSaving(false)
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
      .finally(() => { if (active) setAuthLoading(false) })
    return () => {
      active = false
      window.removeEventListener('budget-auth-required', handleAuthRequired)
    }
  }, [])

  const monthTransactions = useMemo(() => transactions.filter((transaction) => transaction.transactionDate.startsWith(monthKey(month))), [transactions, month])
  const monthIncome = monthTransactions.filter((transaction) => transaction.type === 'income').reduce((total, transaction) => total + transaction.amountCents, 0)
  const monthExpenses = monthTransactions.filter((transaction) => transaction.type === 'expense').reduce((total, transaction) => total + transaction.amountCents, 0)
  const allTimeBalance = transactions.reduce((total, transaction) => total + (transaction.type === 'income' ? transaction.amountCents : -transaction.amountCents), 0)
  const expenseGroups = useMemo(() => groupTransactions(monthTransactions, categories, 'expense'), [categories, monthTransactions])
  const incomeGroups = useMemo(() => groupTransactions(monthTransactions, categories, 'income'), [categories, monthTransactions])
  const availableCategories = categories.filter((category) => category.type === draft.type)
  const now = new Date()
  const isCurrentMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth()

  function chooseType(type: TransactionType) {
    setDraft((current) => ({ ...current, type, categoryId: categories.find((category) => category.type === type)?.id ?? '' }))
  }

  function startEdit(transaction: Transaction) {
    setEditingId(transaction.id)
    setDraft({ type: transaction.type, amount: (transaction.amountCents / 100).toFixed(2), categoryId: transaction.categoryId, transactionDate: transaction.transactionDate, note: transaction.note })
    setError('')
    setEntryDialogOpen(true)
  }

  function cancelEdit() {
    setEditingId(null)
    setEntryDialogOpen(false)
    setDraft({ ...emptyDraft(draft.type, dateForMonth(month)), categoryId: categories.find((category) => category.type === draft.type)?.id ?? '' })
  }

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountCents = amountToCents(draft.amount)
    if (!amountCents || !draft.categoryId || !draft.transactionDate) {
      setError('Add an amount, category, and date to save this entry.')
      return
    }
    const payload: TransactionInput = { type: draft.type, amountCents, categoryId: draft.categoryId, transactionDate: draft.transactionDate, note: draft.note.trim() }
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
    if (!window.confirm(`Delete “${label}” for ${new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' }).format(transaction.amountCents / 100)}? This can’t be undone.`)) return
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
      setCategoryDraft({ name: '', type: 'expense', color: categoryPalette[0], icon: 'utensils' })
      setCategoryDialog(false)
    } catch (categoryError) {
      setError(categoryError instanceof Error ? categoryError.message : 'Could not add that category.')
    } finally {
      setCategorySaving(false)
    }
  }

  function changeMonth(direction: number) {
    const target = new Date(month.getFullYear(), month.getMonth() + direction, 1)
    const today = new Date()
    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    if (target > currentMonth) return
    setMonth(target)
    if (!editingId) setDraft((current) => ({ ...current, transactionDate: dateForMonth(target) }))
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

  return {
    user, authLoading, authMessage, authMode, setAuthMode, authEmail, setAuthEmail,
    authPassword, setAuthPassword, authName, setAuthName, authSaving,
    passwordFormOpen, setPasswordFormOpen, newPassword, setNewPassword,
    signingOut, categories, transactions, month, setMonth, draft, setDraft,
    editingId, setEditingId, loading, saving, error, setError, categoryDialog,
    setCategoryDialog, categoryDraft, setCategoryDraft, categorySaving,
    iconSearch, setIconSearch, entryDialogOpen, setEntryDialogOpen,
    expandedGroups, balanceHidden, setBalanceHidden, monthTransactions,
    monthIncome, monthExpenses, allTimeBalance, expenseGroups, incomeGroups,
    availableCategories, isCurrentMonth, submitPasswordAuth, savePassword,
    loadData, chooseType, startEdit, cancelEdit, saveTransaction,
    deleteTransaction, saveCategory, changeMonth, toggleCategoryGroup, signOut,
  }
}
