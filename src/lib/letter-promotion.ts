/** This Christmas's promotion uses Accra time (UTC), not the visitor's timezone. */
export const LETTER_PROMOTION_YEAR = 2026;

const PROMOTION_LETTERS = "POSH EYEWEAR N LUXURY".replaceAll(" ", "");

/** Only the current day's three letters are returned, never missed or future reveals. */
export function getLetterPromotionReveal(now: number): { day: number; letters: string } | null {
  const day = getLetterPromotionDay(now);
  if (day === null) return null;
  return { day, letters: PROMOTION_LETTERS.slice((day - 1) * 3, day * 3) };
}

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