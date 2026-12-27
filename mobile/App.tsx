import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Circle, G } from 'react-native-svg'
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronRight,
  Eye, EyeOff, LockKeyhole, LogOut, Plus, ShieldCheck, Trash2, X,
} from 'lucide-react-native'
import { displayMonth, formatMoney, formatShortDate, monthKey } from '../src/lib/money'
import type { BudgetUser, Category, CategoryInput, Transaction, TransactionInput, TransactionType } from '../src/lib/types'
import { api, sessionStorage, signInWithGoogle } from './src/api'
import { CategoryIcon, iconChoices } from './src/category-icons'

const GREEN = '#2F7A5A'
const GREEN_DARK = '#266A4E'
const RED = '#C95E55'
const INK = '#252B28'
const MUTED = '#7D8B83'
const PALE = '#F4F7F4'
const BORDER = '#E2E9E4'
const COLORS = [
  '#E9706A', '#D98D3B', '#E6B66F', '#F19955', '#7BB59B',
  '#6E91C5', '#9B83C7', '#C47EA1', '#4E9B76', '#B28B4F',
  '#8A9B91', '#5CA8A8', '#7F91A5', '#D96F8B', '#F2BE5C',
  '#5789C5', '#B179C0', '#6D9E7C', '#A98160', '#E26B58',
]

type EntryDraft = {
  type: TransactionType
  amount: string
  categoryId: string
  date: string
  note: string
}
type ModalState =
  | { kind: 'entry'; type: TransactionType; transaction?: Transaction }
  | { kind: 'category'; type: TransactionType }
  | { kind: 'account' | 'password' | 'privacy' }
  | null

function localDateValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function dateForMonth(date: Date) {
  const now = new Date()
  if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) return localDateValue(now)
  return localDateValue(new Date(date.getFullYear(), date.getMonth(), 1))
}

function formatCompact(cents: number) {
  return formatMoney(cents, { compact: true })
}

function tint(color: string, alpha = 0.1) {
  const hex = color.replace('#', '')
  if (hex.length !== 6) return `rgba(47, 122, 90, ${alpha})`
  const values = [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16))
  return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${alpha})`
}

function primaryFor(type: TransactionType) {
  return type === 'expense' ? RED : GREEN
}

function typeLabel(type: TransactionType) {
  return type === 'expense' ? 'Expense' : 'Income'
}

function IconButton({ onPress, label, children }: { onPress: () => void; label: string; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      {children}
    </Pressable>
  )
}

function Field({ label, children, style }: { label: string; children: ReactNode; style?: object }) {
  return <View style={[styles.field, style]}><Text style={styles.fieldLabel}>{label}</Text>{children}</View>
}

function Donut({
  expenseCents,
  incomeCents,
  categories,
  privacyHidden,
  width,
}: {
  expenseCents: number
  incomeCents: number
  categories: Array<{ color: string; amountCents: number }>
  privacyHidden: boolean
  width: number
}) {
  const size = Math.min(290, Math.max(220, width - 58))
  const strokeWidth = Math.max(21, Math.min(28, size * 0.095))
  const center = size / 2
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const total = categories.reduce((sum, item) => sum + item.amountCents, 0)
  let offset = 0
  return (
    <View style={[styles.donutWrap, { width: size, height: size }]}>
      <View style={StyleSheet.absoluteFill}>
        <DonutSvg
          size={size}
          center={center}
          radius={radius}
          strokeWidth={strokeWidth}
          circumference={circumference}
          categories={categories}
          total={total}
          offset={offset}
        />
      </View>
      <View style={styles.donutCenter}>
        <Text style={styles.donutLabel}>Expenses</Text>
        <Text style={[styles.donutValue, { color: RED }]} numberOfLines={1} adjustsFontSizeToFit>
          {privacyHidden ? '••••••' : formatCompact(expenseCents)}
        </Text>
        <View style={styles.donutSpacer} />
        <Text style={styles.donutLabel}>Income</Text>
        <Text style={[styles.donutValue, { color: GREEN }]} numberOfLines={1} adjustsFontSizeToFit>
          {privacyHidden ? '••••••' : formatCompact(incomeCents)}
        </Text>
      </View>
    </View>
  )
}

function DonutSvg({
  size, center, radius, strokeWidth, circumference, categories, total, offset,
}: {
  size: number
  center: number
  radius: number
  strokeWidth: number
  circumference: number
  categories: Array<{ color: string; amountCents: number }>
  total: number
  offset: number
}) {
  let consumed = offset
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={center} cy={center} r={radius} fill="none" stroke="#EEF2EF" strokeWidth={strokeWidth} />
      <G rotation={-90} originX={center} originY={center}>
        {categories.map((category, index) => {
          const length = total > 0 ? (category.amountCents / total) * circumference : 0
          const itemOffset = consumed
          consumed += length
          return (
            <Circle
              key={`${category.color}-${index}`}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={category.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${length} ${circumference}`}
              strokeDashoffset={-itemOffset}
            />
          )
        })}
      </G>
    </Svg>
  )
}

