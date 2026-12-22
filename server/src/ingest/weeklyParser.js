// 周报文本解析：进展情况.txt → 本周/下周结构化
// 文件格式：
//   本周【12.14-12.20】
//   1、...
//   下周【12.21-12.27】
//   1、...
//   -----（分隔历史周）
//   本周【12.07-12.13】
//   ...

const SECTION_RE = /^(本周|下周)\s*[【\[（(]([\d.\-／/]+)[～~\-—－~到]+([\d.\-／/]+)[】\]）)]/;

function parseDateRange(s, e) {
  const parse = (str) => {
    const m = String(str).match(/(\d{1,2})[.\/\-月](\d{1,2})/);
    if (!m) return null;
    const year = new Date().getFullYear();
    const mo = Number(m[1]);
    const d = Number(m[2]);
    const dt = new Date(year, mo - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  };
  const s1 = parse(s);
  let e1 = parse(e);
  if (!s1 || !e1) return null;
  // 周范围应为 7 天左右。若 end 早于 start（跨年或源文件把 "12.x" 误写成 "1.x"），
  // 优先按周跨度校正：end 设为 start + 6 天。
  const diffDays = (e1.getTime() - s1.getTime()) / 86400000;
  if (diffDays < 0 || diffDays > 14) {
    const corrected = new Date(s1);
    corrected.setDate(s1.getDate() + 6);
    e1 = corrected;
  }
  return { start: s1, end: e1 };
}

function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 提取编号要点（1、 / 2、 ...），无编号则按段落
function extractPoints(text, maxPoints = 3, maxCharsEach = 100) {
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const points = [];
  for (const line of lines) {
    // 跳过分隔线、空说明
    if (/^[\-=—\*]{3,}/.test(line)) continue;
    if (SECTION_RE.test(line)) continue;
    // 去掉行首编号
    const cleaned = line.replace(/^\s*\d+\s*[、.．:：)]\s*/, '').trim();
    if (!cleaned) continue;
    // 截断到 maxCharsEach
    points.push(cleaned.length > maxCharsEach ? cleaned.slice(0, maxCharsEach) + '…' : cleaned);
    if (points.length >= maxPoints) break;
  }
  return points;
}

function extractRisk(text) {
  if (!text) return '';
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const riskLines = [];
  const kws = ['风险', '问题', '阻塞', '延期', '待定', '不确定', '失败', '未完成', '困难', '挑战', '走不通', '不可控', '后延', '无法', '待补充', '待确认'];
  for (const line of lines) {
    if (SECTION_RE.test(line)) continue;
    if (kws.some((k) => line.includes(k))) {
      riskLines.push(line.replace(/^\s*\d+\s*[、.．:：)]\s*/, '').trim());
    }
  }
  return riskLines.slice(0, 2).join('；');
}

// 判断是否包含灵基AI
export function detectLingeeAi(text, folderName = '') {
  const t = `${folderName}\n${text || ''}`.toLowerCase();
  const negative = /本项目无ai相关需求|无ai相关需求/;
  if (negative.test(t)) return { has: false, evidence: '文本明确标注「本项目无AI相关需求」' };
  const positive = /灵基|lingee|智能体|agent|ai[-\s]?hr|ai应用|ai场景|ai平台|ai原生|ai辅助|ai商品|ai产品|ai企业|ai能力|ai技术|build|manage|poc|大模型|llm|rag|mcp|智能问数|智能审核|智能对账|穿透式监管/;
  if (positive.test(t)) {
    const m = t.match(/(灵基|lingee|智能体|agent|ai[-\s]?hr|ai应用|build|manage|poc|穿透式监管)/);
    return { has: true, evidence: m ? `命中关键词：${m[0]}` : '命中AI相关关键词' };
  }
  return { has: false, evidence: '未命中灵基/AI相关关键词' };
}

// 解析单个文件，返回若干周的周报条目（本周+下周配对）
export function parseProgressFile(content, { projectCode, projectFolderName } = {}) {
  const blocks = content.split(/\n\s*[\-=—\*]{3,}\s*\n/);
  const entries = [];
  for (const block of blocks) {
    const lines = block.split(/\n+/);
    let curSection = null;
    let curRange = null;
    let curText = [];
    const sections = { 本周: null, 下周: null };
    const ranges = { 本周: null, 下周: null };
    for (const line of lines) {
      const m = line.trim().match(SECTION_RE);
      if (m) {
        if (curSection) sections[curSection] = curText.join('\n').trim();
        curSection = m[1];
        curRange = parseDateRange(m[2], m[3]);
        ranges[curSection] = curRange;
        curText = [];
      } else {
        curText.push(line);
      }
    }
    if (curSection) sections[curSection] = curText.join('\n').trim();

    if (sections['本周'] || sections['下周']) {
      const weekRange = ranges['本周'] || ranges['下周'];
      if (!weekRange) continue;
      const nextRange = ranges['下周'];
      const thisText = sections['本周'] || '';
      const nextText = sections['下周'] || '';
      const combinedText = `${thisText}\n${nextText}`;
      const ai = detectLingeeAi(combinedText, projectFolderName);
      entries.push({
        week_start: isoDate(weekRange.start),
        week_end: isoDate(weekRange.end),
        next_week_start: nextRange ? isoDate(nextRange.start) : null,
        next_week_end: nextRange ? isoDate(nextRange.end) : null,
        progress_points: extractPoints(thisText, 3, 100),
        risk_focus: extractRisk(thisText) || extractRisk(combinedText) || '',
        next_plan: extractPoints(nextText, 3, 160),
        has_lingee_ai: ai.has ? 1 : 0,
        ai_evidence: ai.evidence,
        raw_this: thisText,
        raw_next: nextText,
      });
    }
  }
  return entries;
}
