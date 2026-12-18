/**
 * Mock API — 在无后端时返回契约示例数据，用于组件渲染验证。
 */

import { MOCK_DELAY } from '../config';
import {
  mockOpportunities,
  mockStatusStats,
  mockAgentStats,
} from '../mock';
import type {
  OpportunityListResponse,
  UpdateRiskRequest,
  UpdateRiskResponse,
  StatusStatsResponse,
  AgentStatsResponse,
} from '../types';

function delay<T>(data: T, ms = MOCK_DELAY): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(data), ms));
}

export function mockFetchOpportunities(): Promise<OpportunityListResponse> {
  return delay(mockOpportunities);
}

export function mockUpdateRisk(
  payload: UpdateRiskRequest,
): Promise<UpdateRiskResponse> {
  return delay<UpdateRiskResponse>({
    customerName: payload.customerName,
    projectName: payload.projectName,
    riskContent: payload.riskContent,
    updatedAt: new Date().toISOString(),
  });
}

export function mockFetchStatusStats(): Promise<StatusStatsResponse> {
  return delay(mockStatusStats);
}

export function mockFetchAgentStats(): Promise<AgentStatsResponse> {
  return delay(mockAgentStats);
}
