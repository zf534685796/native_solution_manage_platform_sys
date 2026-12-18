// 进展文本解析器
// 在项目文件夹第一层定位进展说明 .txt，解析「本周」「下周」块
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
/** 无进展默认文案 */
const NO_PROGRESS_TEXT = '本周未提交进展';
const NO_RISK_TEXT = '未提及';
const NO_PLAN_TEXT = '下周暂无明确计划';
/** 风险识别关键词（精确匹配） */
const RISK_KEYWORDS = [
    '等待', '待反馈', '反馈结果', '待定', '未定',
    '概率', '成功概率',
    '时间受限', '才有时间',
    '待确认', '不确定',
];
/** 风险识别短语（需完整出现才判定为风险） */
const RISK_PHRASES = [
    '立项未定', '立项待定', '预算未定', '预算待定',
    '推动立项', '推动客户立项', '客户立项',
];
/**
 * 在项目文件夹第一层定位进展说明文件。
 * 优先级：
 *   1. 文件名包含「进展情况」的 .txt（多个取最近修改）
 *   2. 第一层同时包含「本周」与「下周」的 .txt
 *   3. 无则视为未提交
 */
function locateProgressFile(dirPath) {
    let txtFiles = [];
    try {
        const entries = readdirSync(dirPath);
        for (const name of entries) {
            const fullPath = path.join(dirPath, name);
            try {
                const stat = statSync(fullPath);
                if (!stat.isFile())
                    continue;
                if (!name.toLowerCase().endsWith('.txt'))
                    continue;
                txtFiles.push({ name, fullPath, mtime: stat.mtimeMs });
            }
            catch {
                continue;
            }
        }
    }
    catch {
        return null;
    }
    if (txtFiles.length === 0)
        return null;
    // 优先级 1：文件名包含「进展情况」
    const progressFiles = txtFiles
        .filter((f) => f.name.includes('进展情况'))
        .sort((a, b) => b.mtime - a.mtime);
    if (progressFiles.length > 0) {
        return progressFiles[0].fullPath;
    }
    // 优先级 2：同时包含「本周」与「下周」
    for (const f of txtFiles.sort((a, b) => b.mtime - a.mtime)) {
        try {
            const content = readFileSync(f.fullPath, 'utf-8');
            if (content.includes('本周') && content.includes('下周')) {
                return f.fullPath;
            }
        }
        catch {
            continue;
        }
    }
    return null;
}
/**
 * 读取文件内容并返回 UTF-8 文本。
 */
function readFileText(filePath) {
    try {
        return readFileSync(filePath, 'utf-8');
    }
    catch {
        return '';
    }
}
/**
 * 提取编号条目（如 "1、..." "2、..."）。
 */
function extractNumberedItems(text) {
    // 按编号模式分割：数字、或 数字. 后跟内容
    const lines = text.split(/\n/);
    const items = [];
    let current = null;
    for (const line of lines) {
        const trimmed = line.trim();
        // 匹配编号开头：1、 2、 1. 2. 等
        const itemStart = trimmed.match(/^(\d+)[、.．]\s*(.*)$/);
        if (itemStart) {
            if (current) {
                items.push(current.join(' ').trim());
            }
            current = [itemStart[2]];
        }
        else if (current) {
            if (trimmed === '' || /^[-=]{3,}/.test(trimmed)) {
                // 空行或分隔线结束当前条目
                items.push(current.join(' ').trim());
                current = null;
            }
            else {
                current.push(trimmed);
            }
        }
    }
    if (current) {
        items.push(current.join(' ').trim());
    }
    return items.filter((s) => s.length > 0);
}
/**
 * 计算字符串的显示字符数（含标点，不含换行符）。
 */
function countChars(text) {
    return text.replace(/\n/g, '').length;
}
/**
 * 提炼本周进展要点为 1-3 个、合计≤100字（含标点）。
 * - 原文 ≤3 条且合计 ≤100 字时直接使用
 * - 否则压缩：保留关键对象与结果性动作，省略过程性细节
 */
