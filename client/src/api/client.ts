/**
 * 前端 API 客户端层
 *
 * 按 technical-contract.md 定义的 8 个 GET 接口封装请求。
 * 所有请求走相对路径 /api，开发时由 Vite 代理到 http://localhost:3000。
 */
import type {
  Announcement,
  AnnouncementListResponse,
  Document,
  DocumentListResponse,
  KbCategoryListResponse,
  KbEntry,
  KbEntryListResponse,
  DashboardStatsResponse,
  ApiError,
} from '../types';

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(url: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiRequestError(0, 'NETWORK_ERROR', '无法连接到服务器，请检查网络连接。');
  }

  if (!res.ok) {
    let body: ApiError | null = null;
    try {
      body = (await res.json()) as ApiError;
    } catch {
      // 响应体非 JSON
    }
    const code = body?.error?.code ?? 'UNKNOWN_ERROR';
    const message =
      body?.error?.message ?? `请求失败（HTTP ${res.status}）。`;
    throw new ApiRequestError(res.status, code, message);
  }

  return (await res.json()) as T;
}

/** GET /api/announcements — 公告列表，按 created_at 倒序 */
export function fetchAnnouncements(limit?: number): Promise<AnnouncementListResponse> {
  const params = new URLSearchParams();
  if (limit !== undefined) params.set('limit', String(limit));
  const qs = params.toString();
  return request<AnnouncementListResponse>(
    `/api/announcements${qs ? `?${qs}` : ''}`,
  );
}

/** GET /api/announcements/:id — 公告详情 */
export function fetchAnnouncementById(id: string): Promise<Announcement> {
  return request<Announcement>(`/api/announcements/${encodeURIComponent(id)}`);
}

/** GET /api/documents — 文档列表，按 created_at 倒序 */
export function fetchDocuments(limit?: number): Promise<DocumentListResponse> {
  const params = new URLSearchParams();
  if (limit !== undefined) params.set('limit', String(limit));
  const qs = params.toString();
  return request<DocumentListResponse>(
    `/api/documents${qs ? `?${qs}` : ''}`,
  );
}

/** GET /api/documents/:id — 文档详情 */
export function fetchDocumentById(id: string): Promise<Document> {
  return request<Document>(`/api/documents/${encodeURIComponent(id)}`);
}

/** GET /api/kb/categories — 知识库分类列表 */
export function fetchKbCategories(): Promise<KbCategoryListResponse> {
  return request<KbCategoryListResponse>('/api/kb/categories');
}

/** GET /api/kb/entries — 知识条目列表，按 created_at 倒序，支持 category_id 筛选 */
export function fetchKbEntries(
  categoryId?: string,
  limit?: number,
): Promise<KbEntryListResponse> {
  const params = new URLSearchParams();
  if (categoryId) params.set('category_id', categoryId);
  if (limit !== undefined) params.set('limit', String(limit));
  const qs = params.toString();
  return request<KbEntryListResponse>(
    `/api/kb/entries${qs ? `?${qs}` : ''}`,
  );
}

/** GET /api/kb/entries/:id — 知识条目详情 */
export function fetchKbEntryById(id: string): Promise<KbEntry> {
  return request<KbEntry>(`/api/kb/entries/${encodeURIComponent(id)}`);
}

/** GET /api/dashboard/stats — 数据看板统计数据 */
export function fetchDashboardStats(): Promise<DashboardStatsResponse> {
  return request<DashboardStatsResponse>('/api/dashboard/stats');
}
