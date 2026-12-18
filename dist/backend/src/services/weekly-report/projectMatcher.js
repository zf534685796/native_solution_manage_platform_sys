/** 地理/通用前缀词（不作匹配关键词） */
const GENERIC_PREFIXES = [
    '上海', '中国', '重庆', '广东', '深圳', '沈阳',
    '北京', '杭州', '南京', '成都', '武汉', '广州',
];
/** 通用业务后缀词（移除后再提取核心词） */
const COMMON_SUFFIXES = [
    '灵基AI项目', '灵基项目', '灵基Build',
    'AI平台底座项目', 'AI原生转型合作项目',
    '管理报表分析AI智能体项目',
    '信创项目', '项目', '平台', '系统', '厂商', '合作',
];
/**
 * 从项目名称中提取实体核心关键词。
 * 1. 移除通用后缀词
 * 2. 移除地理/通用前缀词
 * 3. 返回可用于匹配的关键词列表
 */
function extractEntityKeywords(projectName) {
    let cleaned = projectName;
    // 移除后缀
    for (const suffix of COMMON_SUFFIXES) {
        if (cleaned.endsWith(suffix)) {
            cleaned = cleaned.substring(0, cleaned.length - suffix.length);
            break;
        }
    }
    cleaned = cleaned.trim();
    const keywords = [];
    // 保留移除地理前缀前的关键词（处理"沈阳水务"等实体名含地名的场景）
    if (cleaned.length >= 4) {
        keywords.push(cleaned.substring(0, 4));
    }
    // 移除地理前缀后再提取
    let stripped = cleaned;
    for (const prefix of GENERIC_PREFIXES) {
        if (stripped.startsWith(prefix)) {
            stripped = stripped.substring(prefix.length);
            break;
        }
    }
    stripped = stripped.trim();
    // 核心实体词（移除地理前缀后）
    if (stripped.length >= 2) {
        keywords.push(stripped);
    }
    // 4字关键词
    if (stripped.length >= 4) {
        keywords.push(stripped.substring(0, 4));
    }
    // 3字关键词
    if (stripped.length >= 3) {
        keywords.push(stripped.substring(0, 3));
    }
    // 2字关键词
    if (stripped.length >= 2) {
        keywords.push(stripped.substring(0, 2));
    }
    return keywords;
}
/**
 * 检查项目名称是否与客户名称匹配。
 * 按客户主体名称识别匹配，非字符串完全相等。
 *
 * 匹配规则：
 * - 直接包含（完整名称）
 * - 核心实体词（3字以上）在客户名中出现
 * - 2字核心词仅在客户名以该词开头时匹配（避免"上海""中国"等泛词误匹配）
 */
function isMatch(projectName, customerName) {
    // 直接包含
    if (projectName.includes(customerName) || customerName.includes(projectName)) {
        return true;
    }
    const keywords = extractEntityKeywords(projectName);
    for (const kw of keywords) {
        if (kw.length < 2)
            continue;
        if (kw.length >= 3) {
            // 3字以上关键词：客户名中包含即可
            if (customerName.includes(kw)) {
                return true;
            }
        }
        else if (kw.length === 2) {
            // 2字关键词：仅当客户名以该词开头时匹配
            // 避免"上海""中国"等地理泛词误匹配
            if (customerName.startsWith(kw)) {
                return true;
            }
        }
    }
    return false;
}
/**
 * 将项目与客户名单表记录匹配。
 */
export function matchProjectToCustomer(project, customers) {
    for (const customer of customers) {
        if (isMatch(project.projectName, customer.customerName)) {
            // 合并机构FDE与本部FDE
            const fdeParts = [];
            if (customer.orgFde) {
                const orgFdeList = customer.orgFde
                    .split(/[、,，/\s]+/)
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0);
                fdeParts.push(...orgFdeList);
            }
            if (customer.hqFde) {
                const hqFdeList = customer.hqFde
                    .split(/[、,，/\s]+/)
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0);
                fdeParts.push(...hqFdeList);
            }
            const uniqueFdes = [...new Set(fdeParts)];
            const fdeConsultants = uniqueFdes.length > 0 ? uniqueFdes.join('、') : '未配置';
            return {
                organization: customer.organization || '未匹配',
                salesPerson: customer.sales || '未匹配',
                fdeConsultants,
                matched: true,
                customerRecord: customer,
            };
        }
    }
    return {
        organization: '未匹配',
        salesPerson: '未匹配',
        fdeConsultants: '未配置',
        matched: false,
        customerRecord: null,
    };
}
//# sourceMappingURL=projectMatcher.js.map