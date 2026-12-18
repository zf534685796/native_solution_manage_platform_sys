// 项目文件夹扫描 — 读取第一层子目录名作为项目名称
// 目录不存在返回空数组，不抛错

import { readdirSync, statSync } from 'node:fs';
import type { FolderProject } from '../types';

export async function scanFolder(folderPath: string): Promise<FolderProject[]> {
  try {
    const entries = readdirSync(folderPath);
    const projects: FolderProject[] = [];
    for (const name of entries) {
      const fullPath = `${folderPath}/${name}`;
      try {
        if (statSync(fullPath).isDirectory()) {
          projects.push({ projectName: name });
        }
      } catch {
        // 单个目录 stat 失败跳过
      }
    }
    return projects;
  } catch {
    // 目录不存在或不可读，返回空数组
    return [];
  }
}
