// ExcelReader — 使用 exceljs 解析《FDE客户名单盘点.xlsx》
// 按中文列名匹配，兼容真实文件的列名变体与富文本表头
import ExcelJS from 'exceljs';
/**
 * 列别名表 — 每个业务字段按优先级列出可识别的表头名称。
 * 真实《FDE客户名单盘点.xlsx》使用「销售 / 机构FDE / 本部FDE / 灵基合同金额」等表头，
 * 与需求文档中的别名并存，保证两类文件都能正确映射。
 */
const COLUMN_ALIASES = {
    customerName: ['客户名称'],
    projectName: ['项目名称'],
    budgetRange: ['预算金额范围', '灵基合同金额', '灵基产品金额'],
    salesContact: ['机构销售对接人', '销售'],
    fdeContact: ['机构FDE对接人', '机构FDE'],
    hqFdeOwner: ['总部FDE负责人', '本部FDE', '组织负责'],
    status: ['状态', '当前状态'],
    agentHighlights: ['亮点/智能体', '亮点'],
};
/** 归一化表头：去除所有空白字符（含换行、全角空格） */
function normalizeHeader(raw) {
    return raw.replace(/[\s\u3000]+/g, '');
}
/** 读取单元格文本，正确处理富文本、公式结果等非标量值 */
function cellText(cell) {
    const value = cell.value;
    if (value == null)
        return '';
    if (typeof value === 'object') {
        // exceljs 的 cell.text 会拼接富文本片段；公式单元格取结果
        const text = cell.text;
        return text == null ? '' : String(text).trim();
    }
    return String(value).trim();
}
export class ExcelReader {
    /**
     * 读取 Excel 文件并解析为结构化行数据数组。
     * @param excelPath Excel 文件绝对路径
     * @returns 解析后的行数据数组
     * @throws 文件不存在或读取失败时抛出 Error
     */
    async read(excelPath) {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(excelPath);
        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
            return [];
        }
        // 第一行为标题行，建立列名→列索引映射
        // 同一字段命中多列时，按别名清单顺序取优先级最高的列（如「灵基合同金额」优先于「灵基产品金额」）
        const headerRow = worksheet.getRow(1);
        const colIndexMap = {};
        const bestMatch = new Map();
        headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
            const title = normalizeHeader(cellText(cell));
            if (!title)
                return;
            for (const [prop, aliases] of Object.entries(COLUMN_ALIASES)) {
                const rank = aliases.findIndex(alias => {
                    const normAlias = normalizeHeader(alias);
                    return title === normAlias || title.startsWith(normAlias);
                });
                if (rank === -1)
                    continue;
                const current = bestMatch.get(prop);
                if (current && current.rank <= rank) {
                    continue;
                }
                if (current) {
                    delete colIndexMap[current.colNumber];
                }
                bestMatch.set(prop, { colNumber, rank });
                colIndexMap[colNumber] = prop;
                break;
            }
        });
        const matchedProps = new Set(bestMatch.keys());
        // 真实数据源无独立「项目名称」列时，以客户名称作为项目标识
        const hasProjectNameColumn = matchedProps.has('projectName');
        const rows = [];
        // 从第二行开始读取数据
        for (let rowNum = 2; rowNum <= worksheet.rowCount; rowNum++) {
            const row = worksheet.getRow(rowNum);
            const rowData = {
                customerName: '',
                projectName: '',
                budgetRange: '',
                salesContact: '',
                fdeContact: '',
                hqFdeOwner: '',
                status: '',
                agentHighlights: '',
            };
            let hasData = false;
            row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
                const prop = colIndexMap[colNumber];
                if (prop) {
                    rowData[prop] = cellText(cell);
                    if (rowData[prop])
                        hasData = true;
                }
            });
            if (!hasData) {
                continue;
            }
            if (!hasProjectNameColumn && !rowData.projectName) {
                rowData.projectName = rowData.customerName;
            }
            rows.push(rowData);
        }
        return rows;
    }
}
//# sourceMappingURL=ExcelReader.js.map