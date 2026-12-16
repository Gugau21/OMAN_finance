const cell = 'px-4 py-4';

export const stockColumnClasses = {
  company: `${cell} text-left`,
  price: `${cell} text-right`,
  change: `${cell} hidden text-right md:table-cell`,
  changePercent: `${cell} text-right`,
  volume: `${cell} hidden text-right md:table-cell`,
  trend: `${cell} hidden sm:table-cell`,
} as const;

export const STOCK_TABLE_COLUMN_COUNT = 6;
