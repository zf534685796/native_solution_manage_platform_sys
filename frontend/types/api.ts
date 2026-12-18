// 前端 API 类型定义 — 周报模块
// 基于 docs/wi-t1000042/technical-contract.md 第 1.1 节接口定义，字段级细节的唯一来源。
// 仅契约化类型，不臆造 API 行为。

/**
 * 周报行项。
 * 对应 technical-contract.md WeeklyReportItem。
 */
export interface WeeklyReportItem {
  /** 行号 1…N，非空 */
  seq: number;
  /** 项目名称，非空 */
  projectName: string;
  /** 机构，未匹配时 "未匹配"，非空 */
  organization: string;
  /** "是" 或 "否"，非空 */
  includesLingeeAI: string;
  /** 销售人员，未匹配时 "未匹配"，非空 */
  salesPerson: string;
  /** 灵基FDE对接顾问，无人员时 "未配置"，非空 */
  fdeConsultants: string;
  /** 本周进展要点，无进展时 "本周未提交进展"，非空 */
  weeklyProgress: string;
  /** 风险关注点，无风险时 "未提及"，非空 */
  riskFocus: string;
  /** 下周推进计划，无计划时 "下周暂无明确计划"，非空 */
  nextWeekPlan: string;
}

/**
 * 周报响应体。
 * 对应 technical-contract.md WeeklyReportResponse。
 */
export interface WeeklyReportResponse {
  /** 本周时间范围 */
  weekRange: {
    /** 周一日期，格式 YYYY-MM-DD，非空 */
    start: string;
    /** 周日日期，格式 YYYY-MM-DD，非空 */
    end: string;
  };
  /** 按目录序号升序排列，非空数组（可能含空项） */
  items: WeeklyReportItem[];
  /** ISO 8601 时间戳，非空 */
  lastUpdated: string;
  /** true=数据源不可用，展示的是最近一次成功数据 */
  dataStale: boolean;
}

/**
 * 服务端内部错误响应体。
 * 对应 technical-contract.md 错误场景 500。
 */
export interface ApiErrorResponse {
  error: 'INTERNAL_ERROR';
  message: string;
}
