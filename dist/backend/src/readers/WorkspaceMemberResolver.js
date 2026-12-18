// WorkspaceMemberResolver — 获取工作空间成员列表
// 支持两种来源：local（本地配置文件）、api（工作空间 API，预留）
// 获取失败时降级为空列表（固定三人由调用方附加）
import fs from 'node:fs';
export class WorkspaceMemberResolver {
    config;
    constructor(config) {
        this.config = config;
    }
    /**
     * 获取工作空间成员名称列表。
     * 不包含固定三人（张飞、李志强、齐欢欢），固定三人由调用方附加。
     * 获取失败时返回空列表。
     * @returns 成员名称列表
     */
    async resolve() {
        if (this.config.workspaceMemberSource === 'api') {
            // 预留：工作空间 API 集成
            // 当前未实现，降级为空列表
            return [];
        }
        // local 模式：从本地配置文件读取成员列表
        const configPath = this.config.workspaceMemberConfig;
        if (!configPath || !fs.existsSync(configPath)) {
            return [];
        }
        try {
            const content = fs.readFileSync(configPath, 'utf-8');
            const parsed = JSON.parse(content);
            if (Array.isArray(parsed.members)) {
                return parsed.members
                    .map((m) => String(m).trim())
                    .filter((m) => m.length > 0);
            }
            if (Array.isArray(parsed)) {
                return parsed
                    .map((m) => String(m).trim())
                    .filter((m) => m.length > 0);
            }
            return [];
        }
        catch {
            return [];
        }
    }
}
//# sourceMappingURL=WorkspaceMemberResolver.js.map