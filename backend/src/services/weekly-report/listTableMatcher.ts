// 名单表匹配 — 周报按客户主体名称匹配名单表，取机构、销售人员、灵基FDE对接顾问
// 以 requirements.md §7.2 为准：机构按合并单元格向下继承（ExcelReader 取值已继承），
// 无记录时分别显示「未匹配」「未匹配」「未配置」

import type { ExcelRow } from '../../types';

export interface ListTableMatch {
  organization: string;
  salesPerson: string;
  fdeConsultants: string;
}

interface MatchEntry extends ListTableMatch {
  core: string;
}

// 通用后缀：按长度从长到短循环剥离，得到客户主体核心名
const GENERIC_SUFFIXES = [
  '股份有限公司',
  '有限责任公司',
  '集团有限公司',
  '有限公司',
  '集团',
  '控股',
  '投资',
  '股份',
  '公司',
  '实业',
];

// 归一化：去括号注释（含全角）与空白
export function normalizeCompanyName(name: string): string {
  return name
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[\s\u3000]+/g, '')
    .trim();
}

// 客户主体核心名：剥离「股份有限公司」「集团」「投资」等通用后缀
export function customerCore(name: string): string {
  let core = normalizeCompanyName(name);
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of GENERIC_SUFFIXES) {
      if (core.length > suffix.length && core.endsWith(suffix)) {
        core = core.slice(0, -suffix.length);
        changed = true;
        break;
      }
    }
  }
  return core;
}

// 从名单表行构建匹配器：项目名包含客户主体核心名即视为同一客户，多个命中取最长核心名
export function buildListTableMatcher(rows: ExcelRow[]): (projectName: string) => ListTableMatch | null {
  const entries: MatchEntry[] = [];
  for (const row of rows) {
    const core = customerCore(row.customerName);
    if (core.length < 2) continue;
    if (entries.some((e) => e.core === core)) continue;
    const fdeConsultants = [row.fdeContact, row.hqFdeOwner]
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .join('、');
    entries.push({
      core,
      organization: row.orgName || '未匹配',
      salesPerson: row.salesContact || '未匹配',
      fdeConsultants: fdeConsultants || '未配置',
    });
  }
  entries.sort((a, b) => b.core.length - a.core.length);

  return (projectName: string): ListTableMatch | null => {
    const target = normalizeCompanyName(projectName);
    const hit = entries.find((e) => target.includes(e.core));
    if (!hit) return null;
    return {
      organization: hit.organization,
      salesPerson: hit.salesPerson,
      fdeConsultants: hit.fdeConsultants,
    };
  };
}