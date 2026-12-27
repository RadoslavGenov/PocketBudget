import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

type Environment = {
  DB: D1Database;
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  APP_ORIGIN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  MOBILE_APP_SCHEME?: string;
};

type CategoryType = "expense" | "income";

type CategoryRecord = {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  sort_order: number;
};

type TransactionRecord = {
  id: string;
  type: CategoryType;
  amountCents: number;
  categoryId: string;
  transactionDate: string;
  note: string;
  createdAt: number;
  updatedAt: number;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
};

type TransactionInput = {
  type: CategoryType;
  amountCents: number;
  categoryId: string;
  transactionDate: string;
  note: string;
};

type GoogleClaims = JWTPayload & {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  nonce?: string;
};

type BudgetUser = { id: string; email: string; displayName: string };
type ActiveSession = { user: BudgetUser; tokenHash: string; authMethod: "cookie" | "bearer" };

const SESSION_COOKIE = "__Host-budget_session";
const OAUTH_STATE_COOKIE = "__Host-budget_google_state";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 60;
const OAUTH_STATE_TTL_SECONDS = 10 * 60;
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

const iconNames = new Set([
  "utensils",
  "house",
  "car",
  "shopping-bag",
  "heart-pulse",
  "sparkles",
  "receipt-text",
  "circle-ellipsis",
  "briefcase-business",
  "monitor",
  "gift",
  "chart-no-axes-combined",
  "book-open",
  "plane",
  "paw-print",
  "coffee",
  "beer",
  "dumbbell",
  "baby",
  "wallet",
  "banknote",
  "circle-dollar-sign",
  "coins",
  "hand-coins",
  "landmark",
  "shopping-cart",
  "shirt",
  "smartphone",
  "laptop",
  "wifi",
  "wrench",
  "fuel",
  "train",
  "bus",
  "bike",
  "calendar",
  "camera",
  "umbrella",
  "leaf",
  "heart",
  "pill",
  "stethoscope",
  "graduation",
  "pizza",
  "salad",
  "croissant",
  "dog",
  "cat",
  "scissors",
  "music",
  "movie",
  "gamepad",
  "trending-up",
  "credit-card",
]);

const starterCategories: Array<Pick<CategoryRecord, "name" | "type" | "color" | "icon" | "sort_order">> = [
  { name: "Entertainment", type: "expense", color: "#E9A15B", icon: "beer", sort_order: 1 },
  { name: "Food & drink", type: "expense", color: "#E9A15B", icon: "utensils", sort_order: 2 },
  { name: "Home", type: "expense", color: "#6FA58E", icon: "house", sort_order: 3 },
  { name: "Transport", type: "expense", color: "#6E91C5", icon: "car", sort_order: 4 },
  { name: "Shopping", type: "expense", color: "#D98D3B", icon: "shopping-bag", sort_order: 5 },
  { name: "Health", type: "expense", color: "#E6B66F", icon: "heart-pulse", sort_order: 6 },
  { name: "Leisure", type: "expense", color: "#9B83C7", icon: "sparkles", sort_order: 7 },
  { name: "Bills", type: "expense", color: "#7F91A5", icon: "receipt-text", sort_order: 8 },
  { name: "Other", type: "expense", color: "#8A9B91", icon: "circle-ellipsis", sort_order: 9 },
  { name: "Salary", type: "income", color: "#4E9B76", icon: "briefcase-business", sort_order: 1 },
  { name: "Side work", type: "income", color: "#6495C2", icon: "monitor", sort_order: 2 },
  { name: "Gift", type: "income", color: "#C47EA1", icon: "gift", sort_order: 3 },
  { name: "Investments", type: "income", color: "#B28B4F", icon: "chart-no-axes-combined", sort_order: 4 },
  { name: "Other", type: "income", color: "#8A9B91", icon: "circle-ellipsis", sort_order: 5 },
];

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function getAppOrigin(request: Request, env: Environment): string {
  const requestUrl = new URL(request.url);
  if (["localhost", "127.0.0.1", "::1"].includes(requestUrl.hostname)) return requestUrl.origin;
  const configuredOrigin = env.APP_ORIGIN?.trim();
  if (configuredOrigin) return new URL(configuredOrigin).origin;
  return requestUrl.origin;
}

