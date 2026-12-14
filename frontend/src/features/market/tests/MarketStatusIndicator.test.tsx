import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MarketStatusIndicator } from '../components/MarketStatusIndicator';
import type { MarketStatus } from '../model/market';

function createStatus(isOpen: boolean): MarketStatus {
  return {
    timestamp: new Date('2026-10-29T17:08:00Z'),
    isOpen,
    nextOpen: new Date('2026-10-30T13:30:00Z'),
    nextClose: new Date('2026-10-29T20:00:00Z'),
  };
}

describe('MarketStatusIndicator', () => {
  it('shows a loading label while pending', () => {
    render(<MarketStatusIndicator status={undefined} isPending error={null} />);

    expect(screen.getByText('Loading status…')).toBeInTheDocument();
  });

  it.each([
    [true, 'US markets open'],
    [false, 'US markets closed'],
  ])('shows the open state %s with the trading date', (isOpen, label) => {
    render(<MarketStatusIndicator status={createStatus(isOpen)} isPending={false} error={null} />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText('Thursday, October 29, 2026')).toBeInTheDocument();
  });

  it('shows an error label instead of stale status data', () => {
    render(
      <MarketStatusIndicator
        status={createStatus(true)}
        isPending={false}
        error={new Error('boom')}
      />,
    );

    expect(screen.getByText('Could not load market status')).toBeInTheDocument();
    expect(screen.queryByText('US markets open')).not.toBeInTheDocument();
    expect(screen.queryByText('Thursday, October 29, 2026')).not.toBeInTheDocument();
  });

  it('shows unavailable when there is no data and no error', () => {
    render(<MarketStatusIndicator status={null} isPending={false} error={null} />);

    expect(screen.getByText('Market status unavailable')).toBeInTheDocument();
  });
});
