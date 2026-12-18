// API 端点集成测试 — 使用内存 mock 替代 better-sqlite3 原生模块
// 测试 4 个端点的正确响应（绕过原生模块构建限制）

import path from 'node:path';
import fs from 'node:fs';
import { Hono } from 'hono';
import { ExcelReader } from '../backend/src/readers/ExcelReader.js';
import { FolderScanner } from '../backend/src/readers/FolderScanner.js';
import { WorkspaceMemberResolver } from '../backend/src/readers/WorkspaceMemberResolver.js';
import { StatsService } from '../backend/src/services/StatsService.js';
import { createOpportunitiesRouter } from '../backend/src/routes/opportunities.js';
import { FIXED_MEMBERS, RISK_CONTENT_MAX_LENGTH } from '../backend/src/config.js';
import type { AppConfig } from '../backend/src/config.js';
import type {
  ExcelRow,
  OpportunityItem,
  StatusDistribution,
  AgentStat,
} from '../backend/src/types.js';
import { createTestData } from './test-helpers.js';

// ===== 内存 RiskItemService mock（替代 better-sqlite3） =====
class MockRiskItemService {
  private store = new Map<string, { riskContent: string; updatedAt: string }>();

  get(customerName: string, projectName: string): string {
    const key = `${customerName}\0${projectName}`;
    return this.store.get(key)?.riskContent ?? '';
  }

  upsert(customerName: string, projectName: string, riskContent: string) {
    const updatedAt = new Date().toISOString();
    this.store.set(`${customerName}\0${projectName}`, { riskContent, updatedAt });
    return { customerName, projectName, riskContent, updatedAt };
  }

  getAll(): Map<string, string> {
    const map = new Map<string, string>();
    for (const [key, val] of this.store) {
      map.set(key, val.riskContent);
    }
    return map;
  }
}

// ===== 使用 mock 的 OpportunityService =====
class MockOpportunityService {
  private excelReader = new ExcelReader();
  private folderScanner = new FolderScanner();
  private memberResolver: WorkspaceMemberResolver;
  private riskItemService = new MockRiskItemService();
  private statsService = new StatsService();
  private config: AppConfig;

  constructor(config: AppConfig) {
    this.config = config;
    this.memberResolver = new WorkspaceMemberResolver(config);
  }

  async list(): Promise<OpportunityItem[]> {
    const excelRows = await this.excelReader.read(this.config.excelPath);
    const workspaceMembers = await this.memberResolver.resolve();
    const memberSet = new Set<string>([...FIXED_MEMBERS, ...workspaceMembers]);

    const setA = excelRows.filter(row => this.matchesAnyMember(row, memberSet));
    const folderProjects = await this.folderScanner.scan(this.config.projectFolderPath);

    const mergedMap = new Map<string, OpportunityItem>();
    for (const row of setA) {
      const key = `${row.customerName}\0${row.projectName}`;
      if (!mergedMap.has(key)) {
        mergedMap.set(key, this.mapExcelRowToItem(row));
      }
    }
    for (const fp of folderProjects) {
      const excelMatch = excelRows.find(r => r.projectName === fp.projectName);
      if (excelMatch) {
        const key = `${excelMatch.customerName}\0${excelMatch.projectName}`;
        if (!mergedMap.has(key)) {
          mergedMap.set(key, this.mapExcelRowToItem(excelMatch));
        }
      } else {
        const key = `\0${fp.projectName}`;
        if (!mergedMap.has(key)) {
          mergedMap.set(key, {
            customerName: '', projectName: fp.projectName, budgetRange: '',
            salesContact: '', fdeContact: '', hqFdeOwner: '', status: '',
            agentHighlights: '', riskContent: '',
          });
        }
      }
    }

    const riskMap = this.riskItemService.getAll();
    const items = Array.from(mergedMap.values());
    for (const item of items) {
      item.riskContent = riskMap.get(`${item.customerName}\0${item.projectName}`) ?? '';
    }
    items.sort((a, b) => {
      const cmp = a.customerName.localeCompare(b.customerName, 'zh');
      if (cmp !== 0) return cmp;
      return a.projectName.localeCompare(b.projectName, 'zh');
    });
    return items;
  }

