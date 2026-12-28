import type { Transaction, TransactionType } from '../../../src/lib/types'

export type EntryDraft = {
  type: TransactionType
  amount: string
  categoryId: string
  date: string
  note: string
}

export type AppModalState =
  | { kind: 'entry'; type: TransactionType; transaction?: Transaction }
  | { kind: 'category'; type: TransactionType }
  | { kind: 'account' | 'password' | 'privacy' }
  | null

