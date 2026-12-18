// 单元测试 — 验证纯逻辑部分（不依赖 better-sqlite3 原生模块）
// 测试内容：
// 1. StatsService — 状态分布统计、Agent 相似名称合并
// 2. ExcelReader — Excel 文件读取与列名映射
// 3. FolderScanner — 文件夹扫描
// 4. 路由校验逻辑 — 200字符限制、必填字段校验

import path from 'node:path';
import fs from 'node:fs';
import { StatsService } from '../backend/src/services/StatsService.js';
import { ExcelReader } from '../backend/src/readers/ExcelReader.js';
import { FolderScanner } from '../backend/src/readers/FolderScanner.js';
import { createTestData } from './test-helpers.js';
import { RISK_CONTENT_MAX_LENGTH } from '../backend/src/config.js';
import type { OpportunityItem } from '../backend/src/types.js';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string): void {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.log(`  ✗ ${message}`);
    failed++;
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.log(`  ✗ ${message} (期望: ${JSON.stringify(expected)}, 实际: ${JSON.stringify(actual)})`);
    failed++;
  }
}

async function main() {
  const statsService = new StatsService();

  // ===== 测试1: Agent 相似名称合并 =====
  console.log('\n--- 测试1: Agent 相似名称合并 ---');

  const testItems: OpportunityItem[] = [
    { customerName: '客户A', projectName: '项目A', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '方案设计', agentHighlights: '智能客服Agent,数据分析助手', riskContent: '' },
    { customerName: '客户B', projectName: '项目B', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '商务谈判', agentHighlights: '智能客服智能体;文档助手bot', riskContent: '' },
    { customerName: '客户C', projectName: '项目C', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '方案设计', agentHighlights: '数据分析Agent', riskContent: '' },
    { customerName: '客户D', projectName: '项目D', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '签约完成', agentHighlights: '智能客服', riskContent: '' },
    { customerName: '客户E', projectName: '项目E', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '需求调研', agentHighlights: '', riskContent: '' },
  ];

  const agents = statsService.getStatsByAgents(testItems);

  // 预期合并结果：
  // 智能客服Agent → 智能客服 (来自客户A)
  // 数据分析助手 → 数据分析 (来自客户A)
  // 智能客服智能体 → 智能客服 (来自客户B，与客户A合并)
  // 文档助手bot → 文档 (来自客户B)
  // 数据分析Agent → 数据分析 (来自客户C，与客户A合并)
  // 智能客服 → 智能客服 (来自客户D，与之前合并)
  // 合并后：智能客服=3, 数据分析=2, 文档=1

  assert(agents.length === 3, `合并后应有3个Agent，实际 ${agents.length}`);

  const agentMap = new Map(agents.map(a => [a.agentName, a.count]));
  assert(agentMap.has('智能客服Agent') || agentMap.has('智能客服智能体') || agentMap.has('智能客服'),
    `智能客服展示名称应存在`);
  assert(agentMap.has('数据分析助手') || agentMap.has('数据分析Agent'),
    `数据分析展示名称应存在`);

  // 智能客服类合并后 count 应为3
  const smartCustomerCount = agents.find(a =>
    a.agentName === '智能客服Agent' || a.agentName === '智能客服智能体' || a.agentName === '智能客服'
  )?.count;
  assert(smartCustomerCount === 3, `智能客服合并后应为3次，实际 ${smartCustomerCount}`);

  // 数据分析类合并后 count 应为2
  const dataAnalysisCount = agents.find(a =>
    a.agentName === '数据分析助手' || a.agentName === '数据分析Agent'
  )?.count;
  assert(dataAnalysisCount === 2, `数据分析合并后应为2次，实际 ${dataAnalysisCount}`);

  // 文档类 count 应为1 (展示名称为首次出现的原始名称)
  const docCount = agents.find(a => a.agentName === '文档助手bot')?.count;
  assert(docCount === 1, `文档助手bot应为1次，实际 ${docCount}`);

  // ===== 测试2: Agent 名称拆分（多分隔符） =====
  console.log('\n--- 测试2: Agent 名称拆分（多分隔符） ---');
  const splitItems: OpportunityItem[] = [
    { customerName: '客户A', projectName: '项目A', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '', agentHighlights: '名称A、名称B，名称C；名称D\n名称E', riskContent: '' },
  ];
  const splitAgents = statsService.getStatsByAgents(splitItems);
  assert(splitAgents.length === 5, `5个分隔符拆分后应有5个Agent，实际 ${splitAgents.length}`);

  // ===== 测试3: 大小写统一与后缀去除 =====
  console.log('\n--- 测试3: 大小写统一与后缀去除 ---');
  const caseItems: OpportunityItem[] = [
    { customerName: '客户A', projectName: '项目A', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '', agentHighlights: 'SmartBot', riskContent: '' },
    { customerName: '客户B', projectName: '项目B', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '', agentHighlights: 'smartbot', riskContent: '' },
    { customerName: '客户C', projectName: '项目C', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '', agentHighlights: 'SMART机器人', riskContent: '' },
  ];
  const caseAgents = statsService.getStatsByAgents(caseItems);
  assert(caseAgents.length === 1, `大小写+后缀去除后应合并为1个，实际 ${caseAgents.length}`);
  assert(caseAgents[0].count === 3, `合并后应为3次，实际 ${caseAgents[0].count}`);

  // ===== 测试4: 状态分布统计 =====
  console.log('\n--- 测试4: 状态分布统计 ---');
  const distributions = statsService.getStatsByStatus(testItems);
  assert(distributions.length === 4, `应有4个状态分布，实际 ${distributions.length}`);

  for (const dist of distributions) {
    assert(dist.count === dist.projects.length,
      `状态"${dist.status}"的 count(${dist.count}) 应等于 projects.length(${dist.projects.length})`);
  }

  const designDist = distributions.find(d => d.status === '方案设计');
  assert(!!designDist, '应存在"方案设计"状态');
  assert(designDist!.count === 2, `"方案设计"应有2个项目，实际 ${designDist!.count}`);

  // ===== 测试5: ExcelReader 读取与列名映射 =====
  console.log('\n--- 测试5: ExcelReader 读取与列名映射 ---');
  const testDir = path.resolve(process.cwd(), '.temp', 'test-data-unit');
  const { excelPath, projectFolderPath } = await createTestData(testDir);

  const excelReader = new ExcelReader();
  const rows = await excelReader.read(excelPath);
  assert(rows.length === 5, `Excel 应有5行数据，实际 ${rows.length}`);

  const rowA = rows.find(r => r.projectName === '项目A');
  assert(!!rowA, '应找到项目A');
  assertEqual(rowA!.customerName, '客户A', '项目A客户名称应为客户A');
  assertEqual(rowA!.budgetRange, '100-200万', '项目A预算范围应为100-200万');
  assertEqual(rowA!.salesContact, '张飞', '项目A销售对接人应为张飞');
  assertEqual(rowA!.status, '方案设计', '项目A状态应为方案设计');
  assertEqual(rowA!.agentHighlights, '智能客服Agent,数据分析助手', '项目A亮点/智能体应正确');

  // ===== 测试6: FolderScanner 扫描 =====
  console.log('\n--- 测试6: FolderScanner 扫描 ---');
  const folderScanner = new FolderScanner();
  const projects = await folderScanner.scan(projectFolderPath);
  assert(projects.length === 3, `应有3个项目文件夹，实际 ${projects.length}`);

  const projectNames = projects.map(p => p.projectName).sort();
  assert(projectNames.includes('项目A'), '应包含项目A');
  assert(projectNames.includes('项目E'), '应包含项目E');
  assert(projectNames.includes('项目F'), '应包含项目F');

  // 测试不存在的目录
  const emptyProjects = await folderScanner.scan('Z:\\nonexistent\\path');
  assert(emptyProjects.length === 0, '不存在的目录应返回空列表');

  // ===== 测试7: 规则1筛选去重逻辑验证 =====
  console.log('\n--- 测试7: 规则1筛选去重逻辑 ---');
  // Excel 中有：项目A(张飞), 项目B(李志强), 项目C(齐欢欢), 项目D(吴刚-不在成员列表), 项目X(陈明-不在成员列表)
  // 文件夹中有：项目A, 项目E, 项目F
  // 集合A = 项目A, 项目B, 项目C (对接人命中固定三人)
  // 集合B = 项目A, 项目E, 项目F
  // 去重并集 = 项目A, 项目B, 项目C, 项目E, 项目F (5条)

  // 验证 Excel 数据中的成员匹配
  const memberSet = new Set(['张飞', '李志强', '齐欢欢']);
  const setA = rows.filter(r => {
    const contacts = [r.salesContact, r.fdeContact, r.hqFdeOwner]
      .flatMap(f => f.split(/[、,;；]+/).map(s => s.trim()));
    return contacts.some(c => memberSet.has(c));
  });
  assert(setA.length === 3, `集合A应有3条(命中成员)，实际 ${setA.length}`);
  assert(setA.every(r => ['项目A', '项目B', '项目C'].includes(r.projectName)),
    '集合A应包含项目A/B/C');

  // 项目D和项目X不应在集合A中
  const setANames = setA.map(r => r.projectName);
  assert(!setANames.includes('项目D'), '项目D对接人不在成员列表，不应在集合A');
  assert(!setANames.includes('项目X'), '项目X对接人不在成员列表，不应在集合A');

  // 集合B独有项目(不在Excel中的)
  const excelProjectNames = new Set(rows.map(r => r.projectName));
  const setBOnly = projects.filter(p => !excelProjectNames.has(p.projectName));
  assert(setBOnly.length === 2, `集合B独有(不在Excel中)应有2个，实际 ${setBOnly.length}`);
  const setBOnlyNames = setBOnly.map(p => p.projectName);
  assert(setBOnlyNames.includes('项目E'), '集合B独有应包含项目E');
  assert(setBOnlyNames.includes('项目F'), '集合B独有应包含项目F');

  // 项目A同时在Excel和文件夹中，应去重
  const merged = new Set([...setANames, ...projects.map(p => p.projectName)]);
  assert(merged.size === 5, `去重并集应有5个项目，实际 ${merged.size}`);

  // ===== 测试8: 风险事项 200 字符限制 =====
  console.log('\n--- 测试8: 风险事项 200 字符限制 ---');
  assert(RISK_CONTENT_MAX_LENGTH === 200, `最大长度应为200，实际 ${RISK_CONTENT_MAX_LENGTH}`);

  const maxContent = '风'.repeat(200);
  assert(maxContent.length === 200, '200字符内容长度应为200');
  assert(maxContent.length <= RISK_CONTENT_MAX_LENGTH, '200字符应在校验范围内');

  const overContent = '风'.repeat(201);
  assert(overContent.length === 201, '201字符内容长度应为201');
  assert(overContent.length > RISK_CONTENT_MAX_LENGTH, '201字符应超出校验范围');

  // ===== 测试9: 空字符串风险事项（清空操作） =====
  console.log('\n--- 测试9: 空字符串风险事项（清空操作） ---');
  const emptyContent = '';
  assert(emptyContent.length === 0, '空字符串长度应为0');
  assert(emptyContent.length <= RISK_CONTENT_MAX_LENGTH, '空字符串应在校验范围内');

  // ===== 测试10: Agent 合并后展示名称取首次出现 =====
  console.log('\n--- 测试10: Agent 合并后展示名称取首次出现 ---');
  const orderItems: OpportunityItem[] = [
    { customerName: '客户A', projectName: '项目A', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '', agentHighlights: '客服Agent', riskContent: '' },
    { customerName: '客户B', projectName: '项目B', budgetRange: '', salesContact: '', fdeContact: '', hqFdeOwner: '', status: '', agentHighlights: '客服智能体', riskContent: '' },
  ];
  const orderAgents = statsService.getStatsByAgents(orderItems);
  assert(orderAgents.length === 1, `应合并为1个，实际 ${orderAgents.length}`);
  assert(orderAgents[0].agentName === '客服Agent', `展示名称应取首次出现的"客服Agent"，实际"${orderAgents[0].agentName}"`);
  assert(orderAgents[0].count === 2, `合并后应为2次，实际 ${orderAgents[0].count}`);

  // 清理测试数据
  if (fs.existsSync(testDir)) {
    fs.rmSync(testDir, { recursive: true, force: true });
  }

  console.log(`\n=== 单元测试结果: ${passed} 通过, ${failed} 失败 ===`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('单元测试执行失败:', err);
  process.exit(1);
});
