import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, LogOut, Plus, ShieldCheck } from 'lucide-react-native'
import { displayMonth, formatMoney } from '../../../src/lib/money'
import type { Transaction, TransactionType } from '../../../src/lib/types'
import { ActivitySection } from '../components/ActivitySection'
import { CreditCardGlyph, Donut, IconButton } from '../components/primitives'
import type { CategoryGroup } from '../domain/budget'
import { styles } from '../styles'
import { GREEN, MUTED, RED } from '../theme'

export type DashboardScreenProps = {
  width: number
  displayName: string
  month: Date
  isFutureMonth: boolean
  balanceCents: number
  balanceVisible: boolean
  expenseCents: number
  incomeCents: number
  donutCategories: Array<{ color: string; amountCents: number }>
  monthTransactions: Transaction[]
  expenseGroups: CategoryGroup[]
  incomeGroups: CategoryGroup[]
  expandedGroups: Set<string>
  dataLoading: boolean
  loadError: string
  onMoveMonth: (amount: number) => void
  onToggleBalance: () => void
  onOpenAccount: () => void
  onSignOut: () => void
  onOpenEntry: (type: TransactionType) => void
  onOpenPrivacy: () => void
  onRetry: () => void
  onToggleGroup: (key: string) => void
  onEdit: (transaction: Transaction) => void
  onDelete: (transaction: Transaction) => void
}

export function DashboardScreen(props: DashboardScreenProps) {
  const {
    width, displayName, month, isFutureMonth, balanceCents, balanceVisible,
    expenseCents, incomeCents, donutCategories, monthTransactions,
    expenseGroups, incomeGroups, expandedGroups, dataLoading, loadError,
    onMoveMonth, onToggleBalance, onOpenAccount, onSignOut, onOpenEntry,
    onOpenPrivacy, onRetry, onToggleGroup, onEdit, onDelete,
  } = props

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <StatusBar style="dark" />
      <View style={styles.topbar}>
        <View style={styles.brandMarkSmall}><CreditCardGlyph /></View>
        <Text style={styles.brandText}>Pocket<Text style={styles.brandLight}>Budget</Text></Text>
        <View style={styles.topbarSpacer} />
        <View style={styles.privateMark}><ShieldCheck size={17} color={GREEN} /></View>
        <Pressable onPress={onOpenAccount} style={({ pressed }) => [styles.userButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Open account options">
          <Text style={styles.userButtonText}>{displayName.length > 10 ? `${displayName.slice(0, 9)}…` : displayName}</Text>
        </Pressable>
        <IconButton onPress={onSignOut} label="Sign out"><LogOut size={20} color={MUTED} /></IconButton>
      </View>

      <View style={styles.balanceHeader}>
        <View style={styles.balanceTitleRow}>
          <Text style={styles.balanceLabel}>TOTAL BALANCE</Text>
          <Pressable onPress={onToggleBalance} accessibilityRole="button" accessibilityLabel={balanceVisible ? 'Hide total balance' : 'Show total balance'} style={styles.eyeButton}>
            {balanceVisible ? <Eye size={19} color={MUTED} /> : <EyeOff size={19} color={MUTED} />}
          </Pressable>
        </View>
        <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>{balanceVisible ? formatMoney(balanceCents) : '••••••••'}</Text>
      </View>

      <View style={styles.dashboardCard}>
        <View style={styles.monthPicker}>
          <IconButton onPress={() => onMoveMonth(-1)} label="Previous month"><ArrowLeft size={23} color={MUTED} /></IconButton>
          <View style={styles.monthTitleWrap}><Text style={styles.monthTitle}>{displayMonth(month)}</Text><Text style={styles.monthSub}>MONTHLY OVERVIEW</Text></View>
          <IconButton onPress={() => onMoveMonth(1)} label="Next month"><ArrowRight size={23} color={isFutureMonth ? '#CBD3CE' : MUTED} /></IconButton>
        </View>
        {dataLoading ? <View style={styles.chartLoading}><ActivityIndicator color={GREEN} /><Text style={styles.loadingCopy}>Loading this month</Text></View> : (
          <>
            <View style={styles.chartArea}><Donut expenseCents={expenseCents} incomeCents={incomeCents} categories={donutCategories} privacyHidden={!balanceVisible} width={width - 56} /></View>
            <View style={styles.quickActions}>
              <Pressable onPress={() => onOpenEntry('expense')} style={({ pressed }) => [styles.quickButton, styles.expenseQuick, pressed && styles.pressed]}><Plus size={22} color={RED} /><Text style={[styles.quickButtonText, { color: RED }]}>Expense</Text></Pressable>
              <Pressable onPress={() => onOpenEntry('income')} style={({ pressed }) => [styles.quickButton, styles.incomeQuick, pressed && styles.pressed]}><Plus size={22} color={GREEN} /><Text style={[styles.quickButtonText, { color: GREEN }]}>Income</Text></Pressable>
            </View>
            <View style={styles.legend}>
              {expenseGroups.length ? expenseGroups.map((group) => {
                const percentage = expenseCents > 0 ? Math.round((group.amountCents / expenseCents) * 100) : 0
                return <View key={group.category.id} style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: group.category.color }]} /><Text style={styles.legendName} numberOfLines={1}>{group.category.name}</Text><Text style={styles.legendPercent}>{percentage}%</Text></View>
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
        {loadError ? <View style={styles.loadError}><Text style={styles.loadErrorText}>{loadError}</Text><Pressable onPress={onRetry}><Text style={styles.retryText}>Try again</Text></Pressable></View> : null}
        <ActivitySection type="expense" groups={expenseGroups} hidden={!balanceVisible} expandedGroups={expandedGroups} onToggle={onToggleGroup} onEdit={onEdit} onDelete={onDelete} />
        <ActivitySection type="income" groups={incomeGroups} hidden={!balanceVisible} expandedGroups={expandedGroups} onToggle={onToggleGroup} onEdit={onEdit} onDelete={onDelete} />
        {!monthTransactions.length && !dataLoading && <Text style={styles.activityEmpty}>Nothing recorded for {displayMonth(month)} yet. Add an income or expense to get started.</Text>}
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerCopy}>Made for your money and your eyes only.</Text>
        <Pressable onPress={onOpenPrivacy} style={styles.privacyLink}><Text style={styles.privacyLinkText}>Privacy policy</Text><LockKeyhole size={15} color="#7CA389" /></Pressable>
      </View>
    </ScrollView>
  )
}
