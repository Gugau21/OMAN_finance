import { getTrend } from './trend';

describe('getTrend', () => {
  it('derives the trend from the change sign', () => {
    expect(getTrend(1)).toBe('up');
    expect(getTrend(-1)).toBe('down');
    expect(getTrend(0)).toBe('flat');
  });
});
