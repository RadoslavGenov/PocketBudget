import type { TransactionType } from '../../lib/types'

export type EntryDraft = {
  type: TransactionType
  amount: string
  categoryId: string
  transactionDate: string
  note: string
}

export type CategoryDraft = {
  name: string
  type: TransactionType
  color: string
  icon: string
}

