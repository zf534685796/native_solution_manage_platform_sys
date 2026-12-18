// ExcelReader — 使用 exceljs 解析《FDE客户名单盘点.xlsx》，按中文列名映射

import ExcelJS from 'exceljs';
import type { ExcelRow } from '../types.js';

/** Excel 列标题到属性的映射 */
const COLUMN_MAP: Record<string, keyof ExcelRow> = {
  '客户名称': 'customerName',
  '项目名称': 'projectName',
  '预算金额范围': 'budgetRange',
  '机构销售对接人': 'salesContact',
  '机构FDE对接人': 'fdeContact',
  '总部FDE负责人': 'hqFdeOwner',
  '状态': 'status',
  '亮点/智能体': 'agentHighlights',
};

export class ExcelReader {
  /**
   * 读取 Excel 文件并解析为结构化行数据数组。
   * @param excelPath Excel 文件绝对路径
   * @returns 解析后的行数据数组
   * @throws 文件不存在或读取失败时抛出 Error
   */
  async read(excelPath: string): Promise<ExcelRow[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(excelPath);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return [];
    }

    // 第一行为标题行，建立列名→列索引映射
    const headerRow = worksheet.getRow(1);
    const colIndexMap: Record<number, keyof ExcelRow> = {};
    headerRow.eachCell((cell, colNumber) => {
      const title = String(cell.value ?? '').trim();
      const prop = COLUMN_MAP[title];
      if (prop) {
        colIndexMap[colNumber] = prop;
      }
    });

    const rows: ExcelRow[] = [];
    // 从第二行开始读取数据
    for (let rowNum = 2; rowNum <= worksheet.rowCount; rowNum++) {
      const row = worksheet.getRow(rowNum);
      const rowData: ExcelRow = {
        customerName: '',
        projectName: '',
        budgetRange: '',
        salesContact: '',
        fdeContact: '',
        hqFdeOwner: '',
        status: '',
        agentHighlights: '',
      };

      let hasData = false;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const prop = colIndexMap[colNumber];
        if (prop) {
          const value = cell.value;
          rowData[prop] = value == null ? '' : String(value).trim();
          if (rowData[prop]) hasData = true;
        }
      });

      // 跳过完全空行
      if (hasData) {
        rows.push(rowData);
      }
    }

    return rows;
  }
}