function readCookie(request: Request, name: string): string | null {
  const cookies = request.headers.get("cookie")?.split(";") ?? [];
  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === name) {
      return cookie.slice(separator + 1).trim();
    }
  }
  return null;
}

function cookieHeader(name: string, value: string, maxAge: number): string {
  const expires = new Date(Date.now() + maxAge * 1000).toUTCString();
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; Expires=${expires}; HttpOnly; Secure; SameSite=Lax`;
}

function clearCookieHeader(name: string): string {
  return `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`;
}

function appendCookies(response: Response, cookies: string[]): Response {
  const headers = new Headers(response.headers);
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function redirectResponse(location: string, cookies: string[] = [], status = 303): Response {
  const headers = new Headers({
    "Cache-Control": "no-store",
    Location: location,
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status, headers });
}

function authRedirect(request: Request, env: Environment, state: "error" | "cancelled" | "not-configured"): Response {
  const destination = new URL("/", getAppOrigin(request, env));
  destination.searchParams.set("auth", state);
  return redirectResponse(destination.toString(), [clearCookieHeader(OAUTH_STATE_COOKIE)]);
}

function randomUrlToken(bytesLength = 32): string {
  const bytes = new Uint8Array(bytesLength);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: Uint8Array.from(atob(salt.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)), iterations: 210_000 }, key, 256);
  return bytesToHex(new Uint8Array(bits));
}

function parsePasswordAuth(value: unknown): { email: string; password: string; displayName: string } | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const email = cleanText(body.email, 320).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = cleanText(body.displayName, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 256) return null;
  return { email, password, displayName };
}

async function createSession(request: Request, env: Environment, userId: string): Promise<Response> {
  const now = Math.floor(Date.now() / 1000);
  const sessionToken = randomUrlToken();
  await env.DB.prepare("INSERT INTO auth_sessions (token_hash, user_id, created_at, last_activity, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(await sha256(sessionToken), userId, now, now, now + SESSION_TTL_SECONDS).run();
  await seedStarterCategories(env, userId);
  return appendCookies(json({ signedIn: true }), [cookieHeader(SESSION_COOKIE, sessionToken, SESSION_TTL_SECONDS)]);
}

async function createNativeSession(env: Environment, userId: string): Promise<Response> {
  const now = Math.floor(Date.now() / 1000);
  const sessionToken = randomUrlToken();
  const user = await env.DB.prepare("SELECT id, email, display_name AS displayName FROM app_users WHERE id = ?")
    .bind(userId)
    .first<BudgetUser>();
  if (!user) return json({ error: "Account could not be loaded." }, 500);
  await env.DB.prepare("INSERT INTO auth_sessions (token_hash, user_id, created_at, last_activity, expires_at) VALUES (?, ?, ?, ?, ?)")
    .bind(await sha256(sessionToken), userId, now, now, now + SESSION_TTL_SECONDS).run();
  await seedStarterCategories(env, userId);
  return json({ accessToken: sessionToken, expiresIn: SESSION_TTL_SECONDS, user });
}

async function base64UrlSha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  let binary = "";
  for (const byte of new Uint8Array(digest)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function isCategoryType(value: unknown): value is CategoryType {
  return value === "expense" || value === "income";
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function parseTransaction(value: unknown): TransactionInput | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const transactionDate = cleanText(body.transactionDate, 10);
  const dateIsValid =
    /^\d{4}-\d{2}-\d{2}$/.test(transactionDate) &&
    !Number.isNaN(Date.parse(transactionDate + "T00:00:00Z"));
  const amountCents = Number(body.amountCents);

  if (
    !isCategoryType(body.type) ||
    !Number.isSafeInteger(amountCents) ||
    amountCents < 1 ||
    amountCents > 99_999_999_999 ||
    typeof body.categoryId !== "string" ||
    !body.categoryId.trim() ||
    !dateIsValid
  ) {
    return null;
  }

  return {
    type: body.type,
    amountCents,
    categoryId: body.categoryId.trim(),
    transactionDate,
    note: cleanText(body.note, 240),
  };
}

function parseCategory(value: unknown): {
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
} | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const name = cleanText(body.name, 36);
  const color = cleanText(body.color, 7);
  const icon = cleanText(body.icon, 40);

  if (!name || !isCategoryType(body.type) || !/^#[0-9a-fA-F]{6}$/.test(color) || !iconNames.has(icon)) {
    return null;
  }

  return { name, type: body.type, color, icon };
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function requiresSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return Boolean(origin && new URL(origin).origin === new URL(request.url).origin);
}

function nativeRedirectUri(value: string | null, env: Environment): string | null {
  if (!value) return null;
  const scheme = (env.MOBILE_APP_SCHEME?.trim() || "pocketbudget").replace(/:$/, "");
  try {
    const url = new URL(value);
    if (
      url.protocol !== `${scheme}:` ||
      url.hostname !== "auth" ||
      url.pathname !== "/callback" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) return null;
    return `${scheme}://auth/callback`;
  } catch {
    return null;
  }
}

