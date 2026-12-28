import { formatMoney } from '../../../src/lib/money'
import type { Category, Transaction, TransactionType } from '../../../src/lib/types'
import { GREEN, RED } from '../theme'

export type { EntryDraft } from './types'

export type CategoryGroup = {
  category: Category
  transactions: Transaction[]
  amountCents: number
}

export function localDateValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function dateForMonth(date: Date) {
  const now = new Date()
  if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) return localDateValue(now)
  return localDateValue(new Date(date.getFullYear(), date.getMonth(), 1))
}

export function formatCompact(cents: number) {
  return formatMoney(cents, { compact: true })
}

export function tint(color: string, alpha = 0.1) {
  const hex = color.replace('#', '')
  if (hex.length !== 6) return `rgba(47, 122, 90, ${alpha})`
  const values = [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16))
  return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${alpha})`
}

export function primaryFor(type: TransactionType) {
  return type === 'expense' ? RED : GREEN
}

export function typeLabel(type: TransactionType) {
  return type === 'expense' ? 'Expense' : 'Income'
}

export function makeGroups(transactions: Transaction[], categories: Category[], type: TransactionType): CategoryGroup[] {
  const matching = transactions.filter((item) => item.type === type)
  const map = new Map<string, CategoryGroup>()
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
