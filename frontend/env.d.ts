/// <reference types="vite/client" />

/**
 * Vite 环境变量类型声明（import.meta.env）。
 * vite/client 提供 DEV/PROD/SSR 等内置变量，此处补充自定义变量。
 */

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_USE_MOCK?: string;
}
