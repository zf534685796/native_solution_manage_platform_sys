/**
 * 应用配置
 */

/** 是否启用 Mock 数据（开发态组件验证用） */
export const USE_MOCK =
  import.meta.env.VITE_USE_MOCK === 'true' ||
  import.meta.env.DEV === true;

/** Mock 延迟（ms），模拟网络请求 */
export const MOCK_DELAY = 300;