async function startGoogleSignIn(
  request: Request,
  env: Environment,
  mobileRedirectUri: string | null = null,
  mobileCodeChallenge: string | null = null,
): Promise<Response> {
  if (mobileRedirectUri && !mobileCodeChallenge) {
    const destination = new URL(mobileRedirectUri);
    destination.searchParams.set("error", "invalid-request");
    return redirectResponse(destination.toString(), [], 302);
  }
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    if (mobileRedirectUri) {
      const destination = new URL(mobileRedirectUri);
      destination.searchParams.set("error", "not-configured");
      return redirectResponse(destination.toString(), [], 302);
    }
    return authRedirect(request, env, "not-configured");
  }

  const state = randomUrlToken();
  const nonce = randomUrlToken();
  const codeVerifier = randomUrlToken(64);
  const now = Math.floor(Date.now() / 1000);

  await env.DB.prepare("DELETE FROM oauth_states WHERE expires_at <= ?").bind(now).run();
  await env.DB.prepare(
    "INSERT INTO oauth_states (state_hash, nonce, code_verifier, expires_at, native_redirect_uri, native_code_challenge) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(await sha256(state), nonce, codeVerifier, now + OAUTH_STATE_TTL_SECONDS, mobileRedirectUri, mobileCodeChallenge)
    .run();

  const redirectUri = `${getAppOrigin(request, env)}/api/auth/google/callback`;
  const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizationUrl.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: await base64UrlSha256(codeVerifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  return redirectResponse(authorizationUrl.toString(), mobileRedirectUri
    ? []
    : [cookieHeader(OAUTH_STATE_COOKIE, state, OAUTH_STATE_TTL_SECONDS)], 302);
}

async function consumeOAuthState(
  request: Request,
  env: Environment,
  returnedState: string,
): Promise<{ nonce: string; codeVerifier: string; nativeRedirectUri: string | null; nativeCodeChallenge: string | null } | null> {
  const cookieState = readCookie(request, OAUTH_STATE_COOKIE);
  const now = Math.floor(Date.now() / 1000);
  const stateHash = await sha256(returnedState);
  const pending = await env.DB.prepare(
    "SELECT nonce, code_verifier AS codeVerifier, native_redirect_uri AS nativeRedirectUri, native_code_challenge AS nativeCodeChallenge FROM oauth_states WHERE state_hash = ? AND expires_at > ?",
  )
    .bind(stateHash, now)
    .first<{
      nonce: string
      codeVerifier: string
      nativeRedirectUri: string | null
      nativeCodeChallenge: string | null
    }>();
  if (!pending || (!pending.nativeRedirectUri && (!cookieState || cookieState !== returnedState))) return null;
  const consumed = await env.DB.prepare("DELETE FROM oauth_states WHERE state_hash = ? AND expires_at > ?")
    .bind(stateHash, now)
    .run();
  return consumed.meta.changes ? pending : null;
}

async function seedStarterCategories(env: Environment, userId: string): Promise<void> {
  const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM account_categories WHERE user_id = ?")
    .bind(userId)
    .first<{ count: number }>();
  if ((count?.count ?? 0) > 0) {
    await env.DB.prepare("UPDATE account_categories SET icon = 'beer', updated_at = ? WHERE user_id = ? AND type = 'expense' AND name = 'Entertainment'")
      .bind(Math.floor(Date.now() / 1000), userId)
      .run();
    return;
  }

  await env.DB.batch(
    starterCategories.map((category) =>
      env.DB.prepare(
        "INSERT OR IGNORE INTO account_categories (id, user_id, name, type, color, icon, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ).bind(
        crypto.randomUUID(),
        userId,
        category.name,
        category.type,
        category.color,
        category.icon,
        category.sort_order,
        Math.floor(Date.now() / 1000),
        Math.floor(Date.now() / 1000),
      ),
    ),
  );
}

async function finishGoogleSignIn(request: Request, env: Environment): Promise<Response> {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  if (!state || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return authRedirect(request, env, "error");
  }

  const pendingState = await consumeOAuthState(request, env, state);
  if (!pendingState) return authRedirect(request, env, "error");
  if (url.searchParams.has("error")) return googleAuthFailure(request, env, pendingState, "cancelled");
  const code = url.searchParams.get("code");
  if (!code) return googleAuthFailure(request, env, pendingState, "error");

  const redirectUri = `${getAppOrigin(request, env)}/api/auth/google/callback`;
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code,
      code_verifier: pendingState.codeVerifier,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });
  if (!tokenResponse.ok) return googleAuthFailure(request, env, pendingState, "error");

  const tokenBody = await tokenResponse.json().catch(() => null) as { id_token?: string } | null;
  if (!tokenBody?.id_token) return googleAuthFailure(request, env, pendingState, "error");

  let claims: GoogleClaims;
  try {
    const verified = await jwtVerify(tokenBody.id_token, GOOGLE_JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: env.GOOGLE_CLIENT_ID,
    });
    claims = verified.payload as GoogleClaims;
  } catch {
    return googleAuthFailure(request, env, pendingState, "error");
  }

  const googleSub = cleanText(claims.sub, 255);
  const email = cleanText(claims.email, 320).toLowerCase();
  if (!googleSub || !email || claims.email_verified !== true || claims.nonce !== pendingState.nonce) {
    return googleAuthFailure(request, env, pendingState, "error");
  }

  const now = Math.floor(Date.now() / 1000);
  const existingByEmail = await env.DB.prepare("SELECT id, google_sub AS googleSub FROM app_users WHERE lower(email) = ? LIMIT 1")
    .bind(email).first<{ id: string; googleSub: string }>();
  if (existingByEmail && existingByEmail.googleSub.startsWith("email:")) {
    await env.DB.prepare("UPDATE app_users SET google_sub = ?, email = ?, display_name = ?, updated_at = ? WHERE id = ?")
      .bind(googleSub, email, cleanText(claims.name, 120), now, existingByEmail.id).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO app_users (id, google_sub, email, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, display_name = excluded.display_name, updated_at = excluded.updated_at",
    )
      .bind(crypto.randomUUID(), googleSub, email, cleanText(claims.name, 120), now, now)
      .run();
  }

  const user = await env.DB.prepare("SELECT id, email, display_name AS displayName FROM app_users WHERE google_sub = ?")
    .bind(googleSub)
    .first<BudgetUser>();
  if (!user) return googleAuthFailure(request, env, pendingState, "error");

  await seedStarterCategories(env, user.id);

  if (pendingState.nativeRedirectUri && !pendingState.nativeCodeChallenge) {
    return googleAuthFailure(request, env, pendingState, "error");
  }
  if (pendingState.nativeRedirectUri && pendingState.nativeCodeChallenge) {
    const exchangeCode = randomUrlToken();
    await env.DB.prepare("INSERT INTO native_auth_codes (code_hash, user_id, code_challenge, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256(exchangeCode), user.id, pendingState.nativeCodeChallenge, now + 60)
      .run();
    const destination = new URL(pendingState.nativeRedirectUri);
    destination.searchParams.set("code", exchangeCode);
    return redirectResponse(destination.toString(), [], 302);
  }

  const sessionToken = randomUrlToken();
  const tokenHash = await sha256(sessionToken);
  await env.DB.prepare(
    "INSERT INTO auth_sessions (token_hash, user_id, created_at, last_activity, expires_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(tokenHash, user.id, now, now, now + SESSION_TTL_SECONDS)
    .run();

  return redirectResponse(`${getAppOrigin(request, env)}/`, [
    clearCookieHeader(OAUTH_STATE_COOKIE),
    cookieHeader(SESSION_COOKIE, sessionToken, SESSION_TTL_SECONDS),
  ]);
}

function googleAuthFailure(
  request: Request,
  env: Environment,
  pendingState: { nativeRedirectUri: string | null; nativeCodeChallenge?: string | null },
  reason: "error" | "cancelled",
): Response {
  if (!pendingState.nativeRedirectUri) return authRedirect(request, env, reason);
  const destination = new URL(pendingState.nativeRedirectUri);
  destination.searchParams.set("error", reason);
  return redirectResponse(destination.toString(), [], 302);
}

async function getActiveSession(request: Request, env: Environment): Promise<ActiveSession | null> {
  const bearerMatch = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_-]+)$/);
  const token = bearerMatch?.[1] ?? readCookie(request, SESSION_COOKIE);
  if (!token) return null;

  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now() / 1000);
  const record = await env.DB.prepare(
    "SELECT s.token_hash AS tokenHash, u.id, u.email, u.display_name AS displayName, s.expires_at AS expiresAt FROM auth_sessions s JOIN app_users u ON u.id = s.user_id WHERE s.token_hash = ?",
  )
    .bind(tokenHash)
    .first<BudgetUser & { tokenHash: string; expiresAt: number }>();
  if (!record) return null;
  if (record.expiresAt <= now) {
    await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }

  const nextExpiry = now + SESSION_TTL_SECONDS;
  const update = await env.DB.prepare(
    "UPDATE auth_sessions SET last_activity = ?, expires_at = ? WHERE token_hash = ? AND expires_at > ?",
  )
    .bind(now, nextExpiry, tokenHash, now)
    .run();
  if (!update.meta.changes) return null;

  return {
    tokenHash,
    user: { id: record.id, email: record.email, displayName: record.displayName },
    authMethod: bearerMatch ? "bearer" : "cookie",
  };
}

