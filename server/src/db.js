// SQLite 连接与 Schema 初始化（Node 26 内置 node:sqlite）
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { config } from './config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(config.dbPath);
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

// 初始化团队成员
const insMember = db.prepare(
  'INSERT OR IGNORE INTO team_members (name, role, is_core) VALUES (?, ?, ?)'
);
import { TEAM_MEMBERS } from './config.js';
for (const m of TEAM_MEMBERS) insMember.run(m.name, m.role, m.is_core);

// 默认设置
db.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)').run(
  'last_opportunities_sync',
  ''
);
db.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)').run(
  'last_weekly_sync',
  ''
);

export function nowIso() {
  return new Date().toISOString();
}

export function setSetting(key, value) {
  db.prepare(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
  ).run(key, value);
}

export function getSetting(key) {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return row ? row.value : null;
}
