// 数据库管理 — node:sqlite 连接、迁移执行
// 使用 Node 内置 SQLite（node:sqlite），无需原生模块编译
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, MIGRATIONS_DIR } from '../config.js';
let dbInstance = null;
/**
 * 初始化数据库连接并执行迁移。
 * - 自动创建 data/ 父目录
 * - 读取 migrations/ 下的 .sql 文件并执行
 */
export function initDatabase(dbPath) {
    ensureDir(path.dirname(dbPath));
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode = WAL');
    db.exec('PRAGMA foreign_keys = ON');
    runMigrations(db);
    dbInstance = db;
    return db;
}
/** 执行 migrations/ 目录下所有 .sql 文件 */
function runMigrations(db) {
    if (!fs.existsSync(MIGRATIONS_DIR)) {
        return;
    }
    const files = fs.readdirSync(MIGRATIONS_DIR)
        .filter(f => f.endsWith('.sql'))
        .sort();
    for (const file of files) {
        const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8');
        db.exec(sql);
    }
}
/** 获取已初始化的数据库实例 */
export function getDb() {
    if (!dbInstance) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return dbInstance;
}
/** 关闭数据库连接 */
export function closeDatabase() {
    if (dbInstance) {
        dbInstance.close();
        dbInstance = null;
    }
}
//# sourceMappingURL=database.js.map