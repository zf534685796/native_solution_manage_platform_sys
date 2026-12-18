// StatsService — 状态分布统计、Agent 场景统计含相似名称合并
export class StatsService {
    /**
     * 按状态分组统计项目分布。
     * @param items 规则1筛选后的商机列表
     * @returns 状态分布列表，按 count 降序排列
     */
    getStatsByStatus(items) {
        const map = new Map();
        for (const item of items) {
            const status = item.status || '(未设置)';
            if (!map.has(status)) {
                map.set(status, []);
            }
            map.get(status).push({
                customerName: item.customerName,
                projectName: item.projectName,
            });
        }
        const distributions = [];
        for (const [status, projects] of map) {
            distributions.push({
                status,
                count: projects.length,
                projects,
            });
        }
        // 按 count 降序排列，相同 count 按状态名称排序
        distributions.sort((a, b) => {
            if (b.count !== a.count)
                return b.count - a.count;
            return a.status.localeCompare(b.status, 'zh');
        });
        return distributions;
    }
    /**
     * Agent 场景统计，含相似名称合并。
     * 步骤：拆分 → 清洗 → 后缀去除 → 精确匹配合并
     * @param items 规则1筛选后的商机列表
     * @returns Agent 统计列表，按 count 降序排列
     */
    getStatsByAgents(items) {
        // 步骤1: 拆分 — 按顿号、逗号、分号、换行等分隔符拆分
        const SPLIT_REGEX = /[、,，;；\n\r\t|/]+/;
        // 步骤3: 后缀去除 — 常见后缀变体
        const SUFFIXES = ['智能体', 'agent', '助手', 'bot', '机器人'];
        // key -> { displayName, count }
        const merged = new Map();
        for (const item of items) {
            const highlights = item.agentHighlights || '';
            if (!highlights.trim())
                continue;
            const names = highlights.split(SPLIT_REGEX);
            for (let rawName of names) {
                // 步骤2: 清洗 — 去除首尾空格，统一小写
                const cleaned = rawName.trim().toLowerCase();
                if (!cleaned)
                    continue;
                // 步骤3: 后缀去除
                let normalized = cleaned;
                for (const suffix of SUFFIXES) {
                    if (normalized.endsWith(suffix)) {
                        normalized = normalized.slice(0, -suffix.length);
                    }
                }
                normalized = normalized.trim();
                if (!normalized)
                    continue;
                // 步骤4: 精确匹配合并
                // 步骤5: 展示名称取首次出现的原始名称（trim 后，非小写化）
                const displayName = rawName.trim();
                if (merged.has(normalized)) {
                    const entry = merged.get(normalized);
                    entry.count++;
                    // 展示名称取首次出现的原始名称，不覆盖
                }
                else {
                    merged.set(normalized, { displayName, count: 1 });
                }
            }
        }
        const agents = [];
        for (const { displayName, count } of merged.values()) {
            agents.push({ agentName: displayName, count });
        }
        // 按 count 降序排列，相同 count 按名称排序
        agents.sort((a, b) => {
            if (b.count !== a.count)
                return b.count - a.count;
            return a.agentName.localeCompare(b.agentName, 'zh');
        });
        return agents;
    }
}
//# sourceMappingURL=StatsService.js.map