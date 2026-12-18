// API 客户端 — 所有 /api 接口的 fetch 封装
// 字段与路径以 technical-contract.md 为唯一来源

import type {
  OpportunityResponse,
  RiskSaveRequest,
  RiskSaveResponse,
  StatusStatsResponse,
  AgentStatsResponse,
  WeeklyReportResponse,
  Announcement,
  DocumentItem,
  KbCategory,
  KbEntry,
  DashboardStats,
  ErrorResponse,
} from '../types';

const API_BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = body as ErrorResponse;
    throw new Error(err.message || `请求失败 (${res.status})`);
  }
  return body as T;
}

// ========== 商机 ==========

export function fetchOpportunities(): Promise<OpportunityResponse> {
  return request<OpportunityResponse>('/opportunities');
}

export function saveRisk(data: RiskSaveRequest): Promise<RiskSaveResponse> {
  return request<RiskSaveResponse>('/opportunities/risk', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function fetchStatusStats(): Promise<StatusStatsResponse> {
  return request<StatusStatsResponse>('/opportunities/stats/status');
}

export function fetchAgentStats(): Promise<AgentStatsResponse> {
  return request<AgentStatsResponse>('/opportunities/stats/agents');
}

// ========== 周报 ==========

export function fetchWeeklyReport(): Promise<WeeklyReportResponse> {
  return request<WeeklyReportResponse>('/weekly-report');
}

// ========== 门户 ==========

export function fetchAnnouncements(limit?: number): Promise<{ items: Announcement[] }> {
  const q = limit !== undefined ? `?limit=${limit}` : '';
  return request(`/announcements${q}`);
}

export function fetchAnnouncementDetail(id: string): Promise<Announcement> {
  return request<Announcement>(`/announcements/${id}`);
}

export function fetchDocuments(limit?: number): Promise<{ items: DocumentItem[] }> {
  const q = limit !== undefined ? `?limit=${limit}` : '';
  return request(`/documents${q}`);
}

export function fetchDocumentDetail(id: string): Promise<DocumentItem> {
  return request<DocumentItem>(`/documents/${id}`);
}

export function fetchKbCategories(): Promise<{ items: KbCategory[] }> {
  return request('/kb/categories');
}

export function fetchKbEntries(categoryId?: string, limit?: number): Promise<{ items: KbEntry[] }> {
  const params: string[] = [];
  if (categoryId) params.push(`category_id=${encodeURIComponent(categoryId)}`);
  if (limit !== undefined) params.push(`limit=${limit}`);
  const q = params.length > 0 ? `?${params.join('&')}` : '';
  return request(`/kb/entries${q}`);
}

export function fetchKbEntryDetail(id: string): Promise<KbEntry> {
  return request<KbEntry>(`/kb/entries/${id}`);
}

export function fetchDashboardStats(): Promise<DashboardStats> {
  return request<DashboardStats>('/dashboard/stats');
}
