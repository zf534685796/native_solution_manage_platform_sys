// 工作空间成员解析
// local: 读取 WORKSPACE_MEMBER_CONFIG 指向的 JSON（支持 { members: string[] } 或字符串数组）
// api: 预留，当前返回空列表
// 失败降级为空列表；固定三人「张飞、李志强、齐欢欢」由调用方附加

import { readFileSync } from 'node:fs';

export class WorkspaceMemberResolver {
  constructor(
    private source: 'local' | 'api',
    private configPath: string,
  ) {}

  async resolve(): Promise<string[]> {
    if (this.source === 'api') {
      return [];
    }

    if (!this.configPath) {
      return [];
    }

    try {
      const raw = readFileSync(this.configPath, 'utf-8');
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        return data.filter((x): x is string => typeof x === 'string');
      }
      if (data && Array.isArray(data.members)) {
        return data.members.filter((x: unknown): x is string => typeof x === 'string');
      }
      return [];
    } catch {
      return [];
    }
  }
}

// 固定三人，由调用方附加
export const FIXED_MEMBERS = ['张飞', '李志强', '齐欢欢'];
