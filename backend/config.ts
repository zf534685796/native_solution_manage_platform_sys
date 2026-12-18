// 环境配置
// 基于 architecture-baseline.md 第 1.5 节运行约定

/** 数据源根目录 */
export const DATA_SOURCE_DIR =
  process.env.DATA_SOURCE_DIR ||
  'D:\\【04】2027年管理例行事项\\2026年12月重点跟进项目';

/** 后端服务端口 */
export const PORT = parseInt(process.env.PORT || '3000', 10);

/** 数据刷新周期（毫秒），默认 30 分钟 */
export const REFRESH_INTERVAL_MS = parseInt(
  process.env.REFRESH_INTERVAL_MS || '1800000',
  10,
);
