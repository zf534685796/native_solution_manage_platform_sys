// 商机批次快照 — 5 分钟周期刷新、进程内互斥、失败保留旧批次
// 以 technical-contract.md §3、§4.4 为准

import { readExcel } from '../readers/ExcelReader';
import { scanFolder } from '../readers/FolderScanner';
import { WorkspaceMemberResolver, FIXED_MEMBERS } from '../readers/WorkspaceMemberResolver';
import { mergeOpportunities } from './OpportunityService';
import { statusDistribution, agentStats } from './StatsService';
import { RiskItemService } from './RiskItemService';
import type { OpportunityBatch, MergedOpportunity, OpportunityItem, StatusDistribution, AgentStat } from '../types';

export class OpportunitySnapshot {
  private batch: OpportunityBatch | null = null;
  private refreshing: Promise<void> | null = null;
  private batchSeq = 0;
  private readonly refreshMs: number;
  private readonly excelPath: string;
  private readonly projectFolderPath: string;
  private readonly memberResolver: WorkspaceMemberResolver;
  private readonly riskService: RiskItemService;

  constructor(
    excelPath: string,
    projectFolderPath: string,
    refreshMs: number,
    memberResolver: WorkspaceMemberResolver,
    riskService: RiskItemService,
  ) {
    this.excelPath = excelPath;
    this.projectFolderPath = projectFolderPath;
    this.refreshMs = refreshMs;
    this.memberResolver = memberResolver;
    this.riskService = riskService;
  }

  // 获取快照：命中未过期批次直接返回；过期则刷新
  async getSnapshot(): Promise<OpportunityBatch & { items: OpportunityItem[] }> {
    if (this.batch && !this.isStale()) {
      // 风险事项实时关联（不等待批次刷新）
      return this.attachRiskItems(this.batch);
    }
    await this.refresh();
    if (!this.batch) {
      throw new Error('刷新后仍无批次可用');
    }
    return this.attachRiskItems(this.batch);
  }

  isStale(): boolean {
    if (!this.batch) return true;
    const elapsed = Date.now() - new Date(this.batch.refreshedAt).getTime();
    return elapsed >= this.refreshMs;
  }

  // 测试用：强制下次请求刷新
  invalidate(): void {
    this.batch = null;
  }

  // 立即触发刷新（测试控制接口调用）
  async refreshNow(): Promise<{ batchId: string; refreshedAt: string }> {
    await this.refresh();
    if (!this.batch) throw new Error('刷新失败');
    return { batchId: this.batch.batchId, refreshedAt: this.batch.refreshedAt };
  }

  // 刷新流程：读 Excel → 扫描文件夹 → 合并去重 → 映射字段 → 计算统计 → 生成新批次
  private async refresh(): Promise<void> {
    // 进程内互斥
    if (this.refreshing) {
      await this.refreshing;
      return;
    }
    this.refreshing = this.doRefresh();
    try {
      await this.refreshing;
    } finally {
      this.refreshing = null;
    }
  }

  private async doRefresh(): Promise<void> {
    try {
      const [excelRows, folderProjects, workspaceMembers] = await Promise.all([
        readExcel(this.excelPath),
        scanFolder(this.projectFolderPath),
        this.memberResolver.resolve(),
      ]);

      const merged = mergeOpportunities(excelRows, folderProjects, workspaceMembers);
      const distributions = statusDistribution(merged);
      const agents = agentStats(merged);

      this.batchSeq++;
      const now = new Date();
      const batchId = this.formatBatchId(now, this.batchSeq);

      this.batch = {
        batchId,
        refreshedAt: now.toISOString(),
        refreshIntervalMs: this.refreshMs,
        stale: false,
        items: merged,
        distributions,
        agents,
      };
    } catch (err) {
      // 刷新失败：保留旧批次，标记 stale
      if (this.batch) {
        this.batch = { ...this.batch, stale: true };
      } else {
        // 无旧批次，抛出让调用方处理
        throw err;
      }
    }
  }

  // 风险事项实时关联（保存后立即可读回，不等待批次刷新）
  private attachRiskItems(batch: OpportunityBatch): OpportunityBatch & { items: OpportunityItem[] } {
    const riskMap = this.riskService.batchGet(batch.items);
    const items: OpportunityItem[] = batch.items.map((item) => {
      const key = `${item.customerName}||${item.projectName}`;
      return {
        ...item,
        riskContent: riskMap.get(key) ?? '',
      };
    });

    return { ...batch, items };
  }

  private formatBatchId(date: Date, seq: number): string {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const h = String(date.getUTCHours()).padStart(2, '0');
    const mi = String(date.getUTCMinutes()).padStart(2, '0');
    const s = String(date.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}T${h}${mi}${s}Z-${seq}`;
  }
}
