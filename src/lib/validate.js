/**
 * 请求参数校验工具。
 */

import { ApiError } from './errors.js';

/** UUID v4 正则表达式 */
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * 校验字符串是否为合法 UUID v4。
 *
 * @param {string} value - 待校验字符串
 * @returns {boolean}
 */
export function isUuidV4(value) {
  return typeof value === 'string' && UUID_V4_REGEX.test(value);
}

/**
 * 解析并校验 limit 查询参数。
 *
 * - 未提供时返回默认值 20
 * - 非数字或超出 1-100 范围时抛出 INVALID_PARAM
 *
 * @param {string|undefined} raw - 原始查询参数值
 * @param {number} [defaultValue=20] - 默认值
 * @param {number} [maxValue=100] - 最大值
 * @returns {number} 校验后的 limit 值
 * @throws {ApiError} 当参数非数字或超出范围
 */
export function parseLimit(raw, defaultValue = 20, maxValue = 100) {
  if (raw === undefined || raw === null || raw === '') {
    return defaultValue;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1 || num > maxValue) {
    throw new ApiError(
      'INVALID_PARAM',
      `limit 参数必须为 1 到 ${maxValue} 之间的整数`,
    );
  }
  return num;
}

/**
 * 校验 category_id 查询参数格式。
 *
 * - 未提供时返回 undefined（不筛选）
 * - 提供但非合法 UUID v4 时抛出 INVALID_PARAM
 *
 * @param {string|undefined} raw - 原始查询参数值
 * @returns {string|undefined}
 * @throws {ApiError} 当格式不合法
 */
export function parseCategoryId(raw) {
  if (raw === undefined || raw === null || raw === '') {
    return undefined;
  }
  if (!isUuidV4(raw)) {
    throw new ApiError('INVALID_PARAM', 'category_id 格式不合法');
  }
  return raw;
}
