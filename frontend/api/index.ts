/**
 * 统一数据源门面 — 根据 USE_MOCK 切换真实 API 与 Mock API。
 */

import { USE_MOCK } from '../config';
import type {
  OpportunityListResponse,
  UpdateRiskRequest,
  UpdateRiskResponse,
  StatusStatsResponse,
  AgentStatsResponse,
} from '../types';
import {
  fetchOpportunities,
  updateRisk,
  fetchStatusStats,
  fetchAgentStats,
} from './client';
import {
  mockFetchOpportunities,
  mockUpdateRisk,
  mockFetchStatusStats,
  mockFetchAgentStats,
} from './mockApi';

export function getOpportunities(): Promise<OpportunityListResponse> {
  return USE_MOCK ? mockFetchOpportunities() : fetchOpportunities();
}

export function saveRisk(
  payload: UpdateRiskRequest,
): Promise<UpdateRiskResponse> {
  return USE_MOCK ? mockUpdateRisk(payload) : updateRisk(payload);
}

export function getStatusStats(): Promise<StatusStatsResponse> {
  return USE_MOCK ? mockFetchStatusStats() : fetchStatusStats();
}

export function getAgentStats(): Promise<AgentStatsResponse> {
  return USE_MOCK ? mockFetchAgentStats() : fetchAgentStats();
}
