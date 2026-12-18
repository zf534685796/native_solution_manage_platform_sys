/**
 * Mock API — 在无后端时返回契约示例数据，用于组件渲染验证。
 */
import { MOCK_DELAY } from '../config';
import { mockOpportunities, mockStatusStats, mockAgentStats, } from '../mock';
function delay(data, ms = MOCK_DELAY) {
    return new Promise((resolve) => setTimeout(() => resolve(data), ms));
}
export function mockFetchOpportunities() {
    return delay(mockOpportunities);
}
export function mockUpdateRisk(payload) {
    return delay({
        customerName: payload.customerName,
        projectName: payload.projectName,
        riskContent: payload.riskContent,
        updatedAt: new Date().toISOString(),
    });
}
export function mockFetchStatusStats() {
    return delay(mockStatusStats);
}
export function mockFetchAgentStats() {
    return delay(mockAgentStats);
}
//# sourceMappingURL=mockApi.js.map