CREATE TABLE IF NOT EXISTS risk_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  project_name TEXT NOT NULL,
  risk_content TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  UNIQUE(customer_name, project_name)
);

CREATE INDEX IF NOT EXISTS idx_risk_items_lookup
  ON risk_items (customer_name, project_name);
