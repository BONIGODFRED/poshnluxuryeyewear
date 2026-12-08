/** This Christmas's promotion uses Accra time (UTC), not the visitor's timezone. */
export const LETTER_PROMOTION_YEAR = 2026;

/** Returns the reveal day (1–6) only during midnight–12:05 a.m., December 20–25. */
export function getLetterPromotionDay(now: number): number | null {
  const date = new Date(now);
  const day = date.getUTCDate();
  if (
    date.getUTCFullYear() !== LETTER_PROMOTION_YEAR ||
    date.getUTCMonth() !== 11 ||
    day < 20 ||
    day > 25 ||
    date.getUTCHours() !== 0 ||
    date.getUTCMinutes() >= 5
  ) return null;
  return day - 19;
}