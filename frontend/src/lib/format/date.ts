export const MARKET_TIME_ZONE = 'America/New_York';

const marketDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: MARKET_TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
});

export function formatMarketDate(date: Date): string {
  return marketDateFormatter.format(date);
}

export function formatTime(date: Date | number): string {
  return timeFormatter.format(date);
}
