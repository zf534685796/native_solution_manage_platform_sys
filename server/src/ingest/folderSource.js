// 扫描项目文件夹目录，解析文件夹名与进展情况.txt
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../config.js';
import { splitAndNormalizeScenarios, extractScenariosFromText } from './scenarioNormalizer.js';
import { matchFolderToCustomer, FOLDER_CUSTOMER_ALIASES } from './customers.js';
import { parseProgressFile, detectLingeeAi } from './weeklyParser.js';

const FOLDER_RE = /^(有进展|无进展)--(\d+)【(.+?)】(.+)$/;

// 机构推断（基于客户名中城市或已知证据）
function inferOrg(customerName, projectFolderName) {
  const t = `${customerName} ${projectFolderName}`;
  if (/上海/.test(t)) return '上海';
  if (/重庆/.test(t)) return '重庆';
  if (/沈阳/.test(t)) return '沈阳';
  if (/成都|通威/.test(t)) return '成都';
  if (/深圳|华安保险|深国际|中顺洁柔/.test(t)) return '深圳';
  if (/佛山|肇庆德通/.test(t)) return '佛山';
  if (/中国电建/.test(t)) return '央企';
  return '';
}

// 阶段归一化（文件夹括号内阶段 → 简洁状态标签）
export function normalizeStage(stageRaw) {
  if (!stageRaw) return '';
  const s = stageRaw.replace(/阶段中$/, '').replace(/阶段$/, '').trim();
  if (s.includes('前期对接')) return '前期对接';
  if (s.includes('需求沟通讨论')) return '需求沟通';
  if (s.includes('需求沟通计划')) return '需求沟通';
  if (s.includes('需求沟通交流')) return '需求沟通';
  if (s.includes('需求调研沟通')) return '需求调研';
  if (s.includes('立项沟通')) return '立项沟通';
  if (s.includes('方案沟通交流')) return '方案沟通';
  if (s.includes('前期场景梳理') || s.includes('培训赋能')) return '场景梳理与赋能';
  if (s.includes('招投标')) return '招投标';
  if (s.includes('POC验证')) return 'POC验证';
  return s;
}

export function scanFolders() {
  const dir = config.sourceDir;
  if (!existsSync(dir)) return { dir, folders: [], error: 'SOURCE_DIR_NOT_FOUND' };
  const entries = readdirSync(dir, { withFileTypes: true });
  const folders = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const name = ent.name;
    const m = name.match(FOLDER_RE);
    if (!m) continue;
    const [, flag, code, stageRaw, projectNameRaw] = m;
    const fullPath = join(dir, name);
    // 查找进展情况.txt（优先 名含"进展"且为 .txt 的结构化文件）
    const files = readdirSync(fullPath).filter((f) => /\.txt$/i.test(f));
    let progressFile = null;
    let progressContent = '';
    let progressMtime = null;
    // 优选含"进展情况"的文件
    progressFile = files.find((f) => /进展情况/.test(f));
    if (!progressFile) {
      // 退而求其次：含"进展"且内容含"本周"/"下周"的
      for (const f of files) {
        const c = readFileSync(join(fullPath, f), 'utf8');
        if (/本周.*【|下周.*【/.test(c)) {
          progressFile = f;
          progressContent = c;
          break;
        }
      }
    }
    if (progressFile && !progressContent) {
      const fp = join(fullPath, progressFile);
      progressContent = readFileSync(fp, 'utf8');
      progressMtime = statSync(fp).mtime.toISOString();
    }
    folders.push({
      folder_name: name,
      progress_flag: flag,
      project_code: code,
      stage_raw: stageRaw,
      stage: normalizeStage(stageRaw),
      project_name: projectNameRaw.trim(),
      customer_name: '', // 由 agent 匹配后填充
      org_name: inferOrg('', projectNameRaw),
      dir: fullPath,
      progress_file: progressFile ? join(fullPath, progressFile) : null,
      progress_file_name: progressFile,
      progress_content: progressContent,
      progress_mtime: progressMtime,
      files,
    });
  }
  folders.sort((a, b) => Number(a.project_code) - Number(b.project_code));
  return { dir, folders, error: null };
}

// 文件夹项目 → 商机候选对象（匹配 Excel 客户后完善）
export function folderToOpportunity(folder, excelCustomers) {
  const matched = matchFolderToCustomer(folder.project_name, excelCustomers);
  const customerName = matched ? matched.name : deriveCustomerFromFolder(folder.project_name);
  const orgName = matched ? matched.org_name || folder.org_name : folder.org_name;
  // 场景：优先 Excel 亮点；无则从进展文本抽取
  let scenarios = matched ? matched.scenarios : [];
  let scenarioRaw = matched ? matched.ai_scenario_raw : '';
  if (scenarios.length === 0 && folder.progress_content) {
    scenarios = extractScenariosFromText(folder.progress_content);
    scenarioRaw = '（从进展文本推断）';
  }
  return {
    source: matched ? 'excel+folder' : 'folder',
    customer_name: customerName,
    org_name: orgName,
    project_name: folder.project_name,
    budget_range: matched ? matched.budget_range : '',
    sales_contact: matched ? matched.sales_contact : '',
    branch_fde_contact: matched ? matched.branch_fde_contact : '',
    hq_fde_owner: matched ? matched.hq_fde_owner : '',
    excel_status: matched ? matched.excel_status : '',
    current_status: folder.stage || (matched ? matched.excel_status : ''),
    stage: folder.stage_raw,
    progress_flag: folder.progress_flag,
    project_code: folder.project_code,
    ai_scenario_raw: scenarioRaw,
    scenarios,
    source_file: folder.dir,
    source_mtime: folder.progress_mtime || null,
    _folder: folder,
  };
}

// 从文件夹名推导客户名（去掉项目/灵基/AI 等后缀）
function deriveCustomerFromFolder(projectName) {
  // 优先使用已知别名（确保与 Excel 客户名一致或为简洁核心名）
  for (const alias of Object.keys(FOLDER_CUSTOMER_ALIASES)) {
    if (projectName.includes(alias)) {
      return FOLDER_CUSTOMER_ALIASES[alias];
    }
  }
  let s = projectName.replace(/灵基AI?|灵基|AI能力|苍穹平台|苍穹|信创项目|项目灵基|项目|周总一行|——.*$/g, '').trim();
  // 去掉尾部符号及之后内容
  s = s.replace(/[+\-—&·.].*$/, '').trim();
  // 去掉常见后缀词
  s = s.replace(/(基础平台厂商|财务共享平台|AI平台底座项目|平台项目)$/g, '').trim();
  return s || projectName;
}

// 文件夹 → 周报条目列表
export function folderToWeeklyEntries(folder, opportunityId = null, matchedOpp = null) {
  if (!folder.progress_content) return [];
  const parsed = parseProgressFile(folder.progress_content, {
    projectCode: folder.project_code,
    projectFolderName: folder.project_name,
  });
  return parsed.map((e) => ({
    ...e,
    opportunity_id: opportunityId,
    project_name: folder.project_name,
    customer_name: matchedOpp ? matchedOpp.customer_name : deriveCustomerFromFolder(folder.project_name),
    org_name: matchedOpp ? matchedOpp.org_name : folder.org_name,
    sales_person: matchedOpp ? matchedOpp.sales_contact : '',
    fde_consultant: matchedOpp
      ? [matchedOpp.hq_fde_owner, matchedOpp.branch_fde_contact].filter(Boolean).join(' / ')
      : '',
    source_file: folder.progress_file,
    source_mtime: folder.progress_mtime,
  }));
}