  async getStatsByStatus(): Promise<StatusDistribution[]> {
    return this.statsService.getStatsByStatus(await this.list());
  }

  async getStatsByAgents(): Promise<AgentStat[]> {
    return this.statsService.getStatsByAgents(await this.list());
  }

  async saveRisk(customerName: string, projectName: string, riskContent: string) {
    return this.riskItemService.upsert(customerName, projectName, riskContent);
  }

  private matchesAnyMember(row: ExcelRow, memberSet: Set<string>): boolean {
    for (const field of [row.salesContact, row.fdeContact, row.hqFdeOwner]) {
      const contacts = field.split(/[、,，;；\n\r\t|/]+/).map(s => s.trim()).filter(s => s);
      for (const c of contacts) {
        if (memberSet.has(c)) return true;
      }
    }
    return false;
  }

  private mapExcelRowToItem(row: ExcelRow): OpportunityItem {
    return {
      customerName: row.customerName, projectName: row.projectName,
      budgetRange: row.budgetRange, salesContact: row.salesContact,
      fdeContact: row.fdeContact, hqFdeOwner: row.hqFdeOwner,
      status: row.status, agentHighlights: row.agentHighlights, riskContent: '',
    };
  }
}

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string): void {
  if (condition) { console.log(`  ✓ ${message}`); passed++; }
  else { console.log(`  ✗ ${message}`); failed++; }
}

