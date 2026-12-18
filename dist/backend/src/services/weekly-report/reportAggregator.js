import { scanProjectDirectories } from './projectScanner.js';
import { parseProgress } from './progressParser.js';
import { parseCustomerList } from './customerListParser.js';
import { matchProjectToCustomer } from './projectMatcher.js';
import { detectAIInclusion } from './aiDetector.js';
/**
 * 按系统当前日期计算周一至周日。
 * 周一为一周首日。
 * 返回格式 YYYY-MM-DD。
 */
function getWeekRange() {
    const now = new Date();
    // getDay(): 0=周日, 1=周一, ..., 6=周六
    // 转换为以周一为首日：周一=0, 周二=1, ..., 周日=6
    const dayOfWeek = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek);
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const formatDate = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };
    return {
        start: formatDate(monday),
        end: formatDate(sunday),
    };
}
/**
 * 聚合生成完整周报数据。
 * 读取数据源，解析所有项目进展与客户名单，生成周报行项。
 */
export function aggregateReport(rootDir) {
    // 1. 扫描项目目录
    const projects = scanProjectDirectories(rootDir);
    // 2. 解析客户名单
    const customers = parseCustomerList(rootDir);
    // 3. 为每个项目生成行项
    const items = projects.map((project, index) => {
        // 解析进展说明
        const progress = parseProgress(project.dirPath);
        // 匹配客户
        const matchResult = matchProjectToCustomer(project, customers);
        // AI 判定
        const includesLingeeAI = detectAIInclusion(progress, matchResult);
        return {
            seq: index + 1,
            projectName: project.projectName,
            organization: matchResult.organization,
            includesLingeeAI,
            salesPerson: matchResult.salesPerson,
            fdeConsultants: matchResult.fdeConsultants,
            weeklyProgress: progress.weeklyProgress,
            riskFocus: progress.riskFocus,
            nextWeekPlan: progress.nextWeekPlan,
        };
    });
    return {
        weekRange: getWeekRange(),
        items,
        lastUpdated: new Date().toISOString(),
        dataStale: false,
    };
}
//# sourceMappingURL=reportAggregator.js.map