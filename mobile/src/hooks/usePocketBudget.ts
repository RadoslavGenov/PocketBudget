import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert } from 'react-native'
import type { BudgetUser, Category, CategoryInput, Transaction, TransactionInput, TransactionType } from '../../../src/lib/types'
import { monthKey } from '../../../src/lib/money'
import { api, sessionStorage, signInWithGoogle } from '../api'
import { dateForMonth, makeGroups } from '../domain/budget'
import type { AppModalState, EntryDraft } from '../domain/types'
import { COLORS } from '../theme'

export function usePocketBudget() {
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState<BudgetUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [dataLoading, setDataLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [month, setMonth] = useState(() => new Date())
  const [balanceVisible, setBalanceVisible] = useState(true)
  const [modal, setModal] = useState<AppModalState>(null)
  const [entryDraft, setEntryDraft] = useState<EntryDraft | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [categoryIcon, setCategoryIcon] = useState('circle-ellipsis')
  const [categoryColor, setCategoryColor] = useState<string>(COLORS[0])
  const [categoryBusy, setCategoryBusy] = useState(false)
  const [categoryError, setCategoryError] = useState('')
  const [entryBusy, setEntryBusy] = useState(false)
  const [entryError, setEntryError] = useState('')
  const [passwordDraft, setPasswordDraft] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  const [categoryReturnModal, setCategoryReturnModal] = useState<Extract<AppModalState, { kind: 'entry' }> | null>(null)

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const stored = await sessionStorage.get()
        if (!stored) return
        const result = await api.session(stored)
        if (!active) return
        if (result.user) {
          setToken(stored)
          setUser(result.user)
        } else {
          await sessionStorage.remove()
        }
      } catch {
        await sessionStorage.remove().catch(() => undefined)
      } finally {
        if (active) setBooting(false)
      }
    }
    void restoreSession()
    return () => { active = false }
  }, [])

  const reloadBudget = useCallback(async (activeToken: string) => {
    setLoadError('')
    const [nextCategories, nextTransactions] = await Promise.all([
      api.categories(activeToken),
      api.transactions(activeToken),
    ])
    setCategories(nextCategories)
    setTransactions(nextTransactions)
  }, [])

  useEffect(() => {
    if (!token) return
    let active = true
    setDataLoading(true)
    void Promise.all([api.categories(token), api.transactions(token)])
      .then(([nextCategories, nextTransactions]) => {
        if (!active) return
        setLoadError('')
        setCategories(nextCategories)
        setTransactions(nextTransactions)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Your budget could not be loaded.')
      })
      .finally(() => { if (active) setDataLoading(false) })
    return () => { active = false }
  }, [token])

  const monthTransactions = useMemo(
    () => transactions.filter((item) => item.transactionDate.slice(0, 7) === monthKey(month)),
    [transactions, month],
  )
  const expenseCents = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amountCents, 0)
  const incomeCents = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amountCents, 0)
  const balanceCents = transactions.reduce((sum, item) => sum + (item.type === 'income' ? item.amountCents : -item.amountCents), 0)
  const expenseGroups = useMemo(() => makeGroups(monthTransactions, categories, 'expense'), [monthTransactions, categories])
  const incomeGroups = useMemo(() => makeGroups(monthTransactions, categories, 'income'), [monthTransactions, categories])
  const donutCategories = expenseGroups.map((group) => ({ color: group.category.color, amountCents: group.amountCents }))
  const isFutureMonth = monthKey(month) >= monthKey(new Date())
  const displayName = user?.displayName?.trim() || user?.email.split('@')[0] || 'Your account'

  async function acceptSession(session: { accessToken: string; user: BudgetUser }) {
    await sessionStorage.set(session.accessToken)
    setUser(session.user)
    setToken(session.accessToken)
    setAuthPassword('')
    setAuthError('')
  }

  async function submitPasswordAuth() {
    setAuthError('')
    if (!authEmail.trim() || !authPassword) {
      setAuthError('Enter your email and password.')
      return
    }
    if (authMode === 'signup' && !authName.trim()) {
      setAuthError('Enter your name to create an account.')
      return
    }
    setAuthBusy(true)
    try {
      const session = authMode === 'signup'
        ? await api.signup(authEmail.trim(), authPassword, authName.trim())
        : await api.passwordLogin(authEmail.trim(), authPassword)
      await acceptSession(session)
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign-in failed. Please try again.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function submitGoogleAuth() {
    setAuthBusy(true)
    setAuthError('')
    try {
      await acceptSession(await signInWithGoogle())
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Google sign-in failed.')
    } finally {
      setAuthBusy(false)
    }
  }

  async function signOut() {
    if (token) await api.logout(token).catch(() => undefined)
    await sessionStorage.remove().catch(() => undefined)
    setUser(null)
    setToken(null)
    setCategories([])
    setTransactions([])
    setModal(null)
  }

  function openEntry(type: TransactionType) {
    const match = categories.find((category) => category.type === type)
    setEntryDraft({ type, amount: '', categoryId: match?.id ?? '', date: dateForMonth(month), note: '' })
    setEntryError('')
    setCategoryReturnModal(null)
    setModal({ kind: 'entry', type })
  }

  function editEntry(transaction: Transaction) {
    setEntryDraft({
      type: transaction.type,
      amount: (transaction.amountCents / 100).toFixed(2),
      categoryId: transaction.categoryId,
      date: transaction.transactionDate,
      note: transaction.note,
    })
    setEntryError('')
    setModal({ kind: 'entry', type: transaction.type, transaction })
  }

  async function saveEntry() {
    if (!token || !entryDraft) return
    const amount = Number(entryDraft.amount.replace(',', '.'))
    const amountCents = Math.round(amount * 100)
    if (!Number.isFinite(amount) || amountCents <= 0) {
      setEntryError('Enter an amount greater than zero.')
      return
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDraft.date) || Number.isNaN(Date.parse(`${entryDraft.date}T12:00:00`))) {
      setEntryError('Enter a date in YYYY-MM-DD format.')
      return
    }
    if (!entryDraft.categoryId) {
      setEntryError('Choose a category first.')
      return
    }
    const payload: TransactionInput = {
      type: entryDraft.type,
      amountCents,
      categoryId: entryDraft.categoryId,
      transactionDate: entryDraft.date,
      note: entryDraft.note.trim(),
    }
    setEntryBusy(true)
    setEntryError('')
    try {
      if (modal?.kind === 'entry' && modal.transaction) {
        await api.updateTransaction(token, modal.transaction.id, payload)
      } else {
        await api.createTransaction(token, payload)
      }
      await reloadBudget(token)
      setModal(null)
      setEntryDraft(null)
    } catch (error) {
      setEntryError(error instanceof Error ? error.message : 'The entry could not be saved.')
    } finally {
      setEntryBusy(false)
    }
  }

  function askDelete(transaction: Transaction) {
    Alert.alert('Delete this entry?', 'This removes the entry from your budget.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!token) return
          void api.deleteTransaction(token, transaction.id)
            .then(() => reloadBudget(token))
            .catch((error: unknown) => Alert.alert('Could not delete entry', error instanceof Error ? error.message : 'Please try again.'))
        },
      },
    ])
  }

  function openCategoryModal(type: TransactionType) {
    setCategoryReturnModal(modal?.kind === 'entry' ? modal : null)
    setCategoryName('')
    setCategoryIcon(type === 'expense' ? 'circle-ellipsis' : 'wallet')
    setCategoryColor(type === 'expense' ? COLORS[0] : COLORS[8])
    setCategoryError('')
    setModal({ kind: 'category', type })
  }

  function closeCategoryModal() {
    setModal(categoryReturnModal ?? null)
    setCategoryReturnModal(null)
  }

  async function saveCategory() {
    if (!token || modal?.kind !== 'category') return
    if (!categoryName.trim()) {
      setCategoryError('Enter a category name.')
      return
    }
    setCategoryBusy(true)
    setCategoryError('')
    try {
      const input: CategoryInput = { name: categoryName.trim(), type: modal.type, color: categoryColor, icon: categoryIcon }
      const created = await api.createCategory(token, input)
      await reloadBudget(token)
      setEntryDraft((current) => current && current.type === created.type ? { ...current, categoryId: created.id } : current)
      setModal(categoryReturnModal ?? null)
      setCategoryReturnModal(null)
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : 'The category could not be saved.')
    } finally {
      setCategoryBusy(false)
    }
  }

  async function submitPasswordSetup() {
    if (!token || !user) return
    setPasswordError('')
    if (passwordDraft.length < 12) {
      setPasswordError('Use at least 12 characters.')
      return
    }
    if (passwordDraft !== passwordConfirm) {
      setPasswordError('The passwords do not match.')
      return
    }
    setPasswordBusy(true)
    try {
      await api.setPassword(token, user.email, passwordDraft)
      setPasswordDraft('')
      setPasswordConfirm('')
      setModal({ kind: 'account' })
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'The password could not be saved.')
    } finally {
      setPasswordBusy(false)
    }
  }

  function moveMonth(amount: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + amount, 1)
    if (monthKey(next) > monthKey(new Date())) return
    setMonth(next)
    setExpandedGroups(new Set())
  }

  function toggleGroup(key: string) {
    setExpandedGroups((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return {
    booting,
    user,
    token,
    displayName,
    authProps: {
      mode: authMode, name: authName, email: authEmail, password: authPassword,
      busy: authBusy, error: authError,
      onModeChange: (mode: 'signin' | 'signup') => { setAuthMode(mode); setAuthError('') },
      onNameChange: setAuthName,
      onEmailChange: setAuthEmail,
      onPasswordChange: setAuthPassword,
      onGoogle: () => void submitGoogleAuth(),
      onPasswordSubmit: () => void submitPasswordAuth(),
    },
    dashboardProps: {
      displayName,
      month,
      isFutureMonth,
      balanceCents,
      balanceVisible,
      expenseCents,
      incomeCents,
      donutCategories,
      monthTransactions,
      expenseGroups,
      incomeGroups,
      expandedGroups,
      dataLoading,
      loadError,
      onMoveMonth: moveMonth,
      onToggleBalance: () => setBalanceVisible((visible) => !visible),
      onOpenAccount: () => setModal({ kind: 'account' }),
      onSignOut: () => void signOut(),
      onOpenEntry: openEntry,
      onOpenPrivacy: () => setModal({ kind: 'privacy' }),
      onRetry: () => token && void reloadBudget(token),
      onToggleGroup: toggleGroup,
      onEdit: editEntry,
      onDelete: askDelete,
    },
    modalProps: user ? {
      modal,
      categoryReturnModal,
      user,
      displayName,
      categories,
      entryDraft,
      entryBusy,
      entryError,
      categoryName,
      categoryIcon,
      categoryColor,
      categoryBusy,
      categoryError,
      passwordDraft,
      passwordConfirm,
      passwordBusy,
      passwordError,
      onModalChange: setModal,
      onEntryDraftChange: setEntryDraft,
      onCategoryNameChange: setCategoryName,
      onCategoryIconChange: setCategoryIcon,
      onCategoryColorChange: setCategoryColor,
      onPasswordDraftChange: setPasswordDraft,
      onPasswordConfirmChange: setPasswordConfirm,
      onPasswordErrorChange: setPasswordError,
      onSaveEntry: () => void saveEntry(),
      onOpenCategory: openCategoryModal,
      onCloseCategory: closeCategoryModal,
      onSaveCategory: () => void saveCategory(),
      onSavePassword: () => void submitPasswordSetup(),
      onSignOut: () => void signOut(),
    } : null,
  }
}
