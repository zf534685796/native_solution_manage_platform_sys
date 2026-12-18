CREATE TABLE IF NOT EXISTS risk_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL DEFAULT '',
  project_name  TEXT NOT NULL,
  risk_content  TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL,
  UNIQUE (customer_name, project_name)
);
