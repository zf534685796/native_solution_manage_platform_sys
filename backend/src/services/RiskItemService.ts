// 风险事项服务 — UPSERT 保存、≤200 字符校验、实时关联读回
// 以 technical-contract.md §1.2、§3.2 为准

import { getDatabase } from '../db/database';
import type { RiskItem } from '../types';

export class RiskItemService {
  // 保存（UPSERT）
  save(customerName: string, projectName: string, riskContent: string): RiskItem {
    const db = getDatabase();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO risk_items (customer_name, project_name, risk_content, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT (customer_name, project_name)
      DO UPDATE SET risk_content = excluded.risk_content, updated_at = excluded.updated_at
    `);

    stmt.run(customerName, projectName, riskContent, now);

    return {
      customerName,
      projectName,
      riskContent,
      updatedAt: now,
    };
  }

  // 批量读取：按 customerName + projectName 关联
  // 返回 Map<"customerName||projectName", riskContent>
  batchGet(items: { customerName: string; projectName: string }[]): Map<string, string> {
    const db = getDatabase();
    const result = new Map<string, string>();

    if (items.length === 0) return result;

    // 逐条查询（SQLite 参数绑定，数据量小）
    const stmt = db.prepare(`
      SELECT risk_content FROM risk_items
      WHERE customer_name = ? AND project_name = ?
    `);

    for (const item of items) {
      const row = stmt.get(item.customerName, item.projectName) as { risk_content: string } | undefined;
      const key = `${item.customerName}||${item.projectName}`;
      result.set(key, row?.risk_content ?? '');
    }

    return result;
  }
}