function summarizeWeeklyProgress(items) {
    if (items.length === 0)
        return NO_PROGRESS_TEXT;
    // 原文 ≤3 条且合计 ≤100 字：直接使用
    const totalChars = items.reduce((sum, item) => sum + countChars(item), 0);
    if (items.length <= 3 && totalChars <= 100) {
        return items.map((item, i) => `${i + 1}、${item}`).join('\n');
    }
    // 需要压缩：取每条的前 N 个字符，确保合计 ≤100 字
    const maxTotal = 100;
    // 优先保留前面的条目（通常是更重要的）
    const maxItems = Math.min(items.length, 3);
    const result = [];
    let used = 0;
    // 每条至少保留前缀 "N、" = 2-3 字
    const prefixOverhead = maxItems * 3; // 估算前缀开销
    for (let i = 0; i < maxItems; i++) {
        const remaining = maxTotal - used - prefixOverhead;
        if (remaining <= 5)
            break;
        // 提取关键句：取第一个完整语义片段（到第一个句号或逗号）
        const item = items[i];
        let keyPhrase = item;
        // 尝试截取到第一个句号
        const sentenceEnd = item.search(/[。；]/);
        if (sentenceEnd > 0 && sentenceEnd < remaining) {
            keyPhrase = item.substring(0, sentenceEnd + 1);
        }
        else if (item.length > remaining) {
            // 截取到剩余空间
            keyPhrase = item.substring(0, Math.max(0, remaining - 1)) + '…';
        }
        const prefix = `${result.length + 1}、`;
        result.push(prefix + keyPhrase);
        used += countChars(prefix + keyPhrase);
    }
    if (result.length === 0) {
        // 至少返回一条
        const first = items[0].substring(0, 95);
        return `1、${first}`;
    }
    return result.join('\n');
}
/**
 * 从文本中识别风险关注点。
 * 从本周/下周块中识别等待反馈、评价结果未定、概率低、时间受限、预算/立项未定等。
 */
function identifyRisks(text) {
    if (!text)
        return NO_RISK_TEXT;
    const lines = text.split(/\n/);
    const risks = [];
    const seen = new Set();
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed)
            continue;
        // 收集本行所有匹配的风险关键词
        const matchedKeywords = [];
        for (const keyword of RISK_KEYWORDS) {
            const idx = trimmed.indexOf(keyword);
            if (idx >= 0) {
                matchedKeywords.push({ keyword, index: idx });
            }
        }
        // 检查风险短语
        for (const phrase of RISK_PHRASES) {
            const idx = trimmed.indexOf(phrase);
            if (idx >= 0) {
                matchedKeywords.push({ keyword: phrase, index: idx });
            }
        }
        if (matchedKeywords.length === 0)
            continue;
        // 排除"已完成"类假阳性：如果关键词所在分句前有"完成"且在5字范围内，跳过
        const filteredKeywords = matchedKeywords.filter((mk) => {
            const before = trimmed.substring(Math.max(0, mk.index - 10), mk.index);
            // "完成...立项报告"不是风险
            if (before.includes('完成') && mk.keyword.includes('立项')) {
                return false;
            }
            return true;
        });
        if (filteredKeywords.length === 0)
            continue;
        // 对每个匹配的关键词提取风险短句
        for (const mk of filteredKeywords) {
            const kwIdx = mk.index;
            // 向前找句号/逗号/分号作为分句起点
            let start = Math.max(trimmed.lastIndexOf('。', kwIdx), trimmed.lastIndexOf('，', kwIdx), trimmed.lastIndexOf('；', kwIdx), trimmed.lastIndexOf('（', kwIdx));
            start = start >= 0 ? start + 1 : 0;
            // 向后找句号/逗号/分号/括号结束作为分句终点
            let end = Math.min(indexOfOrLen(trimmed, '。', kwIdx), indexOfOrLen(trimmed, '，', kwIdx), indexOfOrLen(trimmed, '；', kwIdx), indexOfOrLen(trimmed, '）', kwIdx));
            let riskSentence = trimmed.substring(start, end).trim();
            // 移除编号前缀
            riskSentence = riskSentence.replace(/^\d+[、.．]\s*/, '');
            if (riskSentence.length > 60) {
                riskSentence = riskSentence.substring(0, 57) + '…';
            }
            if (riskSentence.length > 2 && !seen.has(riskSentence)) {
                seen.add(riskSentence);
                risks.push(riskSentence);
            }
        }
    }
    if (risks.length === 0)
        return NO_RISK_TEXT;
    return risks.join('\n');
}
/** 查找字符位置，找不到返回字符串长度 */
function indexOfOrLen(s, ch, fromIdx) {
    const idx = s.indexOf(ch, fromIdx);
    return idx >= 0 ? idx : s.length;
}
/**
 * 提取「下周」块内容。
 */
