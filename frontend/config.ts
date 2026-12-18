/**
 * 应用配置 — 统一前端配置（API 基址等）。
 *
 * 合并 wi-t1000040 商机模块与 wi-t1000042 周报模块的前端配置。
 */

/** API 基址，开发态经 Vite 代理指向后端（默认空串即同源） */
export const API_BASE = import.meta.env.VITE_API_BASE ?? '';

/** 是否启用 Mock 数据（开发态组件验证用） */
export const USE_MOCK =
  import.meta.env.VITE_USE_MOCK === 'true' ||
  import.meta.env.DEV === true;

/** Mock 延迟（ms），模拟网络请求 */
export const MOCK_DELAY = 300;
