// 商机应用服务 — 规则 1 合并去重 + 规则 2 字段映射
// 以 technical-contract.md §3.1、§4.4 为准

import type { ExcelRow, FolderProject, MergedOpportunity } from '../types';
import { FIXED_MEMBERS } from '../readers/WorkspaceMemberResolver';

// 规则 1：集合 A（Excel 中对接人命中固定三人或工作空间成员）∪ 集合 B（项目文件夹子目录）
// 去重依据：customerName + projectName
// Excel 数据优先，集合 B 独有的项目保留空字段

export function mergeOpportunities(
  excelRows: ExcelRow[],
  folderProjects: FolderProject[],
  workspaceMembers: string[],
): MergedOpportunity[] {
  const members = new Set([...FIXED_MEMBERS, ...workspaceMembers]);

  // 集合 A：Excel 中对接人命中成员的行
  const setA: MergedOpportunity[] = [];
  for (const row of excelRows) {
    const contacts = [row.salesContact, row.fdeContact, row.hqFdeOwner];
    const hit = contacts.some((c) => {
      if (!c) return false;
      // 精确匹配或包含
      return members.has(c) || [...members].some((m) => c.includes(m));
    });

    if (hit) {
      setA.push({
        customerName: row.customerName,
        projectName: row.projectName,
        orgName: row.orgName || null,
        budgetRange: row.budgetRange,
        salesContact: row.salesContact,
        fdeContact: row.fdeContact,
        hqFdeOwner: row.hqFdeOwner,
        status: row.status,
        agentHighlights: row.agentHighlights,
      });
    }
  }

  // 集合 B：项目文件夹子目录名作为项目名称
  // 去掉前缀（有进展--/无进展--、三位序号、【】阶段描述）后的名称用于匹配客户名称
  const setBProjects: string[] = folderProjects.map((p) => p.projectName);

  // 去重键：customerName + projectName
  const seen = new Set<string>();
  const result: MergedOpportunity[] = [];

  // 先加入集合 A
  for (const item of setA) {
    const key = `${item.customerName}||${item.projectName}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  // 再加入集合 B 独有的项目（Excel 无对应行 → 空字段）
  for (const folderName of setBProjects) {
    // 提取项目名称：去掉前缀
    const cleanedName = cleanProjectName(folderName);
    // 尝试用清理后的名称匹配 Excel 的 customerName 或 projectName
    const matched = excelRows.find(
      (r) => r.customerName === cleanedName || r.projectName === cleanedName,
    );

    if (matched) {
      // 已在 Excel 中，检查是否已在集合 A
      const key = `${matched.customerName}||${matched.projectName}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push({
          customerName: matched.customerName,
          projectName: matched.projectName,
          orgName: matched.orgName || null,
          budgetRange: matched.budgetRange,
          salesContact: matched.salesContact,
          fdeContact: matched.fdeContact,
          hqFdeOwner: matched.hqFdeOwner,
          status: matched.status,
          agentHighlights: matched.agentHighlights,
        });
      }
    } else {
      // 集合 B 独有项目，字段为空
      const key = `||${cleanedName}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push({
          customerName: '',
          projectName: cleanedName,
          orgName: null,
          budgetRange: '',
          salesContact: '',
          fdeContact: '',
          hqFdeOwner: '',
          status: '',
          agentHighlights: '',
        });
      }
    }
  }

  return result;
}

// 清理项目文件夹名：去掉 有进展--/无进展-- 前缀、三位序号、【】阶段描述
export function cleanProjectName(folderName: string): string {
  let name = folderName;
  // 去掉 有进展-- / 无进展-- 前缀
  name = name.replace(/^(有进展|无进展)--/, '');
  // 去掉开头的三位序号（如 103、104）
  name = name.replace(/^\d{3}/, '');
  // 去掉【...】阶段描述（出现在开头或中间）
  name = name.replace(/【[^】]*】/g, '');
  // 去掉多余的 - 和空格
  name = name.replace(/^[\s\-]+/, '');
  return name.trim();
}
