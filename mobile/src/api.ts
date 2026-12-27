import * as Linking from 'expo-linking'
import * as Crypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import * as WebBrowser from 'expo-web-browser'
import type { BudgetUser, Category, CategoryInput, Transaction, TransactionInput } from '../../src/lib/types'

WebBrowser.maybeCompleteAuthSession()

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://my-personal-budget.trackbudget.workers.dev').replace(/\/+$/, '')
const sessionKey = 'pocketbudget.native-session'
const appScheme = 'pocketbudget'

export type NativeSession = {
  accessToken: string
  expiresIn: number
  user: BudgetUser
}

async function request<T>(path: string, token?: string | null, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers,
  })
  const body = await response.json().catch(() => null) as { error?: string } | T | null
  if (!response.ok) {
    const message = body && typeof body === 'object' && 'error' in body ? body.error : undefined
    throw new Error(message || `Request failed (${response.status})`)
  }
  return body as T
}

function postBody(body: unknown): RequestInit {
  return { method: 'POST', body: JSON.stringify(body) }
}

export const sessionStorage = {
  get: () => SecureStore.getItemAsync(sessionKey),
  set: (token: string) => SecureStore.setItemAsync(sessionKey, token, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
  remove: () => SecureStore.deleteItemAsync(sessionKey),
}

export const api = {
  baseUrl: apiBaseUrl,
  session: (token: string) => request<{ user: BudgetUser | null }>('/api/native/auth/me', token),
  signup: (email: string, password: string, displayName: string) => request<NativeSession>('/api/native/auth/signup', null, postBody({ email, password, displayName })),
  passwordLogin: (email: string, password: string) => request<NativeSession>('/api/native/auth/password/login', null, postBody({ email, password })),
  setPassword: (token: string, email: string, password: string) => request<{ passwordSet: true }>('/api/native/auth/password/set', token, postBody({ email, password })),
  logout: (token: string) => request<{ signedOut: true }>('/api/native/auth/logout', token, postBody({})),
  categories: (token: string) => request<Category[]>('/api/categories', token),
  createCategory: (token: string, input: CategoryInput) => request<Category>('/api/categories', token, postBody(input)),
  transactions: (token: string) => request<Transaction[]>('/api/transactions', token),
  createTransaction: (token: string, input: TransactionInput) => request<Transaction>('/api/transactions', token, postBody(input)),
  updateTransaction: (token: string, id: string, input: TransactionInput) => request<Transaction>(`/api/transactions/${encodeURIComponent(id)}`, token, { method: 'PUT', body: JSON.stringify(input) }),
  deleteTransaction: (token: string, id: string) => request<{ id: string; deleted: true }>(`/api/transactions/${encodeURIComponent(id)}`, token, { method: 'DELETE' }),
}

export async function signInWithGoogle(): Promise<NativeSession> {
  const redirectUri = Linking.createURL('auth/callback', { scheme: appScheme })
  const codeVerifier = `${Crypto.randomUUID().replaceAll('-', '')}${Crypto.randomUUID().replaceAll('-', '')}`
  const codeChallenge = (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, codeVerifier, { encoding: Crypto.CryptoEncoding.BASE64 }))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/g, '')
  const startUrl = new URL(`${apiBaseUrl}/api/native/auth/google/start`)
  startUrl.searchParams.set('redirect_uri', redirectUri)
  startUrl.searchParams.set('code_challenge', codeChallenge)
  const result = await WebBrowser.openAuthSessionAsync(startUrl.toString(), redirectUri)
  if (result.type !== 'success') {
    throw new Error(result.type === 'cancel' || result.type === 'dismiss'
      ? 'Google sign-in was cancelled.'
      : 'Google sign-in did not finish. Please try again.')
  }

  const callback = new URL(result.url)
  const error = callback.searchParams.get('error')
  if (error) {
    throw new Error(error === 'not-configured'
      ? 'Google sign-in is not configured for this Worker yet.'
      : 'Google sign-in could not be completed. Please try again.')
  }
  const code = callback.searchParams.get('code')
  if (!code) throw new Error('Google sign-in did not return an exchange code.')
  return request<NativeSession>('/api/native/auth/google/exchange', null, postBody({ code, codeVerifier }))
}
