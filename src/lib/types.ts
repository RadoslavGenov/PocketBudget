export type TransactionType = 'expense' | 'income'

export type BudgetUser = {
  id: string
  email: string
  displayName: string
}

export type Category = {
  id: string
  name: string
  type: TransactionType
  color: string
  icon: string
  sort_order?: number
}

export type Transaction = {
  id: string
  type: TransactionType
  amountCents: number
  categoryId: string
  transactionDate: string
  note: string
  createdAt?: string
  updatedAt?: string
  categoryName: string
  categoryColor: string
  categoryIcon: string
}

export type TransactionInput = Pick<
  Transaction,
  'type' | 'amountCents' | 'categoryId' | 'transactionDate' | 'note'
>

export type CategoryInput = Pick<Category, 'name' | 'type' | 'color' | 'icon'>
