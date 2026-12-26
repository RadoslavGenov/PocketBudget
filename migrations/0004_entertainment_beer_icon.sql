-- Ensure every existing account has the Entertainment expense category
-- and use the Beer icon for that category.
UPDATE account_categories
SET icon = 'beer', updated_at = unixepoch()
WHERE name = 'Entertainment'
  AND type = 'expense'
  AND icon != 'beer';

INSERT INTO account_categories (
  id,
  user_id,
  name,
  type,
  color,
  icon,
  sort_order,
  created_at,
  updated_at
)
SELECT
  lower(hex(randomblob(16))),
  users.id,
  'Entertainment',
  'expense',
  '#E9A15B',
  'beer',
  1,
  unixepoch(),
  unixepoch()
FROM app_users AS users
WHERE NOT EXISTS (
  SELECT 1
  FROM account_categories AS categories
  WHERE categories.user_id = users.id
    AND categories.name = 'Entertainment'
    AND categories.type = 'expense'
);
