// 读取《FDE客户名单盘点.xlsx》并前向填充合并单元格列
import * as XLSX from 'xlsx';
import { join } from 'node:path';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { config, TEAM_MEMBER_NAMES } from '../config.js';
import { splitAndNormalizeScenarios } from './scenarioNormalizer.js';

const HEADERS = [
  '序号', '机构', '类型', '数量', 'FDE组织', '组织负责',
  '客户名称', '亮点/智能体', '销售', '灵基产品金额', '灵基合同金额',
  '机构FDE', '本部FDE', '状态', '渠道',
];

export function readExcelRows() {
  const file = join(config.sourceDir, config.excelFile);
  if (!existsSync(file)) {
    return { file, mtime: null, rows: [], error: 'EXCEL_NOT_FOUND' };
  }
  const wb = XLSX.read(readFileSync(file), { type: 'buffer', cellDates: false });
  const ws = wb.Sheets[config.excelSheet];
  const mtime = statSync(file).mtime.toISOString();
  if (!ws) {
    return { file, mtime, rows: [], error: 'SHEET_NOT_FOUND' };
  }
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  // 第 1 行为表头（含换行），取前 15 列
  const records = [];
  // 前向填充列：机构(1) 类型(2) 数量(3) FDE组织(4) 组织负责(5)
  const ff = { 1: '', 2: '', 3: '', 4: '', 5: '' };
  for (let i = 1; i < raw.length; i++) {
    const r = raw[i] || [];
    const vals = [];
    for (let c = 0; c < 15; c++) {
      let v = r[c];
      if (v === undefined || v === null || v === '') {
        if (c >= 1 && c <= 5) v = ff[c];
      } else {
        if (c >= 1 && c <= 5) ff[c] = v;
      }
      vals.push(String(v ?? '').trim());
    }
    if (!vals.some((v) => v)) continue;
    const rec = {};
    HEADERS.forEach((h, idx) => (rec[h] = vals[idx]));
    rec._row = i + 1;
    records.push(rec);
  }
  return { file, mtime, rows: records, error: null };
}

// 筛选本空间成员相关行
export function filterTeamRows(rows) {
  return rows.filter((r) => {
    const blob = `${r['机构FDE'] || ''}|${r['本部FDE'] || ''}|${r['销售'] || ''}|${r['组织负责'] || ''}`;
    return TEAM_MEMBER_NAMES.some((n) => blob.includes(n));
  });
}

// Excel 行 → 商机候选对象
export function excelRowToOpportunity(r, file, mtime) {
  const customer = r['客户名称'] || '';
  const scenarios = splitAndNormalizeScenarios(r['亮点/智能体'] || '');
  return {
    source: 'excel',
    customer_name: customer,
    org_name: r['机构'] || '',
    project_name: '',
    budget_range: r['灵基合同金额'] || '',
    sales_contact: r['销售'] || '',
    branch_fde_contact: r['机构FDE'] || '',
    hq_fde_owner: r['本部FDE'] || '',
    excel_status: r['状态'] || '',
    current_status: r['状态'] || '',
    stage: '',
    ai_scenario_raw: r['亮点/智能体'] || '',
    scenarios,
    source_file: file,
    source_excel_row: r._row,
    source_mtime: mtime,
  };
}
