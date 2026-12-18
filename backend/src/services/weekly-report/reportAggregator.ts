// 周报聚合 — 扫描项目目录、解析进展、匹配客户名单、要点提炼
// 以 technical-contract.md §1.5、architecture-baseline.md §3.3、requirements.md §7 为准

import { readdirSync, statSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { WeeklyReportItem } from '../../types';
import { getWeekRange } from './cache';
import { cleanProjectName } from '../OpportunityService';
import { readExcel } from '../../readers/ExcelReader';
import { buildListTableMatcher } from './listTableMatcher';

export interface AggregatedReport {
  weekRange: { start: string; end: string };
  items: WeeklyReportItem[];
}

export async function aggregateWeeklyReport(dataSourceDir: string, excelPath: string): Promise<AggregatedReport> {
  const { start, end } = getWeekRange(new Date());

  // 读取名单表并构建匹配器（名单表不可读时抛错，由缓存保留上次成功数据）
  const matchListTable = buildListTableMatcher(await readExcel(excelPath));

  // 扫描项目子目录
  let entries: string[] = [];
  try {
    entries = readdirSync(dataSourceDir).filter((name) => {
      try {
        return statSync(resolve(dataSourceDir, name)).isDirectory();
      } catch {
        return false;
      }
    });
  } catch {
    throw new Error(`周报数据源目录不可读: ${dataSourceDir}`);
  }

  // 按目录名三位序号升序排序
  entries.sort((a, b) => {
    const seqA = a.match(/^\d{3}/)?.[0] || '';
    const seqB = b.match(/^\d{3}/)?.[0] || '';
    return seqA.localeCompare(seqB);
  });

  const items: WeeklyReportItem[] = [];
  let seq = 1;

  for (const folderName of entries) {
    const projectName = cleanProjectName(folderName);
    const progress = parseProjectProgress(resolve(dataSourceDir, folderName));
    const listMatch = matchListTable(projectName);

    items.push({
      seq: seq++,
      projectName,
      organization: listMatch?.organization ?? '未匹配',
      includesLingeeAI: detectLingeeAI(projectName, progress) ? '是' : '否',
      salesPerson: listMatch?.salesPerson ?? '未匹配',
      fdeConsultants: listMatch?.fdeConsultants ?? '未配置',
      weeklyProgress: progress.weeklyProgress || '本周未提交进展',
      riskFocus: progress.riskFocus || '未提及',
      nextWeekPlan: progress.nextWeekPlan || '下周暂无明确计划',
    });
  }

  return { weekRange: { start, end }, items };
}

interface ParsedProgress {
  weeklyProgress: string;
  riskFocus: string;
  nextWeekPlan: string;
}

// 解析项目进展文档
function parseProjectProgress(dirPath: string): ParsedProgress {
  const result: ParsedProgress = {
    weeklyProgress: '',
    riskFocus: '',
    nextWeekPlan: '',
  };

  // 查找进展文档（.md 或 .txt）
  let files: string[] = [];
  try {
    files = readdirSync(dirPath).filter((f) => f.endsWith('.md') || f.endsWith('.txt'));
  } catch {
    return result;
  }

  // 取第一个文档
  if (files.length === 0) return result;

  let content = '';
  try {
    content = readFileSync(resolve(dirPath, files[0]), 'utf-8');
  } catch {
    return result;
  }

  // 提取「本周」块
  const weeklyMatch = content.match(/本周[\s\S]*?(?=下周|$)/i);
  if (weeklyMatch) {
    result.weeklyProgress = extractKeyPoints(weeklyMatch[0], 100);
    // 从本周块中识别风险
    const riskKeywords = ['风险', '问题', '困难', '障碍', '阻塞'];
    for (const kw of riskKeywords) {
      const riskLine = weeklyMatch[0].split('\n').find((l) => l.includes(kw));
      if (riskLine) {
        result.riskFocus = riskLine.replace(/^[\s\d、\-•*]+/, '').trim();
        break;
      }
    }
  }

  // 提取「下周」块
  const nextWeekMatch = content.match(/下周[\s\S]*?(?=本周|$)/i);
  if (nextWeekMatch) {
    result.nextWeekPlan = extractPlanItems(nextWeekMatch[0]);
    // 也从下周块识别风险
    if (!result.riskFocus) {
      const riskKeywords = ['风险', '问题', '困难', '障碍', '阻塞'];
      for (const kw of riskKeywords) {
        const riskLine = nextWeekMatch[0].split('\n').find((l) => l.includes(kw));
        if (riskLine) {
          result.riskFocus = riskLine.replace(/^[\s\d、\-•*]+/, '').trim();
          break;
        }
      }
    }
  }

  return result;
}

// 提炼要点：取前 1-3 个条目，合计不超过 maxChars 字
function extractKeyPoints(text: string, maxChars: number): string {
  const lines = text.split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.match(/^本周/) && !l.match(/^#/));

  // 取前 3 条
  const points = lines.slice(0, 3);
  let result = points.join('；');
  if (result.length > maxChars) {
    result = result.slice(0, maxChars) + '…';
  }
  return result || '';
}

function extractPlanItems(text: string): string {
  const lines = text.split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.match(/^下周/) && !l.match(/^#/));

  if (lines.length === 0) return '下周暂无明确计划';
  return lines.join('；');
}

// 检测是否包含灵基AI
function detectLingeeAI(projectName: string, progress: ParsedProgress): boolean {
  const keywords = ['灵基', 'AI', 'ai', '智能体', 'Agent'];
  const text = projectName + ' ' + progress.weeklyProgress + ' ' + progress.nextWeekPlan;
  return keywords.some((kw) => text.includes(kw));
}
