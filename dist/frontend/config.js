/**
 * 应用配置 — 统一前端配置（API 基址等）。
 *
 * 合并 wi-t1000040 商机模块与 wi-t1000042 周报模块的前端配置。
 */
/** API 基址，同源访问（默认空串即当前域） */
export const API_BASE = import.meta.env.VITE_API_BASE ?? '';
/** 是否启用 Mock 数据（仅显式设置 VITE_USE_MOCK=true 时启用） */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
/** Mock 延迟（ms），模拟网络请求 */
export const MOCK_DELAY = 300;
//# sourceMappingURL=config.js.map