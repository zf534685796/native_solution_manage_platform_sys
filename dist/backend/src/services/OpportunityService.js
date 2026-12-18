// OpportunityService — 商机数据服务
// 执行规则1筛选（集合A ∪ 集合B，去重）+ 规则2字段映射 + 规则3风险事项关联
import { ExcelReader } from '../readers/ExcelReader.js';
import { FolderScanner } from '../readers/FolderScanner.js';
import { WorkspaceMemberResolver } from '../readers/WorkspaceMemberResolver.js';
import { RiskItemService } from './RiskItemService.js';
import { StatsService } from './StatsService.js';
import { FIXED_MEMBERS } from '../config.js';
export class OpportunityService {
    excelReader;
    folderScanner;
    memberResolver;
    riskItemService;
    statsService;
    config;
    constructor(config) {
        this.config = config;
        this.excelReader = new ExcelReader();
        this.folderScanner = new FolderScanner();
        this.memberResolver = new WorkspaceMemberResolver(config);
        this.riskItemService = new RiskItemService();
        this.statsService = new StatsService();
    }
    /**
     * 规则1筛选 + 规则2字段映射 + 规则3风险事项关联。
     * @returns 商机列表（已去重，含风险事项）
     */
    async list() {
        // 读取 Excel 数据源（集合 A 的基础）
        const excelRows = await this.excelReader.read(this.config.excelPath);
        // 获取工作空间成员列表（不含固定三人）
        const workspaceMembers = await this.memberResolver.resolve();
        const memberSet = new Set([...FIXED_MEMBERS, ...workspaceMembers]);
        // --- 集合 A：Excel 中对接人命中成员列表的项目 ---
        const setA = excelRows.filter(row => this.matchesAnyMember(row, memberSet));
        // --- 集合 B：项目文件夹下的所有子目录 ---
        const folderProjects = await this.folderScanner.scan(this.config.projectFolderPath);
        // --- 去重：以 customerName + projectName 为唯一键 ---
        // Excel 数据优先；文件夹仅补充 Excel 中不存在的项目
        const mergedMap = new Map();
        // 先放入集合 A 的数据（Excel 来源，字段完整）
        for (const row of setA) {
            const key = `${row.customerName}\0${row.projectName}`;
            if (!mergedMap.has(key)) {
                mergedMap.set(key, this.mapExcelRowToItem(row));
            }
        }
        // 再补充集合 B 中不在 Excel 中的项目（字段为空）
        for (const fp of folderProjects) {
            // 在所有 Excel 行中查找是否有相同项目名称
            const excelMatch = excelRows.find(r => r.projectName === fp.projectName);
            if (excelMatch) {
                // Excel 中有此项目，确保已包含（可能不在集合 A 中，但属于集合 B）
                const key = `${excelMatch.customerName}\0${excelMatch.projectName}`;
                if (!mergedMap.has(key)) {
                    mergedMap.set(key, this.mapExcelRowToItem(excelMatch));
                }
            }
            else {
                // Excel 中无此项目，集合 B 独有，字段为空
                const key = `\0${fp.projectName}`;
                if (!mergedMap.has(key)) {
                    mergedMap.set(key, {
                        customerName: '',
                        projectName: fp.projectName,
                        budgetRange: '',
                        salesContact: '',
                        fdeContact: '',
                        hqFdeOwner: '',
                        status: '',
                        agentHighlights: '',
                        riskContent: '',
                    });
                }
            }
        }
        // --- 规则3：风险事项关联查询 ---
        const riskMap = this.riskItemService.getAll();
        const items = Array.from(mergedMap.values());
        for (const item of items) {
            const riskKey = `${item.customerName}\0${item.projectName}`;
            item.riskContent = riskMap.get(riskKey) ?? '';
        }
        // 按客户名称排序
        items.sort((a, b) => {
            const cmp = a.customerName.localeCompare(b.customerName, 'zh');
            if (cmp !== 0)
                return cmp;
            return a.projectName.localeCompare(b.projectName, 'zh');
        });
        return items;
    }
    /**
     * 状态分布统计数据（Tab 2）。
     */
    async getStatsByStatus() {
        const items = await this.list();
        return this.statsService.getStatsByStatus(items);
    }
    /**
     * Agent 场景统计数据（Tab 3，含相似名称合并）。
     */
    async getStatsByAgents() {
        const items = await this.list();
        return this.statsService.getStatsByAgents(items);
    }
    /**
     * 保存风险事项。
     * riskContent 长度校验在路由层完成。
     */
    async saveRisk(customerName, projectName, riskContent) {
        return this.riskItemService.upsert(customerName, projectName, riskContent);
    }
    /** 判断 Excel 行的对接人是否命中成员列表 */
    matchesAnyMember(row, memberSet) {
        const fields = [row.salesContact, row.fdeContact, row.hqFdeOwner];
        for (const field of fields) {
            const contacts = field.split(/[、,，;；\n\r\t|/]+/).map(s => s.trim()).filter(s => s);
            for (const contact of contacts) {
                if (memberSet.has(contact)) {
                    return true;
                }
            }
        }
        return false;
    }
    /** ExcelRow → OpportunityItem 映射（规则2字段映射） */
    mapExcelRowToItem(row) {
        return {
            customerName: row.customerName,
            projectName: row.projectName,
            budgetRange: row.budgetRange,
            salesContact: row.salesContact,
            fdeContact: row.fdeContact,
            hqFdeOwner: row.hqFdeOwner,
            status: row.status,
            agentHighlights: row.agentHighlights,
            riskContent: '', // 由规则3填充
        };
    }
}
//# sourceMappingURL=OpportunityService.js.map