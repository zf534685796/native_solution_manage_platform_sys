// AI 应用场景（Agent/智能体）归一化：相似名称合并
// 基于实际 Excel「亮点/智能体」列与项目进展文本手工梳理的别名表。

// 规则：原始片段命中任一 alias（归一化后子串匹配）即归入对应 canonical 名称。
const RULES = [
  { canonical: '费用报销与审核智能体', aliases: ['费用报销', '费报', '费用审核', '费用报销智能审核', '费控差旅'] },
  { canonical: '资金预测分析智能体', aliases: ['资金预测'] },
  { canonical: '智能对账智能体', aliases: ['对账', '应收款和收款自动关联'] },
  { canonical: '经营分析智能体', aliases: ['经营分析', '企业分析', '财务数据分析', '数据分析智能体', '管理分析', '企业数据分析', '企业运营分析', '经营分析看板'] },
  { canonical: '管理报表分析智能体', aliases: ['管理报表', '分析类agent', '管理报表与分析决策', '管理分析看板'] },
  { canonical: '财务共享审批智能体', aliases: ['财务共享审批', '财务共享平台'] },
  { canonical: '合同审查智能体', aliases: ['合同审查', '合同智审'] },
  { canonical: '销售履约智能体', aliases: ['销售履约'] },
  { canonical: '风控预警智能体', aliases: ['风控预警', '风控智能体', '金融合规'] },
  { canonical: '智能问数智能体', aliases: ['问数', '智能问数'] },
  { canonical: '人才洞察智能体', aliases: ['人才洞察', 'hr人才洞察'] },
  { canonical: '智能月结智能体', aliases: ['月结'] },
  { canonical: '智能报价智能体', aliases: ['报价模型', '报价逻辑', '快速报价', '辅助报价', '智能报价'] },
  { canonical: '招标智能体', aliases: ['招标智能体', '投标助手'] },
  { canonical: '业务场景优化智能体', aliases: ['业务场景优化'] },
  { canonical: '灵基Build应用开发', aliases: ['灵基build', 'build智能体开发', 'build帮助客户', 'build专题', 'manage、build专题', '灵基build商机'] },
  { canonical: '灵基Manage运营监控', aliases: ['灵基manage', 'agent运营监控', '运营监控平台'] },
  { canonical: 'AI商品标签追溯', aliases: ['商品标签追溯'] },
  { canonical: 'AI产品内容推送', aliases: ['产品内容推送'] },
  { canonical: '会员AI管理', aliases: ['会员ai管理'] },
  { canonical: '企业运营助手', aliases: ['企业运营助手', 'ai企业运营助手'] },
  { canonical: '智能催收智能体', aliases: ['催收'] },
  { canonical: '智能监测及预警智能体', aliases: ['监测及预警'] },
  { canonical: '智能问答与客服智能体', aliases: ['智能问答机器人', '智能客服', '知识库问询'] },
  { canonical: '供应链补货智能体', aliases: ['供应链补货', '库存补货', '多仓库存预测'] },
  { canonical: '呆滞料智能体', aliases: ['呆滞料'] },
  { canonical: '配送计划智能体', aliases: ['配送计划'] },
  { canonical: '工程识图智能体', aliases: ['工程识图'] },
  { canonical: '计划排产智能体', aliases: ['计划排产', '排产'] },
  { canonical: '智能采购匹配智能体', aliases: ['提报采购需求', '采购智能体', '智能采购'] },
  { canonical: '穿透式监管智能体', aliases: ['穿透式监管'] },
  { canonical: '数据中台', aliases: ['数据中台'] },
  { canonical: '信创基线检查智能体', aliases: ['基线检查', '信创', '基线适配'] },
  { canonical: 'AI辅助设计', aliases: ['辅助设计'] },
  { canonical: 'AI辅助成本管理', aliases: ['成本管理', '辅助成本'] },
  { canonical: 'AI辅助客户管理', aliases: ['客户管理', 'crm'] },
  { canonical: 'AI辅助会议管理', aliases: ['会议管理'] },
  { canonical: 'AI辅助统计', aliases: ['辅助统计'] },
  { canonical: 'AI市场情报收集', aliases: ['市场情报'] },
  { canonical: 'AI市场策划与推广', aliases: ['市场策划'] },
  { canonical: 'AI辅助人力资源管理', aliases: ['人力资源管理', 'ai-hr', 'aihr'] },
  { canonical: '战略解码智能体', aliases: ['战略解码', '组织绩效'] },
  { canonical: '业务域端到端智能体', aliases: ['端到端的智能体', '业务域财务'] },
  { canonical: '灵基+场景落地', aliases: ['五期迭代', '灵基+场景落地'] },
];

