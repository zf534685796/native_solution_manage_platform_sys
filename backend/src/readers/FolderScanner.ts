// FolderScanner — 扫描本地项目文件夹子目录提取项目名称

import fs from 'node:fs';
import path from 'node:path';
import type { FolderProject } from '../types.js';

export class FolderScanner {
  /**
   * 扫描指定文件夹下的子目录，返回项目名称列表。
   * 仅扫描子目录（不包含文件），子目录名称作为项目名称。
   * 目录不存在时返回空列表。
   * @param folderPath 项目文件夹路径
   * @returns 项目列表
   */
  async scan(folderPath: string): Promise<FolderProject[]> {
    if (!folderPath || !fs.existsSync(folderPath)) {
      return [];
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(folderPath, { withFileTypes: true });
    } catch {
      return [];
    }

    const projects: FolderProject[] = entries
      .filter(e => e.isDirectory())
      .map(e => ({ projectName: e.name }))
      .sort((a, b) => a.projectName.localeCompare(b.projectName, 'zh'));

    return projects;
  }
}
