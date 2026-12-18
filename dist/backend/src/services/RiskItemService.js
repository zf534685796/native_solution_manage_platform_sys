// RiskItemService — 基于 node:sqlite 的风险事项 CRUD
// 以 customer_name + project_name 为唯一键
import { getDb } from '../db/database.js';
export class RiskItemService {
    /**
     * 获取指定商机的风险事项内容。
     * 不存在时返回空字符串。
     */
    get(customerName, projectName) {
        const db = getDb();
        const stmt = db.prepare('SELECT risk_content FROM risk_items WHERE customer_name = ? AND project_name = ?');
        const row = stmt.get(customerName, projectName);
        return row ? row.risk_content : '';
    }
    /**
     * 保存（插入或更新）风险事项。
     * riskContent 长度校验在调用前完成。
     * @returns 保存后的 riskContent 和 updatedAt
     */
    upsert(customerName, projectName, riskContent) {
        const db = getDb();
        const updatedAt = new Date().toISOString();
        const stmt = db.prepare(`
      INSERT INTO risk_items (customer_name, project_name, risk_content, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(customer_name, project_name)
      DO UPDATE SET risk_content = excluded.risk_content, updated_at = excluded.updated_at
    `);
        stmt.run(customerName, projectName, riskContent, updatedAt);
        return { customerName, projectName, riskContent, updatedAt };
    }
    /** 获取所有风险事项（用于批量关联查询） */
    getAll() {
        const db = getDb();
        const stmt = db.prepare('SELECT customer_name, project_name, risk_content FROM risk_items');
        const rows = stmt.all();
        const map = new Map();
        for (const row of rows) {
            map.set(`${row.customer_name}\0${row.project_name}`, row.risk_content);
        }
        return map;
    }
}
//# sourceMappingURL=RiskItemService.js.map