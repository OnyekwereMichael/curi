/** Today's date in Nigeria, as YYYY-MM-DD. */
export const lagosDate = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(now);
