/** One item a day for everyone, changing at midnight in Lagos. */
export function lagosDay(now = new Date()): number {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(now);
  return Date.parse(date) / 86_400_000;
}

/** Index of today's item, or of the one from `daysAgo` days back. */
export function dailyIndex(length: number, daysAgo = 0, day = lagosDay()): number {
  return (((day - daysAgo) % length) + length) % length;
}
