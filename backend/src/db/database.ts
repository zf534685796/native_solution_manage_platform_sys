// SQLite 连接与迁移执行
// 使用 node:sqlite 内置模块（DatabaseSync），无需编译原生依赖
// 通过 globalThis.require 兼容 CJS 生产构建；ESM 开发/测试环境用 createRequire 派生

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// CJS 环境有原生 require；ESM 环境用 createRequire 从仓库根派生
const localRequire =
  typeof globalThis.require !== 'undefined'
    ? globalThis.require
    : createRequire(pathToFileURL(resolve(process.cwd(), 'package.json')).href);

const { DatabaseSync } = localRequire('node:sqlite') as {
  DatabaseSync: new (path: string) => {
    exec: (sql: string) => void;
    prepare: (sql: string) => StatementSync;
    close: () => void;
  };
};

export interface StatementSync {
  get: (...params: unknown[]) => unknown;
  all: (...params: unknown[]) => unknown[];
  run: (...params: unknown[]) => unknown;
}

// migrations 在仓库根 migrations/ 目录
const migrationsDir = resolve(process.cwd(), 'migrations');

export class Database {
  private db: InstanceType<typeof DatabaseSync>;

  constructor(dbPath: string) {
    // 确保数据库目录存在
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL');
  }

  runMigrations(): void {
    const migrationFile = resolve(migrationsDir, '001_init_risk_items.sql');
    const sql = readFileSync(migrationFile, 'utf-8');
    this.db.exec(sql);
  }

  prepare(sql: string): StatementSync {
    return this.db.prepare(sql);
  }

  close(): void {
    this.db.close();
  }
}

let instance: Database | null = null;

export function initDatabase(dbPath: string): Database {
  if (instance) {
    instance.close();
  }
  instance = new Database(dbPath);
  instance.runMigrations();
  return instance;
}

export function getDatabase(): Database {
  if (!instance) {
    throw new Error('数据库未初始化，请先调用 initDatabase');
  }
  return instance;
}
