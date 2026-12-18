/**
 * API 客户端 — 封装 technical-contract.md 第 1 节定义的 4 个端点。
 *
 * 所有方法返回 Promise；HTTP 非 2xx 时抛出包含 code 的 ApiError。
 * 数据流遵循契约第 4 节。
 */
/** 业务化错误 */
export class ApiError extends Error {
    code;
    status;
    constructor(code, message, status) {
        super(message);
        this.name = 'ApiError';
        this.code = code;
        this.status = status;
    }
}
/** 运行时 API base，开发态经 Vite 代理指向后端 */
const API_BASE = import.meta.env.VITE_API_BASE ?? '';
async function request(url, options) {
    const res = await fetch(`${API_BASE}${url}`, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    if (!res.ok) {
        let body;
        try {
            body = (await res.json());
        }
        catch {
            body = { code: 'INTERNAL_ERROR', message: res.statusText };
        }
        throw new ApiError(body.code, body.message ?? body.code, res.status);
    }
    return (await res.json());
}
/** GET /api/opportunities — Tab 1 表格数据 */
export function fetchOpportunities() {
    return request('/api/opportunities');
}
/** PUT /api/opportunities/risk — 风险事项保存 */
export function updateRisk(payload) {
    return request('/api/opportunities/risk', {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
}
/** GET /api/opportunities/stats/status — Tab 2 状态分布 */
export function fetchStatusStats() {
    return request('/api/opportunities/stats/status');
}
/** GET /api/opportunities/stats/agents — Tab 3 Agent 统计 */
export function fetchAgentStats() {
    return request('/api/opportunities/stats/agents');
}
//# sourceMappingURL=client.js.map