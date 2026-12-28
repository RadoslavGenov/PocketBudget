import { Pressable, Text, View } from 'react-native'
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react-native'
import { formatMoney, formatShortDate } from '../../../src/lib/money'
import type { Transaction, TransactionType } from '../../../src/lib/types'
import { CategoryIcon } from '../category-icons'
import { type CategoryGroup, tint } from '../domain/budget'
import { EditGlyph } from './primitives'
import { styles } from '../styles'
import { GREEN, MUTED, RED } from '../theme'

export function ActivitySection({
  type, groups, hidden, expandedGroups, onToggle, onEdit, onDelete,
}: {
  type: TransactionType
  groups: CategoryGroup[]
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

