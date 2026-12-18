// 统计服务 — 状态分布与 Agent 名称合并统计
// 以 technical-contract.md §4.5 为准

import type { MergedOpportunity, StatusDistribution, AgentStat } from '../types';

// Agent 名称合并：去首尾空白 → 统一大小写 → 去除后缀 → 精确匹配合并
// 合并后展示名取首次出现的原始名（去后缀形式）
const AGENT_SUFFIXES = ['智能体', 'Agent', 'agent', '助手', '场景'];

function normalizeAgentName(raw: string): string {
  let name = raw.trim();
  if (!name) return '';
  // 统一大小写（小写用于合并键）
  const key = name.toLowerCase();
  // 去除后缀（循环去除可能连续的后缀）
  let displayName = name;
  for (const suffix of AGENT_SUFFIXES) {
    while (displayName.endsWith(suffix) && displayName.length > suffix.length) {
      displayName = displayName.slice(0, -suffix.length).trim();
    }
  }
  // 如果去后缀后为空，保留原名
  if (!displayName) displayName = name;
  return displayName;
}

export function statusDistribution(items: MergedOpportunity[]): StatusDistribution[] {
  const groups = new Map<string, { customerName: string; projectName: string }[]>();

  for (const item of items) {
    const status = item.status || '未标注状态';
    if (!groups.has(status)) {
      groups.set(status, []);
    }
    groups.get(status)!.push({
      customerName: item.customerName,
      projectName: item.projectName,
    });
  }

  const result: StatusDistribution[] = [];
  for (const [status, projects] of groups) {
    result.push({ status, count: projects.length, projects });
  }

  // 按状态名排序（稳定输出）
  result.sort((a, b) => a.status.localeCompare(b.status, 'zh-CN'));
  return result;
}

export function agentStats(items: MergedOpportunity[]): AgentStat[] {
  // key（小写去后缀）→ { displayName, count, seenProjects }
  const map = new Map<string, { displayName: string; count: number; seenProjects: Set<string> }>();

  for (const item of items) {
    const raw = item.agentHighlights || '';
    if (!raw.trim()) continue;

    // 拆分名称：按常见分隔符
    const names = raw.split(/[,，;；、\s\/]+/).filter((n) => n.trim());

    for (const n of names) {
      const display = normalizeAgentName(n);
      if (!display) continue;
      const key = display.toLowerCase();

      // 同一商机内重复出现同一名称只计一次
      const projectKey = `${item.customerName}||${item.projectName}`;
      if (!map.has(key)) {
        map.set(key, { displayName: display, count: 0, seenProjects: new Set() });
      }
      const entry = map.get(key)!;
      if (!entry.seenProjects.has(projectKey)) {
        entry.seenProjects.add(projectKey);
        entry.count++;
      }
    }
  }

  const result: AgentStat[] = [];
  for (const { displayName, count } of map.values()) {
    result.push({ agentName: displayName, count });
  }

  // 排序：count 降序，相同次数按名称升序
  result.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.agentName.localeCompare(b.agentName, 'zh-CN');
  });

  return result;
}
