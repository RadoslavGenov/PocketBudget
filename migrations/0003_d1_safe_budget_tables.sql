-- D1 rejects the long GLOB pattern used by the initial category table.
-- Keep the original tables untouched and put new budget data in D1-safe tables.
CREATE TABLE IF NOT EXISTS account_categories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  color TEXT NOT NULL CHECK (length(color) = 7 AND substr(color, 1, 1) = '#'),
  icon TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (id, user_id),
  UNIQUE (user_id, name, type)
);

CREATE TABLE IF NOT EXISTS account_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  category_id TEXT NOT NULL,
  transaction_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (category_id, user_id) REFERENCES account_categories(id, user_id)
);

CREATE INDEX IF NOT EXISTS account_transactions_user_date_idx
  ON account_transactions(user_id, transaction_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS account_transactions_user_category_idx
  ON account_transactions(user_id, category_id, transaction_date DESC);
