import type { ReactNode } from 'react';
import type { Trend } from '../format/number';

const trendClasses: Record<Trend, string> = {
  up: 'text-gain',
  down: 'text-loss',
  flat: 'text-gray-600',
};

type TrendTextProps = {
  trend: Trend;
  children: ReactNode;
  className?: string;
};

export function TrendText({ trend, children, className = '' }: TrendTextProps) {
  return <span className={`${trendClasses[trend]} ${className}`}>{children}</span>;
}