function parseSessionToken(request: Request): string | null {
  return readCookie(request, SESSION_COOKIE);
}

function refreshCookieSession(response: Response, request: Request): Response {
  const token = parseSessionToken(request);
  return token
    ? appendCookies(response, [cookieHeader(SESSION_COOKIE, token, SESSION_TTL_SECONDS)])
    : response;
}

async function handleApi(request: Request, env: Environment): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === "/api/health" && method === "GET") return json({ status: "ok" });
  if (path === "/api/login" && method === "GET") {
    return redirectResponse(`${getAppOrigin(request, env)}/api/auth/google/start`, [], 302);
  }
  if (path === "/api/auth/google/start" && method === "GET") {
    return await startGoogleSignIn(request, env);
  }
  if (path === "/api/auth/google/callback" && method === "GET") {
    return await finishGoogleSignIn(request, env);
  }

  if (path === "/api/native/auth/google/start" && method === "GET") {
    const redirectUri = nativeRedirectUri(url.searchParams.get("redirect_uri"), env);
    const codeChallenge = url.searchParams.get("code_challenge");
    if (!redirectUri || !codeChallenge || !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) {
      return json({ error: "The app callback URL or proof key is not valid." }, 400);
    }
    return await startGoogleSignIn(request, env, redirectUri, codeChallenge);
  }

  if (path === "/api/native/auth/google/exchange" && method === "POST") {
    const body = await readJson(request);
    const code = body && typeof body === "object" ? cleanText((body as Record<string, unknown>).code, 100) : "";
    const codeVerifier = body && typeof body === "object" ? cleanText((body as Record<string, unknown>).codeVerifier, 128) : "";
    if (!code || !/^[A-Za-z0-9._~-]{43,128}$/.test(codeVerifier)) {
      return json({ error: "The Google sign-in code or proof key is missing." }, 400);
    }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("DELETE FROM native_auth_codes WHERE expires_at <= ?").bind(now).run();
    const codeChallenge = await base64UrlSha256(codeVerifier);
    const exchanged = await env.DB.prepare("DELETE FROM native_auth_codes WHERE code_hash = ? AND code_challenge = ? AND expires_at > ? RETURNING user_id AS userId")
      .bind(await sha256(code), codeChallenge, now)
      .first<{ userId: string }>();
    if (!exchanged) return json({ error: "The Google sign-in code expired or was already used. Please try again." }, 401);
    return createNativeSession(env, exchanged.userId);
  }

  if ((path === "/api/native/auth/signup" || path === "/api/native/auth/password/login") && method === "POST") {
    const parsed = parsePasswordAuth(await readJson(request));
    if (!parsed) return json({ error: "Use a valid email address and a password between 12 and 256 characters." }, 400);
    const now = Math.floor(Date.now() / 1000);
    if (path === "/api/native/auth/signup") {
      const exists = await env.DB.prepare("SELECT id FROM app_users WHERE lower(email) = ? LIMIT 1").bind(parsed.email).first<{ id: string }>();
      if (exists) return json({ error: "This email is already in use. Sign in with Google if it belongs to your Google account." }, 409);
      const userId = crypto.randomUUID();
      const salt = randomUrlToken(16);
      await env.DB.prepare("INSERT INTO app_users (id, google_sub, email, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(userId, `email:${crypto.randomUUID()}`, parsed.email, parsed.displayName, now, now).run();
      await env.DB.prepare("INSERT INTO password_credentials (user_id, email, password_salt, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(userId, parsed.email, salt, await hashPassword(parsed.password, salt), now, now).run();
      return createNativeSession(env, userId);
    }
    const credential = await env.DB.prepare("SELECT user_id AS userId, password_salt AS salt, password_hash AS passwordHash FROM password_credentials WHERE email = ?")
      .bind(parsed.email).first<{ userId: string; salt: string; passwordHash: string }>();
    const candidate = await hashPassword(parsed.password, credential?.salt ?? randomUrlToken(16));
    let mismatch = candidate.length ^ (credential?.passwordHash.length ?? 64);
    for (let i = 0; i < Math.max(candidate.length, credential?.passwordHash.length ?? 64); i++) mismatch |= candidate.charCodeAt(i) ^ (credential?.passwordHash.charCodeAt(i) ?? 0);
    if (!credential || mismatch !== 0) return json({ error: "Email or password is incorrect." }, 401);
    return createNativeSession(env, credential.userId);
  }

  if (path === "/api/native/auth/me" && method === "GET") {
    const session = await getActiveSession(request, env);
    return json({ user: session?.user ?? null });
  }

  if (path === "/api/native/auth/logout" && method === "POST") {
    const session = await getActiveSession(request, env);
    if (session) await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(session.tokenHash).run();
    return json({ signedOut: true });
  }

  if (path === "/api/native/auth/password/set" && method === "POST") {
    const session = await getActiveSession(request, env);
    if (!session) return json({ error: "Sign in to continue." }, 401);
    if (session.authMethod !== "bearer" && !requiresSameOrigin(request)) {
      return json({ error: "Cross-origin requests are not allowed." }, 403);
    }
    const parsed = parsePasswordAuth(await readJson(request));
    if (!parsed || parsed.email !== session.user.email) return json({ error: "Use a password of at least 12 characters for this account email." }, 400);
    const now = Math.floor(Date.now() / 1000);
    const salt = randomUrlToken(16);
    await env.DB.prepare("INSERT INTO password_credentials (user_id, email, password_salt, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET password_salt = excluded.password_salt, password_hash = excluded.password_hash, updated_at = excluded.updated_at")
      .bind(session.user.id, session.user.email, salt, await hashPassword(parsed.password, salt), now, now).run();
    return json({ passwordSet: true });
  }

  if ((path === "/api/auth/signup" || path === "/api/auth/password/login") && method === "POST") {
    if (!requiresSameOrigin(request)) return json({ error: "Cross-origin requests are not allowed." }, 403);
    const body = await readJson(request);
    const parsed = parsePasswordAuth(body);
    if (!parsed) return json({ error: "Use a valid email address and a password between 12 and 256 characters." }, 400);
    const now = Math.floor(Date.now() / 1000);
    if (path === "/api/auth/signup") {
      const exists = await env.DB.prepare("SELECT id FROM app_users WHERE lower(email) = ? LIMIT 1").bind(parsed.email).first<{ id: string }>();
      if (exists) return json({ error: "This email is already in use. Sign in with Google if it belongs to your Google account." }, 409);
      const userId = crypto.randomUUID();
      const salt = randomUrlToken(16);
      await env.DB.prepare("INSERT INTO app_users (id, google_sub, email, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(userId, `email:${crypto.randomUUID()}`, parsed.email, parsed.displayName, now, now).run();
      await env.DB.prepare("INSERT INTO password_credentials (user_id, email, password_salt, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(userId, parsed.email, salt, await hashPassword(parsed.password, salt), now, now).run();
      return createSession(request, env, userId);
    }
    const credential = await env.DB.prepare("SELECT user_id AS userId, password_salt AS salt, password_hash AS passwordHash FROM password_credentials WHERE email = ?")
      .bind(parsed.email).first<{ userId: string; salt: string; passwordHash: string }>();
    const candidate = await hashPassword(parsed.password, credential?.salt ?? randomUrlToken(16));
    let mismatch = candidate.length ^ (credential?.passwordHash.length ?? 64);
    for (let i = 0; i < Math.max(candidate.length, credential?.passwordHash.length ?? 64); i++) mismatch |= candidate.charCodeAt(i) ^ (credential?.passwordHash.charCodeAt(i) ?? 0);
    if (!credential || mismatch !== 0) return json({ error: "Email or password is incorrect." }, 401);
    return createSession(request, env, credential.userId);
  }

  if (path === "/api/auth/password/set" && method === "POST") {
    if (!requiresSameOrigin(request)) return json({ error: "Cross-origin requests are not allowed." }, 403);
    const session = await getActiveSession(request, env);
    if (!session) return json({ error: "Sign in to continue." }, 401);
    const body = await readJson(request);
    const parsed = parsePasswordAuth(body);
    if (!parsed || parsed.email !== session.user.email) return json({ error: "Use a password of at least 12 characters for this account email." }, 400);
    const now = Math.floor(Date.now() / 1000);
    const salt = randomUrlToken(16);
    await env.DB.prepare("INSERT INTO password_credentials (user_id, email, password_salt, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET password_salt = excluded.password_salt, password_hash = excluded.password_hash, updated_at = excluded.updated_at")
      .bind(session.user.id, session.user.email, salt, await hashPassword(parsed.password, salt), now, now).run();
    return json({ passwordSet: true });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const session = await getActiveSession(request, env);
    return session?.authMethod === "cookie"
      ? appendCookies(json({ user: session.user }), [cookieHeader(SESSION_COOKIE, parseSessionToken(request) ?? "", SESSION_TTL_SECONDS)])
      : json({ user: session?.user ?? null });
  }

  if (path === "/api/auth/logout" && method === "POST") {
    if (!requiresSameOrigin(request)) return json({ error: "Cross-origin requests are not allowed." }, 403);
    const token = parseSessionToken(request);
    if (token) await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return appendCookies(json({ signedOut: true }), [clearCookieHeader(SESSION_COOKIE)]);
  }

  const isBudgetRoute =
    path === "/api/categories" ||
    /^\/api\/categories\/[^/]+$/.test(path) ||
    path === "/api/transactions" ||
    /^\/api\/transactions\/[^/]+$/.test(path);
  if (!isBudgetRoute) return json({ error: "Not found." }, 404);

  const session = await getActiveSession(request, env);
  if (!session) return json({ error: "Sign in to continue." }, 401);
  if (method !== "GET" && session.authMethod !== "bearer" && !requiresSameOrigin(request)) {
    return json({ error: "Cross-origin requests are not allowed." }, 403);
  }
  const userId = session.user.id;

  if (path === "/api/categories" && method === "GET") {
    await env.DB.prepare("UPDATE account_categories SET icon = 'beer', updated_at = ? WHERE user_id = ? AND type = 'expense' AND name = 'Entertainment' AND icon != 'beer'")
      .bind(Math.floor(Date.now() / 1000), userId)
      .run();
    const { results } = await env.DB.prepare(
      "SELECT id, name, type, color, icon, sort_order FROM account_categories WHERE user_id = ? ORDER BY type, sort_order, name",
    )
      .bind(userId)
      .all<CategoryRecord>();
    return refreshCookieSession(json(results), request);
  }

  if (path === "/api/categories" && method === "POST") {
    const category = parseCategory(await readJson(request));
    if (!category) return json({ error: "Enter a category name and choose a valid icon and color." }, 400);

    const nextOrder = await env.DB.prepare(
      "SELECT COALESCE(MAX(sort_order), 0) + 1 AS nextOrder FROM account_categories WHERE user_id = ? AND type = ?",
    )
      .bind(userId, category.type)
      .first<{ nextOrder: number }>();
    const id = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      "INSERT INTO account_categories (id, user_id, name, type, color, icon, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, userId, category.name, category.type, category.color, category.icon, nextOrder?.nextOrder ?? 1, now, now)
      .run();

    return refreshCookieSession(json({ ...category, id, sort_order: nextOrder?.nextOrder ?? 1 }, 201), request);
  }

  const categoryMatch = path.match(/^\/api\/categories\/([^/]+)$/);
  if (categoryMatch && method === "PUT") {
    const id = decodeURIComponent(categoryMatch[1]);
    const category = parseCategory(await readJson(request));
    if (!category) return json({ error: "Enter a category name and choose a valid icon and color." }, 400);

    const result = await env.DB.prepare(
      "UPDATE account_categories SET name = ?, type = ?, color = ?, icon = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    )
      .bind(category.name, category.type, category.color, category.icon, Math.floor(Date.now() / 1000), id, userId)
      .run();
    if (!result.meta.changes) return json({ error: "Category not found." }, 404);
    return refreshCookieSession(json({ ...category, id }), request);
  }

  const transactionQuery = [
    "SELECT",
    "  t.id,",
    "  t.type,",
    "  t.amount_cents AS amountCents,",
    "  t.category_id AS categoryId,",
    "  t.transaction_date AS transactionDate,",
    "  t.note,",
    "  t.created_at AS createdAt,",
    "  t.updated_at AS updatedAt,",
    "  c.name AS categoryName,",
    "  c.color AS categoryColor,",
    "  c.icon AS categoryIcon",
    "FROM account_transactions t",
    "JOIN account_categories c ON c.id = t.category_id AND c.user_id = t.user_id",
    "WHERE t.user_id = ?",
    "ORDER BY t.transaction_date DESC, t.created_at DESC",
  ].join("\n");

  if (path === "/api/transactions" && method === "GET") {
    const { results } = await env.DB.prepare(transactionQuery).bind(userId).all<TransactionRecord>();
    return refreshCookieSession(json(results), request);
  }

  if (path === "/api/transactions" && method === "POST") {
    const transaction = parseTransaction(await readJson(request));
    if (!transaction) return json({ error: "Check the amount, category, and date." }, 400);

    const category = await env.DB.prepare("SELECT type FROM account_categories WHERE id = ? AND user_id = ?")
      .bind(transaction.categoryId, userId)
      .first<{ type: CategoryType }>();
    if (!category) return json({ error: "Choose one of your categories." }, 400);
    if (category.type !== transaction.type) return json({ error: "Choose a category that matches the transaction type." }, 400);

    const id = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      "INSERT INTO account_transactions (id, user_id, type, amount_cents, category_id, transaction_date, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, userId, transaction.type, transaction.amountCents, transaction.categoryId, transaction.transactionDate, transaction.note, now, now)
      .run();
    return refreshCookieSession(json({ id, ...transaction, createdAt: now, updatedAt: now }, 201), request);
  }

  const transactionMatch = path.match(/^\/api\/transactions\/([^/]+)$/);
  if (transactionMatch && method === "PUT") {
    const id = decodeURIComponent(transactionMatch[1]);
    const transaction = parseTransaction(await readJson(request));
    if (!transaction) return json({ error: "Check the amount, category, and date." }, 400);

    const category = await env.DB.prepare("SELECT type FROM account_categories WHERE id = ? AND user_id = ?")
      .bind(transaction.categoryId, userId)
      .first<{ type: CategoryType }>();
    if (!category) return json({ error: "Choose one of your categories." }, 400);
    if (category.type !== transaction.type) return json({ error: "Choose a category that matches the transaction type." }, 400);

    const now = Math.floor(Date.now() / 1000);
    const result = await env.DB.prepare(
      "UPDATE account_transactions SET type = ?, amount_cents = ?, category_id = ?, transaction_date = ?, note = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    )
      .bind(transaction.type, transaction.amountCents, transaction.categoryId, transaction.transactionDate, transaction.note, now, id, userId)
      .run();
    if (!result.meta.changes) return json({ error: "Transaction not found." }, 404);
    return refreshCookieSession(json({ id, ...transaction, updatedAt: now }), request);
  }

  if (transactionMatch && method === "DELETE") {
    const id = decodeURIComponent(transactionMatch[1]);
    const result = await env.DB.prepare("DELETE FROM account_transactions WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    if (!result.meta.changes) return json({ error: "Transaction not found." }, 404);
    return refreshCookieSession(json({ id, deleted: true }), request);
  }

  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request: Request, env: Environment): Promise<Response> {
    if (new URL(request.url).pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env);
      } catch (error) {
        console.error("Budget API request failed", {
          path: new URL(request.url).pathname,
          error: error instanceof Error ? error.message : String(error),
        });
        return json({ error: "The budget could not be loaded. Please try again." }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
