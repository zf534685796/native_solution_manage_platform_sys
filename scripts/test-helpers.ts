// 测试辅助 — 生成测试用 Excel 文件和测试目录结构

import ExcelJS from 'exceljs';
import fs from 'node:fs';
import path from 'node:path';

export interface TestDataPaths {
  excelPath: string;
  projectFolderPath: string;
  dbPath: string;
}

/**
 * 创建测试数据：Excel 文件 + 项目文件夹
 * @param baseDir 测试数据根目录
 */
export async function createTestData(baseDir: string): Promise<TestDataPaths> {
  const excelPath = path.join(baseDir, 'FDE客户名单盘点.xlsx');
  const projectFolderPath = path.join(baseDir, 'projects');
  const dbPath = path.join(baseDir, 'test.db');

  // 清理旧数据
  if (fs.existsSync(baseDir)) {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
  fs.mkdirSync(baseDir, { recursive: true });
  fs.mkdirSync(projectFolderPath, { recursive: true });

  // 创建测试项目文件夹（集合 B 来源）
  fs.mkdirSync(path.join(projectFolderPath, '项目E'), { recursive: true });
  fs.mkdirSync(path.join(projectFolderPath, '项目F'), { recursive: true });
  // 项目A 已在 Excel 中，用于测试去重
  fs.mkdirSync(path.join(projectFolderPath, '项目A'), { recursive: true });

  // 创建测试 Excel 文件
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('商机列表');

  // 标题行（中文列名，与契约一致）
  worksheet.columns = [
    { header: '客户名称', key: 'customerName', width: 15 },
    { header: '项目名称', key: 'projectName', width: 15 },
    { header: '预算金额范围', key: 'budgetRange', width: 15 },
    { header: '机构销售对接人', key: 'salesContact', width: 15 },
    { header: '机构FDE对接人', key: 'fdeContact', width: 15 },
    { header: '总部FDE负责人', key: 'hqFdeOwner', width: 15 },
    { header: '状态', key: 'status', width: 12 },
    { header: '亮点/智能体', key: 'agentHighlights', width: 30 },
  ];

  const rows = [
    {
      customerName: '客户A', projectName: '项目A', budgetRange: '100-200万',
      salesContact: '张飞', fdeContact: '李明', hqFdeOwner: '王强',
      status: '方案设计', agentHighlights: '智能客服Agent,数据分析助手',
    },
    {
      customerName: '客户B', projectName: '项目B', budgetRange: '200-500万',
      salesContact: '李志强', fdeContact: '赵伟', hqFdeOwner: '钱多',
      status: '商务谈判', agentHighlights: '智能客服智能体;文档助手bot',
    },
    {
      customerName: '客户C', projectName: '项目C', budgetRange: '50-100万',
      salesContact: '齐欢欢', fdeContact: '孙丽', hqFdeOwner: '周杰',
      status: '方案设计', agentHighlights: '数据分析Agent',
    },
    {
      customerName: '客户D', projectName: '项目D', budgetRange: '500万以上',
      salesContact: '吴刚', fdeContact: '郑华', hqFdeOwner: '冯雷',
      status: '签约完成', agentHighlights: '智能客服',
    },
    // 此行不在成员列表中，不应出现在集合A，但项目名称不与文件夹重合
    {
      customerName: '客户E', projectName: '项目X', budgetRange: '100-200万',
      salesContact: '陈明', fdeContact: '林芳', hqFdeOwner: '黄伟',
      status: '需求调研', agentHighlights: '数据分析',
    },
  ];

  for (const row of rows) {
    worksheet.addRow(row);
  }

  await workbook.xlsx.writeFile(excelPath);

  return { excelPath, projectFolderPath, dbPath };
}
