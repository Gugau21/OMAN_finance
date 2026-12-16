import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { StockTable } from '../components/StockTable';
import type { StockListItem } from '../model/stock';

const apple: StockListItem = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  stat: {
    price: 231.42,
    change: 1.87,
    changePercent: 0.81,
    volume: 1843200,
    timestamp: new Date('2026-10-29T17:07:00Z'),
  },
  sparkline: { points: [{ timestamp: new Date('2026-10-29T17:07:00Z'), price: 231.42 }] },
};

function renderTable(props: Partial<Parameters<typeof StockTable>[0]> = {}) {
  const onRetry = vi.fn();
  render(
    <MemoryRouter>
      <StockTable stocks={[apple]} isPending={false} error={null} onRetry={onRetry} {...props} />
    </MemoryRouter>,
  );
  return { onRetry };
}

describe('StockTable', () => {
  it('shows the loading skeleton while pending', () => {
    renderTable({ stocks: undefined, isPending: true });

    expect(document.querySelector('tbody[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByText('AAPL')).not.toBeInTheDocument();
  });

  it('shows the error state and calls onRetry', async () => {
    const { onRetry } = renderTable({ stocks: undefined, error: new Error('boom') });

    expect(screen.getByRole('alert')).toHaveTextContent('Data fetch failed');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it.each([null, []])('shows the empty state for %j', (stocks) => {
    renderTable({ stocks });

    expect(screen.getByText('No stocks available')).toBeInTheDocument();
  });

  it('renders a row per stock with a link to its detail page', () => {
    renderTable();

    expect(screen.getByRole('link', { name: 'AAPL' })).toHaveAttribute('href', '/stocks/AAPL');
    expect(screen.getByText('Apple Inc.')).toBeInTheDocument();
    expect(screen.getByText('$231.42')).toBeInTheDocument();
  });
});
