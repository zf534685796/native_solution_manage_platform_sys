// 门户只读服务 — JSON 加载、集合访问、看板聚合
// 以 technical-contract.md §1.7、§4.6 为准

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type {
  Announcement,
  DocumentItem,
  KbCategory,
  KbEntry,
  DashboardMetric,
  DashboardStats,
} from '../../types';

export type CollectionName =
  | 'announcements'
  | 'documents'
  | 'kbCategories'
  | 'kbEntries'
  | 'dashboardMetrics';

const FILE_MAP: Record<CollectionName, string> = {
  announcements: 'announcements.json',
  documents: 'documents.json',
  kbCategories: 'kb_categories.json',
  kbEntries: 'kb_entries.json',
  dashboardMetrics: 'dashboard_metrics.json',
};

export class PortalStore {
  private announcements: Announcement[] = [];
  private documents: DocumentItem[] = [];
  private kbCategories: KbCategory[] = [];
  private kbEntries: KbEntry[] = [];
  private dashboardMetrics: DashboardMetric[] = [];
  private missingFiles: string[] = [];

  constructor(private dataDir: string) {}

  load(): void {
    this.announcements = this.loadCollection<Announcement>('announcements');
    this.documents = this.loadCollection<DocumentItem>('documents');
    this.kbCategories = this.loadCollection<KbCategory>('kbCategories');
    this.kbEntries = this.loadCollection<KbEntry>('kbEntries');
    this.dashboardMetrics = this.loadCollection<DashboardMetric>('dashboardMetrics');
  }

  getMissingFiles(): string[] {
    return this.missingFiles;
  }

  private loadCollection<T>(name: CollectionName): T[] {
    const file = resolve(this.dataDir, FILE_MAP[name]);
    try {
      if (!existsSync(file)) {
        this.missingFiles.push(FILE_MAP[name]);
        return [];
      }
      const raw = readFileSync(file, 'utf-8');
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data as T[];
    } catch {
      // JSON 解析失败降级为空集合
      this.missingFiles.push(FILE_MAP[name]);
      return [];
    }
  }

  list<T>(collection: CollectionName, limit?: number): T[] {
    let items: T[];
    switch (collection) {
      case 'announcements':
        items = [...this.announcements] as unknown[] as T[];
        break;
      case 'documents':
        items = [...this.documents] as unknown[] as T[];
        break;
      case 'kbCategories':
        items = [...this.kbCategories] as unknown[] as T[];
        break;
      case 'kbEntries':
        items = [...this.kbEntries] as unknown[] as T[];
        break;
      case 'dashboardMetrics':
        items = [...this.dashboardMetrics] as unknown[] as T[];
        break;
    }
    // 按 created_at 倒序（dashboardMetrics 无 created_at，保持原序）
    if (collection !== 'dashboardMetrics' && collection !== 'kbCategories') {
      items.sort((a, b) => {
        const aTime = (a as { created_at?: string }).created_at || '';
        const bTime = (b as { created_at?: string }).created_at || '';
        return bTime.localeCompare(aTime);
      });
    }
    if (limit !== undefined && limit > 0) {
      return items.slice(0, limit);
    }
    return items;
  }

  findById<T>(collection: CollectionName, id: string): T | undefined {
    const items = this.getRawCollection(collection);
    return items.find((item) => (item as { id: string }).id === id) as T | undefined;
  }

  listEntries(categoryId?: string): KbEntry[] {
    let items = [...this.kbEntries];
    if (categoryId) {
      items = items.filter((e) => e.category_id === categoryId);
    }
    items.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    return items;
  }

  stats(): DashboardStats {
    return {
      summary: {
        announcement_count: this.announcements.length,
        document_count: this.documents.length,
        kb_entry_count: this.kbEntries.length,
        kb_category_count: this.kbCategories.length,
      },
      metrics: [...this.dashboardMetrics],
    };
  }

  private getRawCollection(collection: CollectionName): unknown[] {
    switch (collection) {
      case 'announcements': return this.announcements;
      case 'documents': return this.documents;
      case 'kbCategories': return this.kbCategories;
      case 'kbEntries': return this.kbEntries;
      case 'dashboardMetrics': return this.dashboardMetrics;
    }
  }
}
