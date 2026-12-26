CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  color TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  category_id TEXT NOT NULL REFERENCES categories(id),
  transaction_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS transactions_date_idx
  ON transactions(transaction_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS transactions_category_idx
  ON transactions(category_id, transaction_date DESC);

INSERT OR IGNORE INTO categories (id, name, type, color, icon, sort_order) VALUES
  ('expense-food', 'Food & drink', 'expense', '#E9A15B', 'utensils', 1),
  ('expense-home', 'Home', 'expense', '#6FA58E', 'house', 2),
  ('expense-transport', 'Transport', 'expense', '#6E91C5', 'car', 3),
  ('expense-shopping', 'Shopping', 'expense', '#BE83A2', 'shopping-bag', 4),
  ('expense-health', 'Health', 'expense', '#D87672', 'heart-pulse', 5),
  ('expense-leisure', 'Leisure', 'expense', '#9B83C7', 'sparkles', 6),
  ('expense-bills', 'Bills', 'expense', '#7F91A5', 'receipt-text', 7),
  ('expense-other', 'Other', 'expense', '#8A9B91', 'circle-ellipsis', 8),
  ('income-salary', 'Salary', 'income', '#4E9B76', 'briefcase-business', 1),
  ('income-side-work', 'Side work', 'income', '#6495C2', 'monitor', 2),
  ('income-gift', 'Gift', 'income', '#C47EA1', 'gift', 3),
  ('income-investments', 'Investments', 'income', '#B28B4F', 'chart-no-axes-combined', 4),
  ('income-other', 'Other', 'income', '#8A9B91', 'circle-ellipsis', 5);