function AppContent() {
  const { width } = useWindowDimensions()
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
  const [modal, setModal] = useState<ModalState>(null)
  const [entryDraft, setEntryDraft] = useState<EntryDraft | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [categoryIcon, setCategoryIcon] = useState('circle-ellipsis')
  const [categoryColor, setCategoryColor] = useState(COLORS[0])
  const [categoryBusy, setCategoryBusy] = useState(false)
  const [categoryError, setCategoryError] = useState('')
  const [entryBusy, setEntryBusy] = useState(false)
  const [entryError, setEntryError] = useState('')
  const [accountModal, setAccountModal] = useState(false)
  const [passwordDraft, setPasswordDraft] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  const [categoryReturnModal, setCategoryReturnModal] = useState<Extract<ModalState, { kind: 'entry' }> | null>(null)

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
    setAccountModal(false)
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

  if (booting) {
    return <SafeAreaView style={styles.boot}><ActivityIndicator color={GREEN} size="large" /><Text style={styles.bootText}>Opening PocketBudget</Text></SafeAreaView>
  }

  if (!user || !token) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.authBrandRow}>
              <View style={styles.brandMark}><CreditCardGlyph /></View>
              <Text style={styles.brandText}>Pocket<Text style={styles.brandLight}>Budget</Text></Text>
              <View style={styles.authPrivate}><ShieldCheck size={18} color={GREEN} /><Text style={styles.authPrivateText}>Private by design</Text></View>
            </View>
            <View style={styles.authCard}>
              <View style={styles.heroIcon}><CreditCardGlyph /></View>
              <Text style={styles.eyebrow}>A CALMER VIEW OF YOUR MONEY</Text>
              <Text style={styles.heroTitle}>Your budget,{ '\n' }just for you.</Text>
              <Text style={styles.heroCopy}>Record income and expenses, understand spending by category, and keep your entries private to your account.</Text>
              <View style={styles.authBenefits}>
                <Benefit text="Record and edit income or expenses" />
                <Benefit text="Group entries by your own categories" />
                <Benefit text="See monthly totals and spending" />
              </View>
              <Pressable onPress={() => void submitGoogleAuth()} disabled={authBusy} style={({ pressed }) => [styles.googleButton, pressed && styles.pressed, authBusy && styles.disabled]}>
                {authBusy ? <ActivityIndicator color="#fff" /> : <><Text style={styles.googleG}>G</Text><Text style={styles.googleText}>Continue with Google</Text></>}
              </Pressable>
              <View style={styles.authDivider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>or use email</Text><View style={styles.dividerLine} /></View>
              <View style={styles.segmented}>
                <Pressable onPress={() => { setAuthMode('signin'); setAuthError('') }} style={[styles.segment, authMode === 'signin' && styles.segmentActive]}><Text style={[styles.segmentText, authMode === 'signin' && styles.segmentTextActive]}>Sign in</Text></Pressable>
                <Pressable onPress={() => { setAuthMode('signup'); setAuthError('') }} style={[styles.segment, authMode === 'signup' && styles.segmentActive]}><Text style={[styles.segmentText, authMode === 'signup' && styles.segmentTextActive]}>Create account</Text></Pressable>
              </View>
              {authMode === 'signup' && <Field label="Name"><TextInput value={authName} onChangeText={setAuthName} placeholder="Your name" placeholderTextColor="#A7B2AB" autoCapitalize="words" style={styles.input} /></Field>}
              <Field label="Email"><TextInput value={authEmail} onChangeText={setAuthEmail} placeholder="you@example.com" placeholderTextColor="#A7B2AB" keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={styles.input} /></Field>
              <Field label="Password"><TextInput value={authPassword} onChangeText={setAuthPassword} placeholder="At least 12 characters" placeholderTextColor="#A7B2AB" secureTextEntry autoComplete={authMode === 'signup' ? 'new-password' : 'password'} style={styles.input} /></Field>
              {authError ? <ErrorText>{authError}</ErrorText> : null}
              <Pressable onPress={() => void submitPasswordAuth()} disabled={authBusy} style={({ pressed }) => [styles.primaryButton, { backgroundColor: GREEN }, pressed && styles.pressed, authBusy && styles.disabled]}>
                {authBusy ? <ActivityIndicator color="#fff" /> : <><LockKeyhole size={18} color="#fff" /><Text style={styles.primaryButtonText}>{authMode === 'signup' ? 'Create account' : 'Sign in'}</Text></>}
              </Pressable>
              <Text style={styles.formHint}>Passwords must be at least 12 characters. Password reset is not available; contact support if you lose access.</Text>
            </View>
            <Text style={styles.footerCopy}>Made for your money and your eyes only.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.topbar}>
          <View style={styles.brandMarkSmall}><CreditCardGlyph /></View>
          <Text style={styles.brandText}>Pocket<Text style={styles.brandLight}>Budget</Text></Text>
          <View style={styles.topbarSpacer} />
          <View style={styles.privateMark}><ShieldCheck size={17} color={GREEN} /></View>
          <Pressable onPress={() => setModal({ kind: 'account' })} style={({ pressed }) => [styles.userButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Open account options">
            <Text style={styles.userButtonText}>{displayName.length > 10 ? `${displayName.slice(0, 9)}…` : displayName}</Text>
          </Pressable>
          <IconButton onPress={() => void signOut()} label="Sign out"><LogOut size={20} color={MUTED} /></IconButton>
        </View>

        <View style={styles.balanceHeader}>
          <View style={styles.balanceTitleRow}>
            <Text style={styles.balanceLabel}>TOTAL BALANCE</Text>
            <Pressable onPress={() => setBalanceVisible((visible) => !visible)} accessibilityRole="button" accessibilityLabel={balanceVisible ? 'Hide total balance' : 'Show total balance'} style={styles.eyeButton}>
              {balanceVisible ? <Eye size={19} color={MUTED} /> : <EyeOff size={19} color={MUTED} />}
            </Pressable>
          </View>
          <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>{balanceVisible ? formatMoney(balanceCents) : '••••••••'}</Text>
        </View>

        <View style={styles.dashboardCard}>
          <View style={styles.monthPicker}>
            <IconButton onPress={() => moveMonth(-1)} label="Previous month"><ArrowLeft size={23} color={MUTED} /></IconButton>
            <View style={styles.monthTitleWrap}><Text style={styles.monthTitle}>{displayMonth(month)}</Text><Text style={styles.monthSub}>MONTHLY OVERVIEW</Text></View>
            <IconButton onPress={() => moveMonth(1)} label="Next month">
              <ArrowRight size={23} color={isFutureMonth ? '#CBD3CE' : MUTED} />
            </IconButton>
          </View>
          {dataLoading ? <View style={styles.chartLoading}><ActivityIndicator color={GREEN} /><Text style={styles.loadingCopy}>Loading this month</Text></View> : (
            <>
              <View style={styles.chartArea}>
                <Donut expenseCents={expenseCents} incomeCents={incomeCents} categories={donutCategories} privacyHidden={!balanceVisible} width={width - 56} />
              </View>
              <View style={styles.quickActions}>
                <Pressable onPress={() => openEntry('expense')} style={({ pressed }) => [styles.quickButton, styles.expenseQuick, pressed && styles.pressed]}>
                  <Plus size={22} color={RED} /><Text style={[styles.quickButtonText, { color: RED }]}>Expense</Text>
                </Pressable>
                <Pressable onPress={() => openEntry('income')} style={({ pressed }) => [styles.quickButton, styles.incomeQuick, pressed && styles.pressed]}>
                  <Plus size={22} color={GREEN} /><Text style={[styles.quickButtonText, { color: GREEN }]}>Income</Text>
                </Pressable>
              </View>
              <View style={styles.legend}>
                {expenseGroups.length ? expenseGroups.map((group) => {
                  const percentage = expenseCents > 0 ? Math.round((group.amountCents / expenseCents) * 100) : 0
                  return (
                    <View key={group.category.id} style={styles.legendRow}>
                      <View style={[styles.legendDot, { backgroundColor: group.category.color }]} />
                      <Text style={styles.legendName} numberOfLines={1}>{group.category.name}</Text>
                      <Text style={styles.legendPercent}>{percentage}%</Text>
                    </View>
                  )
                }) : <Text style={styles.emptyLegend}>No expenses in this month yet.</Text>}
              </View>
            </>
          )}
        </View>

        <View style={styles.activityCard}>
          <View style={styles.activityHeader}>
            <View><Text style={styles.eyebrow}>YOUR ACTIVITY</Text><Text style={styles.activityTitle}>Entries this month</Text></View>
            <View style={styles.entryCount}><Text style={styles.entryCountText}>{monthTransactions.length} {monthTransactions.length === 1 ? 'entry' : 'entries'}</Text></View>
          </View>
          {loadError ? <View style={styles.loadError}><Text style={styles.loadErrorText}>{loadError}</Text><Pressable onPress={() => token && void reloadBudget(token)}><Text style={styles.retryText}>Try again</Text></Pressable></View> : null}
          <ActivitySection
            type="expense"
            groups={expenseGroups}
            hidden={!balanceVisible}
            expandedGroups={expandedGroups}
            onToggle={toggleGroup}
            onEdit={editEntry}
            onDelete={askDelete}
          />
          <ActivitySection
            type="income"
            groups={incomeGroups}
            hidden={!balanceVisible}
            expandedGroups={expandedGroups}
            onToggle={toggleGroup}
            onEdit={editEntry}
            onDelete={askDelete}
          />
          {!monthTransactions.length && !dataLoading && <Text style={styles.activityEmpty}>Nothing recorded for {displayMonth(month)} yet. Add an income or expense to get started.</Text>}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerCopy}>Made for your money and your eyes only.</Text>
          <Pressable onPress={() => setModal({ kind: 'privacy' })} style={styles.privacyLink}>
            <Text style={styles.privacyLinkText}>Privacy policy</Text><LockKeyhole size={15} color="#7CA389" />
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={modal?.kind === 'entry'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(null)}>
        {modal?.kind === 'entry' && entryDraft && (
          <EntryModal
            type={modal.type}
            editing={Boolean(modal.transaction)}
            draft={entryDraft}
            categories={categories.filter((category) => category.type === modal.type)}
            busy={entryBusy}
            error={entryError}
            onChange={setEntryDraft}
            onClose={() => { setModal(null); setEntryDraft(null) }}
            onAddCategory={() => openCategoryModal(modal.type)}
            onSave={() => void saveEntry()}
          />
        )}
      </Modal>

      <Modal visible={modal?.kind === 'category'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal(categoryReturnModal ?? null)}>
        {modal?.kind === 'category' && (
          <CategoryModal
            type={modal.type}
            name={categoryName}
            icon={categoryIcon}
            color={categoryColor}
            busy={categoryBusy}
            error={categoryError}
            onName={setCategoryName}
            onIcon={setCategoryIcon}
            onColor={setCategoryColor}
            onClose={() => { setModal(categoryReturnModal ?? null); setCategoryReturnModal(null) }}
            onSave={() => void saveCategory()}
          />
        )}
      </Modal>

      <Modal visible={modal?.kind === 'account'} transparent animationType="fade" onRequestClose={() => setModal(null)}>
        <View style={styles.modalScrim}>
          <View style={styles.accountSheet}>
            <ModalHeading eyebrow="ACCOUNT" title="Your account" onClose={() => setModal(null)} />
            <View style={styles.accountIdentity}><View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>{displayName.slice(0, 1).toUpperCase()}</Text></View><View style={styles.flex}><Text style={styles.accountName}>{displayName}</Text><Text style={styles.accountEmail}>{user.email}</Text></View></View>
            <Pressable onPress={() => { setPasswordDraft(''); setPasswordConfirm(''); setPasswordError(''); setModal({ kind: 'password' }) }} style={styles.accountAction}><LockKeyhole size={19} color={GREEN} /><Text style={styles.accountActionText}>Set or change password</Text><ChevronRight size={18} color={MUTED} /></Pressable>
            <Pressable onPress={() => setModal({ kind: 'privacy' })} style={styles.accountAction}><ShieldCheck size={19} color={GREEN} /><Text style={styles.accountActionText}>Privacy policy</Text><ChevronRight size={18} color={MUTED} /></Pressable>
            <Pressable onPress={() => void signOut()} style={[styles.accountAction, styles.signOutAction]}><LogOut size={19} color={RED} /><Text style={[styles.accountActionText, { color: RED }]}>Sign out</Text></Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={modal?.kind === 'password'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal({ kind: 'account' })}>
        {modal?.kind === 'password' && (
          <ScreenModal title="Set a password" eyebrow="SIGN-IN" onClose={() => setModal({ kind: 'account' })}>
            <Text style={styles.modalCopy}>Add email and password sign-in to this account. Use at least 12 characters.</Text>
            <Field label="New password"><TextInput value={passwordDraft} onChangeText={setPasswordDraft} secureTextEntry autoComplete="new-password" style={styles.input} /></Field>
            <Field label="Confirm password"><TextInput value={passwordConfirm} onChangeText={setPasswordConfirm} secureTextEntry autoComplete="new-password" style={styles.input} /></Field>
            {passwordError ? <ErrorText>{passwordError}</ErrorText> : null}
            <ActionButton title="Save password" busy={passwordBusy} onPress={() => void submitPasswordSetup()} color={GREEN} />
          </ScreenModal>
        )}
      </Modal>

      <Modal visible={modal?.kind === 'privacy'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModal({ kind: 'account' })}>
        {modal?.kind === 'privacy' && (
          <ScreenModal title="Privacy policy" eyebrow="POCKETBUDGET" onClose={() => setModal({ kind: 'account' })}>
            <Text style={styles.privacyIntro}>How PocketBudget handles sign-in and budget information.</Text>
            <PrivacySection title="Information we store">When you sign in with Google, PocketBudget receives and stores your Google account identifier, email address, and, when provided, display name. PocketBudget also stores the income and expense entries, notes, dates, and categories you add.</PrivacySection>
            <PrivacySection title="How we use Google information">Google account information is used only to create your PocketBudget account, identify your account when you return, and keep your budget associated with you. PocketBudget does not request access to Gmail, Google Drive, contacts, or other Google services.</PrivacySection>
            <PrivacySection title="Storage and sharing">Account and budget data are stored in Cloudflare D1 for PocketBudget to provide the service. Cloudflare processes data as the hosting and database provider. PocketBudget does not sell personal information or use Google account data for advertising.</PrivacySection>
            <PrivacySection title="Sessions and your choices">Your web sign-in uses a secure cookie. The mobile app stores a revocable session credential in the device’s secure storage. Sessions expire after 60 days without activity. You can sign out at any time and edit or delete individual budget entries. For account deletion requests, use the support email shown on the Google sign-in consent screen.</PrivacySection>
            <PrivacySection title="Contact">For privacy questions or account deletion requests, use the support email shown on the Google sign-in consent screen.</PrivacySection>
          </ScreenModal>
        )}
      </Modal>
    </SafeAreaView>
  )
}

