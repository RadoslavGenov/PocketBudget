-- Replace warning-like colors in existing expense categories with warm amber.
UPDATE account_categories
SET color = CASE name
  WHEN 'Shopping' THEN '#D98D3B'
  WHEN 'Health' THEN '#E6B66F'
  ELSE '#EBA252'
END,
updated_at = unixepoch()
WHERE type = 'expense'
  AND lower(color) IN ('#be83a2', '#d87672', '#c65e55', '#d35d9b');