function extractNextWeekPlan(text) {
    const items = extractNumberedItems(text);
    if (items.length === 0)
        return NO_PLAN_TEXT;
    return items.map((item, i) => `${i + 1}、${item}`).join('\n');
}
/**
 * 从全文中提取最靠前的「本周」块内容。
 * 返回「本周【...」行之后到「下周【...」行或文件结束之间的文本。
 */
function extractFirstWeeklyBlock(text) {
    const lines = text.split(/\n/);
    let inBlock = false;
    let blockLines = [];
    for (const line of lines) {
        if (line.includes('本周') && line.includes('【')) {
            if (inBlock) {
                // 已在一个本周块中，遇到新的本周块说明上一个结束了
                break;
            }
            inBlock = true;
            continue;
        }
        if (inBlock) {
            if (line.includes('下周') && line.includes('【')) {
                // 到达下周块，本周块结束
                break;
            }
            blockLines.push(line);
        }
    }
    return blockLines.join('\n');
}
/**
 * 从全文中提取第一个「下周」块内容。
 * 返回「下周【...」行之后到下一个「本周【...」行或文件结束之间的文本。
 */
function extractFirstNextWeekBlock(text) {
    const lines = text.split(/\n/);
    let inBlock = false;
    let blockLines = [];
    for (const line of lines) {
        if (line.includes('下周') && line.includes('【')) {
            if (inBlock) {
                // 已在一个下周块中，遇到新的说明新的下周块开始
                break;
            }
            inBlock = true;
            continue;
        }
        if (inBlock) {
            if (line.includes('本周') && line.includes('【')) {
                break;
            }
            blockLines.push(line);
        }
    }
    return blockLines.join('\n');
}
/**
 * 解析项目进展说明。
 */
export function parseProgress(dirPath) {
    const filePath = locateProgressFile(dirPath);
    if (!filePath) {
        return {
            weeklyProgress: NO_PROGRESS_TEXT,
            riskFocus: NO_RISK_TEXT,
            nextWeekPlan: NO_PLAN_TEXT,
            hasProgress: false,
            rawText: '',
        };
    }
    const rawText = readFileText(filePath);
    if (!rawText.trim()) {
        return {
            weeklyProgress: NO_PROGRESS_TEXT,
            riskFocus: NO_RISK_TEXT,
            nextWeekPlan: NO_PLAN_TEXT,
            hasProgress: false,
            rawText: '',
        };
    }
    const weeklyBlock = extractFirstWeeklyBlock(rawText);
    const nextWeekBlock = extractFirstNextWeekBlock(rawText);
    // 本周进展要点
    let weeklyProgress = NO_PROGRESS_TEXT;
    if (weeklyBlock.trim()) {
        const items = extractNumberedItems(weeklyBlock);
        if (items.length > 0) {
            weeklyProgress = summarizeWeeklyProgress(items);
        }
        else {
            // 无编号条目，直接取块内容
            const blockText = weeklyBlock.trim();
            if (blockText.length <= 100) {
                weeklyProgress = blockText;
            }
            else {
                weeklyProgress = blockText.substring(0, 97) + '…';
            }
        }
    }
    // 风险关注点（从本周和下周块中识别）
    const riskText = weeklyBlock + '\n' + nextWeekBlock;
    const riskFocus = identifyRisks(riskText);
    // 下周推进计划
    let nextWeekPlan = NO_PLAN_TEXT;
    if (nextWeekBlock.trim()) {
        nextWeekPlan = extractNextWeekPlan(nextWeekBlock);
    }
    return {
        weeklyProgress,
        riskFocus,
        nextWeekPlan,
        hasProgress: true,
        rawText,
    };
}
//# sourceMappingURL=progressParser.js.map