function CreditCardGlyph() {
  return <View style={styles.cardGlyph}><View style={styles.cardGlyphLine} /><View style={styles.cardGlyphDot} /></View>
}

function Benefit({ text }: { text: string }) {
  return <View style={styles.benefitRow}><View style={styles.benefitDot} /><Text style={styles.benefitText}>{text}</Text></View>
}

function makeGroups(transactions: Transaction[], categories: Category[], type: TransactionType) {
  const matching = transactions.filter((item) => item.type === type)
  const map = new Map<string, { category: Category; transactions: Transaction[]; amountCents: number }>()
  for (const transaction of matching) {
    const category = categories.find((item) => item.id === transaction.categoryId) ?? {
      id: transaction.categoryId,
      name: transaction.categoryName,
      type,
      color: transaction.categoryColor,
      icon: transaction.categoryIcon,
    }
    const group = map.get(category.id) ?? { category, transactions: [], amountCents: 0 }
    group.transactions.push(transaction)
    group.amountCents += transaction.amountCents
    map.set(category.id, group)
  }
  return [...map.values()].sort((a, b) => b.amountCents - a.amountCents || a.category.name.localeCompare(b.category.name))
}

function ActivitySection({
  type, groups, hidden, expandedGroups, onToggle, onEdit, onDelete,
}: {
  type: TransactionType
  groups: ReturnType<typeof makeGroups>
  hidden: boolean
  expandedGroups: Set<string>
  onToggle: (key: string) => void
  onEdit: (transaction: Transaction) => void
  onDelete: (transaction: Transaction) => void
}) {
  if (!groups.length) return null
  const total = groups.reduce((sum, group) => sum + group.amountCents, 0)
  return (
    <View style={styles.activitySection}>
      <View style={styles.sectionTotalRow}><Text style={styles.sectionLabel}>{type === 'expense' ? 'EXPENSES' : 'INCOME'}</Text><Text style={styles.sectionTotal}>{hidden ? '••••••' : formatMoney(total)}</Text></View>
      {groups.map((group) => {
        const key = `${type}:${group.category.id}`
        const expanded = expandedGroups.has(key)
        const color = group.category.color
        return (
          <View key={key} style={[styles.activityGroup, { borderColor: tint(color, 0.42) }]}>
            <Pressable onPress={() => onToggle(key)} style={({ pressed }) => [styles.activityGroupHead, pressed && styles.pressed]} accessibilityRole="button" accessibilityState={{ expanded }}>
              {expanded ? <ChevronDown size={18} color={MUTED} /> : <ChevronRight size={18} color={MUTED} />}
              <View style={[styles.activityIconBox, { backgroundColor: tint(color, 0.13) }]}><CategoryIcon name={group.category.icon} size={19} color={color} /></View>
              <View style={styles.activityGroupText}><Text style={styles.activityGroupName} numberOfLines={1}>{group.category.name}</Text><Text style={styles.activityCount}>{group.transactions.length} {group.transactions.length === 1 ? 'entry' : 'entries'}</Text></View>
              <Text style={styles.activityGroupTotal} numberOfLines={1}>{hidden ? '••••••' : formatMoney(group.amountCents)}</Text>
            </Pressable>
            {expanded && group.transactions.map((transaction) => (
              <View key={transaction.id} style={styles.transactionRow}>
                <View style={styles.transactionTitle}><Text style={styles.transactionCategory} numberOfLines={1}>{transaction.categoryName}</Text>{transaction.note ? <Text style={styles.transactionNote} numberOfLines={1}>{transaction.note}</Text> : null}</View>
                <Text style={styles.transactionDate}>{formatShortDate(transaction.transactionDate)}</Text>
                <Text style={[styles.transactionAmount, { color: type === 'expense' ? RED : GREEN }]} numberOfLines={1}>{hidden ? '••••' : `${type === 'expense' ? '−' : '+'}${formatMoney(transaction.amountCents)}`}</Text>
                <Pressable onPress={() => onEdit(transaction)} style={styles.rowAction} accessibilityRole="button" accessibilityLabel={`Edit ${transaction.categoryName} entry`}><EditGlyph /></Pressable>
                <Pressable onPress={() => onDelete(transaction)} style={styles.rowAction} accessibilityRole="button" accessibilityLabel={`Delete ${transaction.categoryName} entry`}><Trash2 size={17} color="#A8B3AC" /></Pressable>
              </View>
            ))}
          </View>
        )
      })}
    </View>
  )
}

