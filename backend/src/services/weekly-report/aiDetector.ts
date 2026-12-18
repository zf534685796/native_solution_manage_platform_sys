// AI 判定器
// 判定项目「是否包括灵基AI」，输出「是」/「否」
import type { ProgressParseResult, MatchResult } from '../../types.js';

/** AI 相关关键词 */
const AI_KEYWORDS = [
  '灵基', 'FDE', '智能体', 'Agent', 'AI', 'ai',
  '人工智能', '大模型', 'LLM', 'SKILL', 'Skill', 'skill',
  '苍穹', '智能', 'MaaS',
];

/** 明确否认 AI 的关键词 */
const AI_DENY_KEYWORDS = ['无AI相关需求', '无AI需求', '不涉及AI', '无AI'];

/**
 * 判定项目「是否包括灵基AI」。
 * 判定顺序：
 *   1. 进展说明中明确否认 AI/灵基需求 → 否
 *   2. 进展说明中出现灵基、FDE、智能体/Agent、AI 场景等表述 → 是
 *   3. 名单表为该客户配置了机构FDE或本部FDE → 是
 *   4. 否则 → 否
 */
export function detectAIInclusion(
  progress: ProgressParseResult,
  matchResult: MatchResult,
): string {
  const rawText = progress.rawText;

  // 1. 明确否认
  if (rawText) {
    for (const deny of AI_DENY_KEYWORDS) {
      if (rawText.includes(deny)) {
        return '否';
      }
    }
  }

  // 2. 进展说明中出现 AI 相关表述
  if (rawText) {
    for (const kw of AI_KEYWORDS) {
      if (rawText.includes(kw)) {
        return '是';
      }
    }
  }

  // 3. 名单表为该客户配置了机构FDE或本部FDE
  if (matchResult.matched && matchResult.customerRecord) {
    const { orgFde, hqFde } = matchResult.customerRecord;
    if ((orgFde && orgFde.trim()) || (hqFde && hqFde.trim())) {
      return '是';
    }
  }

  // 4. 否则
  return '否';
}
