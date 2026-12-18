/**
 * 前端契约类型定义
 *
 * 来源：docs/wi-t1000047/technical-contract.md —— GET /api/status 响应。
 * 前端不自行发明 API 行为，仅按技术契约消费服务状态数据。
 */

/** 服务运行状态枚举，与后端 /api/status 契约一致。 */
export type ServiceRuntimeStatus = "running" | "failed";

/**
 * GET /api/status 响应体。
 *
 * | 字段 | 类型 | 可空 | 说明 |
 * | --- | --- | --- | --- |
 * | status | string | 否 | 服务运行状态，枚举值：running、failed |
 * | url | string | 否 | 完整服务访问 URL（协议 + 主机 + 端口） |
 * | protocol | string | 否 | 协议类型，固定值 HTTP |
 * | port | number | 否 | 服务监听端口 |
 * | basePath | string | 否 | 基础访问路径，默认 / |
 */
export interface ServiceStatus {
  status: ServiceRuntimeStatus;
  url: string;
  protocol: string;
  port: number;
  basePath: string;
}
