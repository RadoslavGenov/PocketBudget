import type { BudgetUser, Category, CategoryInput, Transaction, TransactionInput } from './types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    credentials: 'same-origin',
  })

  const body = await response.json().catch(() => null) as { error?: string } | T | null
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Sign in to view your private budget.')
  }
  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('budget-auth-required'))
    }
    const message = body && typeof body === 'object' && 'error' in body ? body.error : undefined
    throw new Error(message || `Request failed (${response.status})`)
  }
  return body as T
}

export const api = {
  session: () => request<{ user: BudgetUser | null }>('/api/auth/me'),
  logout: () => request<{ signedOut: true }>('/api/auth/logout', { method: 'POST' }),
  passwordSignup: (email: string, password: string, displayName: string) => request<{ signedIn: true }>('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, displayName }) }),
  passwordLogin: (email: string, password: string) => request<{ signedIn: true }>('/api/auth/password/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  setPassword: (email: string, password: string) => request<{ passwordSet: true }>('/api/auth/password/set', { method: 'POST', body: JSON.stringify({ email, password }) }),
  categories: () => request<Category[]>('/api/categories'),
  createCategory: (input: CategoryInput) => request<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  transactions: () => request<Transaction[]>('/api/transactions'),
  createTransaction: (input: TransactionInput) => request<Transaction>('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  updateTransaction: (id: string, input: TransactionInput) => request<Transaction>(`/api/transactions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  }),
  deleteTransaction: (id: string) => request<{ id: string; deleted: true }>(`/api/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
}
