// 客户名单解析器
// 解析 FDE客户名单盘点.xlsx，处理合并单元格继承
import { readFileSync, existsSync } from 'node:fs';
import * as XLSX from 'xlsx';
import path from 'node:path';
import type { CustomerRecord } from '../../types.js';

/**
 * 解析 FDE客户名单盘点.xlsx。
 * - 处理「机构」列合并单元格向下继承
 * - 提取客户名称、机构、销售、机构FDE、本部FDE
 *
 * 表头字段：序号、机构、类型、数量、FDE组织、组织负责、客户名称、
 *           亮点/智能体、销售、灵基产品金额、灵基合同金额、机构FDE、本部FDE、状态、渠道
 */
export function parseCustomerList(rootDir: string): CustomerRecord[] {
  const xlsxPath = path.join(rootDir, 'FDE客户名单盘点.xlsx');
  if (!existsSync(xlsxPath)) {
    return [];
  }

  let workbook: XLSX.WorkBook;
  try {
    const buf = readFileSync(xlsxPath);
    workbook = XLSX.read(buf, { type: 'buffer', cellDates: true });
  } catch {
    return [];
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];

  // 读取为行数组，header 行从第 1 行开始
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (rows.length < 2) return [];

  // 识别表头列索引
  const header = rows[0] as string[];
  const colMap = mapColumns(header);

  if (colMap.customerName < 0) return [];

  const records: CustomerRecord[] = [];
  let lastOrg = '';

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] as string[];
    if (!row) continue;

    // 机构合并单元格继承：空值时继承上一个非空值
    const orgVal = String(row[colMap.organization] ?? '').trim();
    if (orgVal) {
      lastOrg = orgVal;
    }

    const customerName = String(row[colMap.customerName] ?? '').trim();
    if (!customerName) continue;

    const sales = String(row[colMap.sales] ?? '').trim();
    const orgFde = String(row[colMap.orgFde] ?? '').trim();
    const hqFde = String(row[colMap.hqFde] ?? '').trim();

    records.push({
      customerName,
      organization: lastOrg,
      sales,
      orgFde,
      hqFde,
    });
  }

  return records;
}

/** 列映射 */
interface ColumnMap {
  organization: number;
  customerName: number;
  sales: number;
  orgFde: number;
  hqFde: number;
}

/**
 * 从表头行识别列索引。
 */
function mapColumns(header: string[]): ColumnMap {
  const find = (keywords: string[]): number => {
    for (let i = 0; i < header.length; i++) {
      const h = String(header[i] ?? '').trim();
      if (keywords.some((kw) => h === kw || h.includes(kw))) {
        return i;
      }
    }
    return -1;
  };

  return {
    organization: find(['机构']),
    customerName: find(['客户名称', '客户名']),
    sales: find(['销售']),
    orgFde: find(['机构FDE', '机构FDE对接']),
    hqFde: find(['本部FDE', '本部FDE对接']),
  };
}
