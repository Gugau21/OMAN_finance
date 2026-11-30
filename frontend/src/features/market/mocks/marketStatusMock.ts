import { type MockScenario, waitForever, getConfiguredScenario } from '../../../data/dataSource';
import type { GetMarketStatusResponse } from '../api/marketStatusDto';

const mockMarketStatus: GetMarketStatusResponse = {
  timestamp: '2026-10-29T13:08:00-04:00',
  isOpen: true,
  nextOpen: '2026-10-30T09:30:00-04:00',
  nextClose: '2026-10-29T16:00:00-04:00',
};

export async function getMockMarketStatus(
  scenario: MockScenario = getConfiguredScenario('marketStatus'),
  signal?: AbortSignal,
): Promise<GetMarketStatusResponse | null> {
  if (scenario === 'empty') {
    return null;
  }

  if (scenario === 'error') {
    throw new Error('Market status mock request failed');
  }

  if (scenario === 'loading') {
    return waitForever(signal);
  }

  return mockMarketStatus;
}
