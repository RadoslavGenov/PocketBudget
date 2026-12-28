import type { Category, Transaction, TransactionType } from './types'
import { dateInputValue } from './money'

export type BudgetGroup = {
  id: string
  category: Category | undefined
  total: number
  items: Transaction[]
}

export function dateForMonth(month: Date) {
  const today = new Date()
  const day = Math.min(today.getDate(), new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate())
  return dateInputValue(new Date(month.getFullYear(), month.getMonth(), day))
}

export function amountToCents(value: string) {
  const normalized = value.trim().replace(',', '.')
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(normalized)) return null
  const [whole, fraction = ''] = normalized.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

export function groupTransactions(transactions: Transaction[], categories: Category[], type: TransactionType): BudgetGroup[] {
  const totals = new Map<string, BudgetGroup>()
  for (const transaction of transactions) {
    if (transaction.type !== type) continue
    const group = totals.get(transaction.categoryId) ?? {
      id: transaction.categoryId,
      category: categories.find((category) => category.id === transaction.categoryId),
      total: 0,
      items: [],
    }
    group.total += transaction.amountCents
    group.items.push(transaction)
    totals.set(group.id, group)
  }
  return [...totals.values()].sort((a, b) => b.total - a.total)
}

export function donutGradient(groups: BudgetGroup[]) {
  const total = groups.reduce((sum, group) => sum + group.total, 0)
  if (!total) return 'conic-gradient(#edf2ef 0deg 360deg)'
  let position = 0
  const parts = groups.map((group) => {
    const start = position
    position += (group.total / total) * 100
    return `${group.category?.color ?? '#87928c'} ${start}% ${position}%`
  })
  return `conic-gradient(${parts.join(', ')})`
}
