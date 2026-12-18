/**
 * 统一错误响应工具。
 *
 * 所有错误响应使用统一 JSON 结构：
 * { error: { code, message } }
 *
 * 错误码表：
 * - NOT_FOUND       (404) 请求的资源不存在
 * - INVALID_PARAM   (400) 请求参数格式错误或超出范围
 * - INTERNAL_ERROR  (500) 服务端内部错误
 */

/** @typedef {('NOT_FOUND'|'INVALID_PARAM'|'INTERNAL_ERROR')} ErrorCode */

/** @type {Record<ErrorCode, number>} */
const STATUS_BY_CODE = {
  NOT_FOUND: 404,
  INVALID_PARAM: 400,
  INTERNAL_ERROR: 500,
};

/**
 * 构造统一错误响应。
 *
 * @param {import('hono').Context} c - Hono 上下文
 * @param {ErrorCode} code - 错误码
 * @param {string} message - 人类可读的错误描述
 * @returns {import('hono').Context} 返回 JSON 响应
 */
export function errorResponse(c, code, message) {
  const status = STATUS_BY_CODE[code] ?? 500;
  return c.json({ error: { code, message } }, status);
}

/**
 * 创建一个 ApiError 实例，便于在路由中 throw 后统一捕获。
 */
export class ApiError extends Error {
  /**
   * @param {ErrorCode} code - 错误码
   * @param {string} message - 错误描述
   */
  constructor(code, message) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}
