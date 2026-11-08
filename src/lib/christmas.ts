/** Seasonal dates use Accra time (UTC). December 1 is the owner's explicit start date. */
export function isChristmasSeason(now: number = Date.now()): boolean {
  return new Date(now).getUTCMonth() === 11;
}