// 跳过的非智能体片段（服务/描述性短语）
const SKIP_PATTERNS = [
  '首个fde项目', '专享云第一单', 'ai特性陪跑', '专精特新', '区域龙头', '区域行业标杆',
  '国家级科技型中小企业', '国有企业', '大型央企', '大型民营', '央企', '市属国企',
  '医药流通龙头', '字节跳动', '一汽', '东南亚', '客户老板', '客户愿意付费',
  '客户费控差旅', '客户选材', '客户关注', '客户ai方向', '啤酒配送', '啤酒',
  '升级(ai套件', 'ai+erp', 'ai套件', 'ai+财务', 'ai原生报表', 'ai原生预算',
  'ai原生财务部', 'ai财务部', 'ai销售部', 'ai平台共创', 'ai场景-供应商投标资质',
  'ai数据分析', 'ai原生转型', '为董事长', '全球开设修脚', '呆滞料、日排产、费用报销',
  '客户主导搭建贷款监控', '拉取电商平台', '平台对账', '应收款', '工程识图智能体',
];

function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[（）()【】\[\]{}""''「」]/g, '')
    .replace(/[、，,；;\/|·\-\—\-\.\…]/g, '');
}

function matchRule(norm) {
  for (const r of RULES) {
    for (const a of r.aliases) {
      if (norm.includes(normalize(a))) return r.canonical;
    }
  }
  return null;
}

// 从「亮点/智能体」原始文本拆分并归一化
export function splitAndNormalizeScenarios(raw) {
  if (!raw) return [];
  const text = String(raw);
  // 按 换行 / 、 / ， / ； / / / + 拆分
  const parts = text
    .split(/[\n\r、，,；;\/|+\u3001]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const result = [];
  const seen = new Set();
  for (const part of parts) {
    const norm = normalize(part);
    if (!norm) continue;
    if (SKIP_PATTERNS.some((p) => norm.includes(normalize(p)))) continue;
    // 去掉前缀冒号说明（如 "优先8大场景："）
    const clean = part.replace(/^.{0,12}?[:：]/, '').trim();
    const canon = matchRule(norm) || clean;
    const key = normalize(canon);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push({ scenario_name: canon, raw_label: part.trim() });
  }
  // 整体短语兜底：若未拆出任何项但原文含智能体/Agent/场景关键词，整体归一
  if (result.length === 0) {
    const canon = matchRule(normalize(text));
    if (canon) result.push({ scenario_name: canon, raw_label: text.slice(0, 80) });
  }
  return result;
}

// 从进展文本中抽取场景线索（用于文件夹项目无 Excel 场景时补充）
export function extractScenariosFromText(text) {
  if (!text) return [];
  const hits = [];
  const t = String(text);
  const lower = t.toLowerCase();
  const probes = [
    { name: '灵基Build应用开发', re: /灵基\s*build|灵基build/i },
    { name: '穿透式监管智能体', re: /穿透式监管/i },
    { name: '数据中台', re: /数据中台/i },
    { name: '信创基线检查智能体', re: /基线检查|信创/i },
    { name: '战略解码智能体', re: /战略解码|组织绩效/i },
    { name: 'AI辅助人力资源管理', re: /ai[-\s]?hr|人力资源/i },
    { name: '智能问答与客服智能体', re: /智能客服|问答机器人|rag/i },
    { name: '智能问数智能体', re: /问数/i },
    { name: '费用报销与审核智能体', re: /费报|费用报销|费用审核|单据审核/i },
    { name: '资金预测分析智能体', re: /资金预测/i },
  ];
  const seen = new Set();
  for (const p of probes) {
    if (p.re.test(t) && !seen.has(p.name)) {
      seen.add(p.name);
      hits.push({ scenario_name: p.name, raw_label: p.name });
    }
  }
  void lower;
  return hits;
}