async function main() {
  const testDir = path.resolve(process.cwd(), '.temp', 'test-data-api');
  const { excelPath, projectFolderPath, dbPath } = await createTestData(testDir);

  const config: AppConfig = {
    port: 3099, dbPath, excelPath, projectFolderPath,
    workspaceMemberSource: 'local', workspaceMemberConfig: '',
  };

  const service = new MockOpportunityService(config);
  const app = new Hono();
  app.route('/api/opportunities', createOpportunitiesRouter(service));
  const baseUrl = 'http://localhost:3099';

  // ===== GET /api/opportunities =====
  console.log('\n--- 测试 GET /api/opportunities ---');
  const listRes = await app.request(`${baseUrl}/api/opportunities`);
  assert(listRes.status === 200, `应返回200，实际 ${listRes.status}`);
  const listBody = await listRes.json() as { items: any[] };
  assert(Array.isArray(listBody.items), '响应应包含 items 数组');
  assert(listBody.items.length === 5, `应有5条商机，实际 ${listBody.items.length}`);

  const firstItem = listBody.items[0];
  for (const field of ['customerName','projectName','budgetRange','salesContact','fdeContact','hqFdeOwner','status','agentHighlights','riskContent']) {
    assert(field in firstItem, `每条应含 ${field} 字段`);
  }

  // 验证集合B独有项目（项目E、项目F）的 customerName 为空
  const itemE = listBody.items.find((i: any) => i.projectName === '项目E');
  assert(!!itemE, '应包含项目E（集合B独有）');
  assert(itemE.customerName === '', '项目E（集合B独有）customerName 应为空');
  assert(itemE.budgetRange === '', '项目E（集合B独有）budgetRange 应为空');

  // 验证去重：项目A 同时在 Excel 和文件夹中，不应重复
  const projectACount = listBody.items.filter((i: any) => i.projectName === '项目A').length;
  assert(projectACount === 1, `项目A 应只出现1次（去重），实际 ${projectACount}`);

  // ===== PUT /api/opportunities/risk =====
  console.log('\n--- 测试 PUT /api/opportunities/risk ---');

  // 正常保存
  const saveRes = await app.request(`${baseUrl}/api/opportunities/risk`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '客户A', projectName: '项目A', riskContent: '预算审批延迟，需跟进' }),
  });
  assert(saveRes.status === 200, `正常保存应返回200，实际 ${saveRes.status}`);
  const saveBody = await saveRes.json();
  assert(saveBody.riskContent === '预算审批延迟，需跟进', '保存后内容应一致');
  assert(!!saveBody.updatedAt, '保存后应返回 updatedAt');

  // 验证读回
  const listRes2 = await app.request(`${baseUrl}/api/opportunities`);
  const listBody2 = await listRes2.json() as { items: any[] };
  const itemA = listBody2.items.find((i: any) => i.customerName === '客户A');
  assert(itemA?.riskContent === '预算审批延迟，需跟进', '保存后 GET 应能读回风险事项');

  // 200字符 — 应通过
  const maxContent = '风'.repeat(200);
  const maxRes = await app.request(`${baseUrl}/api/opportunities/risk`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '客户B', projectName: '项目B', riskContent: maxContent }),
  });
  assert(maxRes.status === 200, `200字符应通过，实际 ${maxRes.status}`);

  // 201字符 — 应拒绝
  const overContent = '风'.repeat(201);
  const overRes = await app.request(`${baseUrl}/api/opportunities/risk`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '客户B', projectName: '项目B', riskContent: overContent }),
  });
  assert(overRes.status === 400, `201字符应返回400，实际 ${overRes.status}`);
  const overBody = await overRes.json();
  assert(overBody.code === 'RISK_CONTENT_TOO_LONG', `错误码应为 RISK_CONTENT_TOO_LONG，实际 ${overBody.code}`);

  // 缺少必填字段
  const missingRes = await app.request(`${baseUrl}/api/opportunities/risk`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '', projectName: '项目A', riskContent: '测试' }),
  });
  assert(missingRes.status === 400, `缺少必填字段应返回400，实际 ${missingRes.status}`);
  const missingBody = await missingRes.json();
  assert(missingBody.code === 'MISSING_REQUIRED_FIELD', `错误码应为 MISSING_REQUIRED_FIELD，实际 ${missingBody.code}`);

  // 清空风险事项
  const clearRes = await app.request(`${baseUrl}/api/opportunities/risk`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '客户A', projectName: '项目A', riskContent: '' }),
  });
  assert(clearRes.status === 200, `清空（空字符串）应返回200，实际 ${clearRes.status}`);
  const clearBody = await clearRes.json();
  assert(clearBody.riskContent === '', '清空后 riskContent 应为空字符串');

  // ===== GET /api/opportunities/stats/status =====
  console.log('\n--- 测试 GET /api/opportunities/stats/status ---');
  const statusRes = await app.request(`${baseUrl}/api/opportunities/stats/status`);
  assert(statusRes.status === 200, `应返回200，实际 ${statusRes.status}`);
  const statusBody = await statusRes.json();
  assert(Array.isArray(statusBody.distributions), '响应应包含 distributions 数组');
  assert(statusBody.distributions.length > 0, '应有状态分布数据');

  for (const dist of statusBody.distributions) {
    assert(typeof dist.status === 'string', '每个分布应含 status 字符串');
    assert(typeof dist.count === 'number', '每个分布应含 count 数字');
    assert(Array.isArray(dist.projects), '每个分布应含 projects 数组');
    assert(dist.count === dist.projects.length, `count (${dist.count}) 应等于 projects.length (${dist.projects.length})`);
  }

  // ===== GET /api/opportunities/stats/agents =====
  console.log('\n--- 测试 GET /api/opportunities/stats/agents ---');
  const agentsRes = await app.request(`${baseUrl}/api/opportunities/stats/agents`);
  assert(agentsRes.status === 200, `应返回200，实际 ${agentsRes.status}`);
  const agentsBody = await agentsRes.json();
  assert(Array.isArray(agentsBody.agents), '响应应包含 agents 数组');

  console.log('  Agent 统计结果:');
  for (const agent of agentsBody.agents) {
    console.log(`    ${agent.agentName}: ${agent.count}`);
    assert(typeof agent.agentName === 'string', '每个 Agent 应含 agentName 字符串');
    assert(typeof agent.count === 'number', '每个 Agent 应含 count 数字');
  }

  // 合并验证：智能客服=3, 数据分析=2, 文档助手bot=1
  assert(agentsBody.agents.length === 3, `合并后应有3个Agent，实际 ${agentsBody.agents.length}`);

  // 清理
  if (fs.existsSync(testDir)) {
    fs.rmSync(testDir, { recursive: true, force: true });
  }

  console.log(`\n=== API 集成测试结果: ${passed} 通过, ${failed} 失败 ===`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('API 测试执行失败:', err);
  process.exit(1);
});
