// Excel 读取 — 列映射（含「机构」精确匹配）
// 列别名表以 technical-contract.md §4.1 为准

import ExcelJS from 'exceljs';
import type { ExcelRow } from '../types';

// 字段 → 别名列表（按优先级）。机构仅精确匹配。
const COLUMN_ALIASES: Record<string, string[]> = {
  customerName: ['客户名称'],
  projectName: ['项目名称'],
  orgName: ['机构'], // 仅精确匹配
  budgetRange: ['灵基合同金额', '灵基产品金额', '预算金额范围'],
  salesContact: ['销售', '机构销售对接人'],
  fdeContact: ['机构FDE', '机构FDE对接人'],
  hqFdeOwner: ['本部FDE', '总部FDE负责人', '组织负责'],
  status: ['状态', '当前状态'],
  agentHighlights: ['亮点/智能体', '亮点'],
};

// 表头归一化：去除全部空白（含全角空格与换行）
function normalizeHeader(text: string): string {
  return text.replace(/[\s\u3000\r\n]+/g, '').trim();
}

// 单元格取 text，兼容富文本与公式结果
function getCellText(cell: ExcelJS.Cell): string {
  if (cell === null || cell === undefined) return '';
  // formula 结果已在 cell.value 中
  const v = cell.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return String(v);
  // 富文本（对象数组）
  if (typeof v === 'object') {
    if (Array.isArray(v)) {
      // richText array
      if (v.length > 0 && typeof v[0] === 'object' && 'richText' in v[0]) {
        const rt = (v[0] as unknown as { richText?: { text?: string }[] }).richText;
        return rt?.map((r) => r.text || '').join('') || '';
      }
      // 可能是 { richText: [...] } 的数组
      return v.map((item: unknown) => {
        if (typeof item === 'string') return item;
        if (typeof item === 'object' && item !== null && 'text' in item) {
          return (item as { text: string }).text || '';
        }
        return '';
      }).join('');
    }
    if ('richText' in v) {
      const rt = (v as unknown as { richText?: { text?: string }[] }).richText;
      return rt?.map((r) => r.text || '').join('') || '';
    }
    if ('result' in v) {
      // 公式结果
      const result = (v as { result: unknown }).result;
      if (result === null || result === undefined) return '';
      return String(result);
    }
    if ('text' in v) {
      return (v as { text: string }).text || '';
    }
  }
  return String(v);
}

// 构建表头映射：归一化后的表头 → 字段名
// 机构仅精确匹配，其他字段先精确再前缀
function buildHeaderMap(headers: string[]): Record<string, string> {
  const normalized = headers.map(normalizeHeader);
  const map: Record<string, string> = {};

  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    if (field === 'orgName') {
      // 仅精确匹配
      for (let i = 0; i < normalized.length; i++) {
        if (normalized[i] === '机构' && !map[normalized[i]]) {
          map[normalized[i]] = field;
          break;
        }
      }
    } else {
      // 先精确匹配
      for (const alias of aliases) {
        const normAlias = normalizeHeader(alias);
        for (let i = 0; i < normalized.length; i++) {
          if (normalized[i] === normAlias && !map[normalized[i]]) {
            map[normalized[i]] = field;
            break;
          }
        }
        if (Object.values(map).includes(field)) break;
      }
      // 再前缀匹配（仅未命中时）
      if (!Object.values(map).includes(field)) {
        for (const alias of aliases) {
          const normAlias = normalizeHeader(alias);
          for (let i = 0; i < normalized.length; i++) {
            if (normalized[i].startsWith(normAlias) && !map[normalized[i]]) {
              map[normalized[i]] = field;
              break;
            }
          }
          if (Object.values(map).includes(field)) break;
        }
      }
    }
  }

  return map;
}

export async function readExcel(excelPath: string): Promise<ExcelRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(excelPath);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error(`工作簿中没有工作表: ${excelPath}`);
  }

  // 读取表头行（第一行）
  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headers[colNumber - 1] = getCellText(cell);
  });

  const headerMap = buildHeaderMap(headers);
  const rows: ExcelRow[] = [];

  // 从第二行开始读取数据
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const cellValues: Record<number, string> = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cellValues[colNumber - 1] = getCellText(cell);
    });

    // 按表头映射提取字段
    const getValue = (field: string): string => {
      for (let i = 0; i < headers.length; i++) {
        const normHeader = normalizeHeader(headers[i] || '');
        if (headerMap[normHeader] === field) {
          return (cellValues[i] || '').trim();
        }
      }
      return '';
    };

    const customerName = getValue('customerName');
    const projectName = getValue('projectName');

    // 空行跳过（客户名称和项目名称都为空）
    if (!customerName && !projectName) continue;

    rows.push({
      customerName,
      projectName: projectName || customerName, // 无项目名称列时取客户名称
      orgName: getValue('orgName'),
      budgetRange: getValue('budgetRange'),
      salesContact: getValue('salesContact'),
      fdeContact: getValue('fdeContact'),
      hqFdeOwner: getValue('hqFdeOwner'),
      status: getValue('status'),
      agentHighlights: getValue('agentHighlights'),
    });
  }

  return rows;
}