function EditGlyph() {
  return <Text style={styles.editGlyph}>✎</Text>
}

function ModalHeading({ eyebrow, title, onClose }: { eyebrow: string; title: string; onClose: () => void }) {
  return (
    <View style={styles.modalHeading}>
      <View style={styles.flex}><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={styles.modalTitle}>{title}</Text></View>
      <IconButton onPress={onClose} label="Close"><X size={21} color={MUTED} /></IconButton>
    </View>
  )
}

function ScreenModal({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode }) {
  return (
    <SafeAreaView style={styles.modalPage}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
          <ModalHeading eyebrow={eyebrow} title={title} onClose={onClose} />
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function EntryModal({
  type, editing, draft, categories, busy, error, onChange, onClose, onAddCategory, onSave,
}: {
  type: TransactionType
  editing: boolean
  draft: EntryDraft
  categories: Category[]
  busy: boolean
  error: string
  onChange: (draft: EntryDraft) => void
  onClose: () => void
  onAddCategory: () => void
  onSave: () => void
}) {
  const color = primaryFor(type)
  return (
    <ScreenModal title={`${editing ? 'Edit' : 'Create an'} ${typeLabel(type).toLowerCase()}`} eyebrow="QUICK & SIMPLE" onClose={onClose}>
      <View style={styles.entryTypeToggle}>
        {(['expense', 'income'] as const).map((nextType) => {
          const selected = type === nextType
          const nextColor = primaryFor(nextType)
          return <View key={nextType} style={[styles.entryTypePill, selected && { backgroundColor: tint(nextColor, 0.09), borderColor: tint(nextColor, 0.55) }]}>
            {nextType === 'expense' ? <ArrowDownLeft size={18} color={selected ? nextColor : '#9AA69E'} /> : <ArrowUpRight size={18} color={selected ? nextColor : '#9AA69E'} />}
            <Text style={[styles.entryTypeText, selected && { color: nextColor }]}>{typeLabel(nextType)}</Text>
          </View>
        })}
      </View>
      <Field label="Amount"><View style={styles.amountInputWrap}><Text style={styles.currencyMark}>€</Text><TextInput value={draft.amount} onChangeText={(amount) => onChange({ ...draft, amount })} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#C8D1CB" style={styles.amountInput} /><Text style={styles.currencyCode}>EUR</Text></View></Field>
      <View style={styles.categoryHeading}><Text style={styles.fieldLabel}>Category</Text><Pressable onPress={onAddCategory} style={styles.addCategoryButton}><Plus size={17} color={GREEN} /><Text style={styles.addCategoryText}>Add new</Text></Pressable></View>
      {categories.length ? <View style={styles.categoryGrid}>{categories.map((category) => {
        const selected = category.id === draft.categoryId
        return <Pressable key={category.id} onPress={() => onChange({ ...draft, categoryId: category.id })} style={({ pressed }) => [styles.entryCategoryTile, selected && { borderColor: tint(category.color, 0.7), backgroundColor: tint(category.color, 0.06) }, pressed && styles.pressed]}>
          <View style={[styles.entryCategoryIcon, { backgroundColor: tint(category.color, 0.14) }]}><CategoryIcon name={category.icon} size={19} color={category.color} /></View>
          <Text style={[styles.entryCategoryName, selected && { color: GREEN_DARK }]} numberOfLines={1}>{category.name}</Text>
          {selected ? <Check size={16} color={GREEN} /> : null}
        </Pressable>
      })}</View> : <Text style={styles.noCategories}>Create a category to start adding entries.</Text>}
      <View style={styles.dateNoteRow}>
        <Field label="Date" style={styles.halfField}><TextInput value={draft.date} onChangeText={(date) => onChange({ ...draft, date })} placeholder="YYYY-MM-DD" placeholderTextColor="#A7B2AB" autoCapitalize="none" style={styles.input} /></Field>
        <Field label="Note (optional)" style={styles.halfField}><TextInput value={draft.note} onChangeText={(note) => onChange({ ...draft, note })} placeholder="What was it for?" placeholderTextColor="#A7B2AB" style={styles.input} /></Field>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <ActionButton title={editing ? `Save ${typeLabel(type).toLowerCase()}` : `Save ${typeLabel(type).toLowerCase()}`} busy={busy} onPress={onSave} color={color} />
      <View style={styles.privateNote}><LockKeyhole size={16} color="#78A184" /><Text style={styles.privateNoteText}>Your budget is only visible to your account</Text></View>
    </ScreenModal>
  )
}

function CategoryModal({
  type, name, icon, color, busy, error, onName, onIcon, onColor, onClose, onSave,
}: {
  type: TransactionType
  name: string
  icon: string
  color: string
  busy: boolean
  error: string
  onName: (name: string) => void
  onIcon: (icon: string) => void
  onColor: (color: string) => void
  onClose: () => void
  onSave: () => void
}) {
  return (
    <ScreenModal title="New category" eyebrow="MAKE IT YOURS" onClose={onClose}>
      <Field label="Name"><TextInput value={name} onChangeText={onName} placeholder="e.g. Weekend trips" placeholderTextColor="#A7B2AB" maxLength={36} style={styles.input} /></Field>
      <Field label="Type"><View style={styles.typeReadOnly}><View style={[styles.typeReadOnlyDot, { backgroundColor: primaryFor(type) }]} /><Text style={[styles.typeReadOnlyText, { color: primaryFor(type) }]}>{typeLabel(type)}</Text></View></Field>
      <Field label="Pick an icon">
        <ScrollView style={styles.iconScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
          <View style={styles.iconGrid}>{iconChoices.map((choice) => {
            const selected = choice === icon
            return <Pressable key={choice} onPress={() => onIcon(choice)} accessibilityRole="button" accessibilityLabel={`Choose ${choice} icon`} accessibilityState={{ selected }} style={({ pressed }) => [styles.iconChoice, selected && { borderColor: color, backgroundColor: tint(color, 0.13) }, pressed && styles.pressed]}>
              <CategoryIcon name={choice} size={21} color={selected ? color : '#798980'} />
            </Pressable>
          })}</View>
        </ScrollView>
      </Field>
      <Field label="Choose a color">
        <View style={styles.colorGrid}>{COLORS.map((item) => {
          const selected = item === color
          return <Pressable key={item} onPress={() => onColor(item)} accessibilityRole="button" accessibilityLabel={`Choose color ${item}`} accessibilityState={{ selected }} style={[styles.colorChoice, { backgroundColor: item }, selected && styles.colorChoiceSelected]}>
            {selected ? <Check size={19} color="#fff" strokeWidth={3} /> : null}
          </Pressable>
        })}</View>
      </Field>
      <View style={[styles.categoryPreview, { borderColor: tint(color, 0.5), backgroundColor: tint(color, 0.07) }]}>
        <View style={[styles.categoryPreviewIcon, { backgroundColor: tint(color, 0.15) }]}><CategoryIcon name={icon} size={21} color={color} /></View>
        <Text style={[styles.categoryPreviewName, { color }]} numberOfLines={1}>{name || 'New category'}</Text>
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <ActionButton title="Create category" busy={busy} onPress={onSave} color={GREEN} />
    </ScreenModal>
  )
}

function ActionButton({ title, busy, onPress, color }: { title: string; busy: boolean; onPress: () => void; color: string }) {
  return <Pressable onPress={onPress} disabled={busy} style={({ pressed }) => [styles.primaryButton, { backgroundColor: color }, pressed && styles.pressed, busy && styles.disabled]}>{busy ? <ActivityIndicator color="#fff" /> : <><Plus size={20} color="#fff" /><Text style={styles.primaryButtonText}>{title}</Text></>}</Pressable>
}

function ErrorText({ children }: { children: ReactNode }) {
  return <View style={styles.formError}><Text style={styles.formErrorText}>{children}</Text></View>
}

function PrivacySection({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.privacySection}><Text style={styles.privacyTitle}>{title}</Text><Text style={styles.privacyBody}>{children}</Text></View>
}

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: '#F6F8F6' },
  boot: { flex: 1, backgroundColor: '#F6F8F6', alignItems: 'center', justifyContent: 'center', gap: 13 },
  bootText: { color: MUTED, fontSize: 15, fontWeight: '600' },
  page: { paddingHorizontal: 18, paddingBottom: 26 },
  authScroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 26 },
  authBrandRow: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  brandMark: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#E8F2EC', alignItems: 'center', justifyContent: 'center' },
  brandMarkSmall: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#E8F2EC', alignItems: 'center', justifyContent: 'center' },
  cardGlyph: { width: 24, height: 17, borderWidth: 2, borderColor: GREEN, borderRadius: 4, paddingHorizontal: 3, justifyContent: 'center' },
  cardGlyphLine: { height: 2, backgroundColor: GREEN, marginTop: -4 },
  cardGlyphDot: { height: 3, width: 3, backgroundColor: GREEN, borderRadius: 2, marginTop: 3 },
  brandText: { color: INK, fontSize: 24, fontWeight: '700', letterSpacing: -1.1 },
  brandLight: { color: '#809087', fontWeight: '500' },
  authPrivate: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' },
  authPrivateText: { color: '#6E8D79', fontSize: 11, fontWeight: '600' },
  authCard: { backgroundColor: '#fff', borderRadius: 25, borderWidth: 1, borderColor: BORDER, padding: 21, shadowColor: '#52685A', shadowOpacity: 0.045, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  heroIcon: { width: 62, height: 62, borderRadius: 20, backgroundColor: '#E8F2EC', alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  eyebrow: { color: '#94A199', fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  heroTitle: { color: INK, fontSize: 34, lineHeight: 38, fontWeight: '800', letterSpacing: -1.6, marginTop: 12 },
  heroCopy: { color: '#7E8982', fontSize: 15, lineHeight: 24, marginTop: 15 },
  authBenefits: { gap: 10, paddingVertical: 19 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  benefitDot: { width: 6, height: 6, borderRadius: 5, backgroundColor: '#64A781' },
  benefitText: { color: '#6F7D74', fontSize: 13.5 },
  googleButton: { height: 55, borderRadius: 14, backgroundColor: '#2F7A5A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 4, shadowColor: GREEN_DARK, shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  googleG: { width: 25, height: 25, borderRadius: 15, backgroundColor: '#fff', color: GREEN, textAlign: 'center', textAlignVertical: 'center', fontWeight: '800', fontSize: 16, overflow: 'hidden' },
  googleText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  authDivider: { flexDirection: 'row', alignItems: 'center', gap: 11, marginVertical: 20 },
  dividerLine: { height: 1, backgroundColor: '#E9EEEA', flex: 1 },
  dividerText: { color: '#A0AAA3', fontSize: 12 },
  segmented: { flexDirection: 'row', padding: 4, borderRadius: 13, backgroundColor: '#F1F4F1', marginBottom: 18 },
  segment: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 2 } },
  segmentText: { color: '#77847B', fontWeight: '600', fontSize: 13 },
  segmentTextActive: { color: GREEN },
  field: { marginBottom: 17 },
  fieldLabel: { color: '#748279', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1.4, borderColor: BORDER, borderRadius: 13, height: 53, paddingHorizontal: 15, color: '#47534B', fontSize: 15, backgroundColor: '#fff' },
  primaryButton: { minHeight: 55, borderRadius: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 5 },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  formHint: { color: '#A0AAA3', fontSize: 11.5, lineHeight: 17, textAlign: 'center', marginTop: 15 },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.62 },
  footerCopy: { color: '#9AA59E', textAlign: 'center', fontSize: 12, marginTop: 18 },
  topbar: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#E5EBE6' },
  topbarSpacer: { flex: 1 },
  privateMark: { marginRight: -2 },
  userButton: { maxWidth: 105, height: 38, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff', justifyContent: 'center' },
  userButtonText: { color: '#66756B', fontSize: 12, fontWeight: '600' },
  iconButton: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  balanceHeader: { alignItems: 'center', paddingTop: 26, paddingBottom: 25 },
  balanceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balanceLabel: { color: '#8E9A92', fontSize: 12, fontWeight: '800', letterSpacing: 1.8 },
  eyeButton: { width: 29, height: 28, alignItems: 'center', justifyContent: 'center' },
  balanceValue: { color: GREEN, fontSize: 39, fontWeight: '800', letterSpacing: -1.5, marginTop: 1, maxWidth: '100%' },
  dashboardCard: { backgroundColor: '#fff', borderRadius: 23, borderWidth: 1, borderColor: BORDER, padding: 16, shadowColor: '#52685A', shadowOpacity: 0.04, shadowRadius: 11, shadowOffset: { width: 0, height: 3 } },
  monthPicker: { borderWidth: 1.5, borderColor: '#E6ECE7', borderRadius: 15, minHeight: 68, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitleWrap: { alignItems: 'center' },
  monthTitle: { color: '#3C4840', fontSize: 17, fontWeight: '700' },
  monthSub: { color: '#A0AAA3', fontSize: 9.5, fontWeight: '800', letterSpacing: 1.8, marginTop: 3 },
  chartArea: { alignItems: 'center', paddingTop: 22, paddingBottom: 20 },
  donutWrap: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  donutCenter: { width: '59%', alignItems: 'center', justifyContent: 'center' },
  donutLabel: { color: '#8D9991', fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  donutValue: { fontSize: 20, fontWeight: '800', marginTop: 1, maxWidth: '100%' },
  donutSpacer: { height: 11 },
  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  quickButton: { flex: 1, minHeight: 57, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, borderWidth: 1.5, backgroundColor: '#fff' },
  expenseQuick: { borderColor: '#F0C0BA' },
  incomeQuick: { borderColor: '#B8D9C6' },
  quickButtonText: { fontSize: 15, fontWeight: '700' },
  legend: { gap: 10, paddingTop: 2 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendName: { flex: 1, color: '#77847B', fontSize: 14 },
  legendPercent: { color: '#A1ACA4', fontSize: 14, fontWeight: '700', width: 47, textAlign: 'right' },
  emptyLegend: { textAlign: 'center', color: '#99A59D', fontSize: 13, paddingBottom: 3 },
  chartLoading: { height: 275, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingCopy: { color: MUTED, fontSize: 13 },
  activityCard: { backgroundColor: '#fff', borderRadius: 23, borderWidth: 1, borderColor: BORDER, padding: 19, marginTop: 17, shadowColor: '#52685A', shadowOpacity: 0.035, shadowRadius: 11, shadowOffset: { width: 0, height: 3 } },
  activityHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 17, borderBottomWidth: 1, borderBottomColor: '#E9EEEA', marginBottom: 2 },
  activityTitle: { color: INK, fontSize: 20, fontWeight: '800', letterSpacing: -0.5, marginTop: 5 },
  entryCount: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 15, backgroundColor: '#F1F4F1' },
  entryCountText: { color: '#849188', fontSize: 12, fontWeight: '700' },
  activitySection: { paddingTop: 17, paddingBottom: 13 },
  sectionTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionLabel: { color: '#8E9B92', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  sectionTotal: { color: '#7D8981', fontSize: 13, fontWeight: '700' },
  activityGroup: { borderWidth: 1.3, borderRadius: 16, marginBottom: 9, overflow: 'hidden', backgroundColor: '#fff' },
  activityGroupHead: { minHeight: 66, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 9 },
  activityIconBox: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  activityGroupText: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  activityGroupName: { color: '#4E5A52', fontSize: 14, fontWeight: '700', flexShrink: 1 },
  activityCount: { color: '#A0AAA3', fontSize: 12, flexShrink: 0 },
  activityGroupTotal: { color: '#69766E', fontSize: 13, fontWeight: '700', maxWidth: 99, textAlign: 'right' },
  transactionRow: { minHeight: 57, marginLeft: 61, marginRight: 10, borderTopWidth: 1, borderTopColor: '#EDF1EE', flexDirection: 'row', alignItems: 'center', gap: 5 },
  transactionTitle: { flex: 1, minWidth: 35 },
  transactionCategory: { color: '#6F7C73', fontSize: 12.5, fontWeight: '600' },
  transactionNote: { color: '#9BA69E', fontSize: 10.5, marginTop: 2 },
  transactionDate: { color: '#A0AAA3', fontSize: 10.5, minWidth: 40, textAlign: 'right' },
  transactionAmount: { fontSize: 12, fontWeight: '700', minWidth: 75, textAlign: 'right' },
  rowAction: { width: 27, height: 38, alignItems: 'center', justifyContent: 'center' },
  editGlyph: { color: '#A8B3AC', fontSize: 20, lineHeight: 22 },
  activityEmpty: { color: '#98A49B', fontSize: 13, lineHeight: 20, paddingTop: 18 },
  loadError: { borderRadius: 12, borderWidth: 1, borderColor: '#F0C8C2', backgroundColor: '#FFF8F7', padding: 12, marginTop: 13 },
  loadErrorText: { color: '#A8544E', fontSize: 13 },
  retryText: { color: GREEN, fontWeight: '700', marginTop: 7 },
  footer: { paddingTop: 23, paddingBottom: 9, alignItems: 'center', gap: 12 },
  privacyLink: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  privacyLinkText: { color: '#63836D', fontSize: 13, textDecorationLine: 'underline' },
  modalPage: { flex: 1, backgroundColor: '#F7F9F7' },
  modalScroll: { paddingHorizontal: 21, paddingTop: 16, paddingBottom: 34 },
  modalHeading: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  modalTitle: { color: INK, fontSize: 25, fontWeight: '800', letterSpacing: -0.6, marginTop: 5 },
  entryTypeToggle: { flexDirection: 'row', gap: 9, marginBottom: 20 },
  entryTypePill: { minHeight: 48, flex: 1, borderWidth: 1.3, borderColor: BORDER, backgroundColor: '#fff', borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  entryTypeText: { color: '#8C9990', fontSize: 14, fontWeight: '700' },
  amountInputWrap: { height: 58, borderWidth: 1.4, borderColor: BORDER, backgroundColor: '#fff', borderRadius: 14, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  currencyMark: { color: '#9AA59E', fontSize: 21, marginRight: 8 },
  amountInput: { flex: 1, color: '#445047', fontSize: 21, fontWeight: '700', padding: 0 },
  currencyCode: { color: '#9DA8A0', fontSize: 12, fontWeight: '700' },
  categoryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  addCategoryButton: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4 },
  addCategoryText: { color: GREEN, fontSize: 13, fontWeight: '700' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 19 },
  entryCategoryTile: { width: '48.7%', minHeight: 57, borderRadius: 13, borderWidth: 1.3, borderColor: '#E7ECE8', backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 },
  entryCategoryIcon: { width: 35, height: 35, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  entryCategoryName: { flex: 1, color: '#839087', fontSize: 12.5 },
  noCategories: { color: '#98A49B', fontSize: 13, marginBottom: 15 },
  dateNoteRow: { flexDirection: 'row', gap: 10 },
  halfField: { flex: 1, minWidth: 0 },
  privateNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 15 },
  privateNoteText: { color: '#9AA69E', fontSize: 11.5 },
  formError: { borderWidth: 1, borderColor: '#F1CCC7', backgroundColor: '#FFF8F7', padding: 11, borderRadius: 12, marginBottom: 12 },
  formErrorText: { color: '#AC5750', fontSize: 13, lineHeight: 18 },
  typeReadOnly: { minHeight: 50, borderRadius: 13, borderWidth: 1.3, borderColor: BORDER, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13 },
  typeReadOnlyDot: { width: 9, height: 9, borderRadius: 5 },
  typeReadOnlyText: { fontWeight: '700', fontSize: 14 },
  iconScroll: { maxHeight: 207 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, padding: 2 },
  iconChoice: { width: 43, height: 42, borderRadius: 11, borderWidth: 1.2, borderColor: '#E7ECE8', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorChoice: { width: 33, height: 33, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  colorChoiceSelected: { width: 36, height: 36, borderWidth: 2.5, borderColor: '#fff', shadowColor: '#38443C', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  categoryPreview: { minHeight: 61, borderWidth: 1.3, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2, marginBottom: 15 },
  categoryPreviewIcon: { height: 39, width: 39, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  categoryPreviewName: { flex: 1, fontSize: 15, fontWeight: '700' },
  modalScrim: { flex: 1, backgroundColor: 'rgba(24, 33, 28, 0.35)', justifyContent: 'flex-end' },
  accountSheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 28 },
  accountIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#EDF1EE', borderBottomWidth: 1, borderBottomColor: '#EDF1EE', marginBottom: 7 },
  accountAvatar: { width: 43, height: 43, borderRadius: 15, backgroundColor: '#E8F2EC', alignItems: 'center', justifyContent: 'center' },
  accountAvatarText: { color: GREEN, fontSize: 17, fontWeight: '800' },
  accountName: { color: '#3D4941', fontSize: 14, fontWeight: '700' },
  accountEmail: { color: '#929E95', fontSize: 12, marginTop: 3 },
  accountAction: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: '#F0F3F0' },
  accountActionText: { flex: 1, color: '#617067', fontSize: 14, fontWeight: '600' },
  signOutAction: { borderBottomWidth: 0, marginTop: 4 },
  modalCopy: { color: '#849087', fontSize: 14, lineHeight: 21, marginBottom: 18 },
  privacyIntro: { color: '#849087', fontSize: 14, lineHeight: 21, marginBottom: 18 },
  privacySection: { marginBottom: 16 },
  privacyTitle: { color: '#48544C', fontSize: 15, fontWeight: '700', marginBottom: 5 },
  privacyBody: { color: '#7F8B82', fontSize: 13, lineHeight: 20 },
})
