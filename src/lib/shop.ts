// Opening hours (Accra, UTC+0). 0 = Sunday ... 6 = Saturday.
// Mon–Fri 9:00–18:00, Sat 12:00–18:00, Sun closed.
export const OPENING_HOURS: Record<number, { open: number; close: number } | null> = {
  0: null, // Sunday — closed
  1: { open: 9, close: 18 },
  2: { open: 9, close: 18 },
  3: { open: 9, close: 18 },
  4: { open: 9, close: 18 },
  5: { open: 9, close: 18 },
  6: { open: 12, close: 18 }, // Saturday
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function fmtHour(h: number) {
  const period = h >= 12 ? "pm" : "am";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}${period}`;
}

/**
 * Returns the live open/closed status for Poshnluxury in Lashibi, Accra.
 * Accra is UTC+0, so we use the user's local time (also fine for a Ghanaian
 * audience) but normalise to Accra by deriving from UTC.
 */
export function getShopStatus(now = new Date()): {
  open: boolean;
  label: string;
} {
  // Accra is UTC+0, so the UTC day/hour is the Accra day/hour.
  const day = now.getUTCDay();
  const hour = now.getUTCHours();
  const minutes = now.getUTCMinutes();
  const nowMins = hour * 60 + minutes;

  const today = OPENING_HOURS[day];
  if (today) {
    const openMins = today.open * 60;
    const closeMins = today.close * 60;
    if (nowMins >= openMins && nowMins < closeMins) {
      return { open: true, label: `Open · closes ${fmtHour(today.close)}` };
    }
    if (nowMins < openMins) {
      return { open: false, label: `Opens ${fmtHour(today.open)} ${DAY_NAMES[day]}` };
    }
  }

  // Closed now — find the next open day.
  for (let i = 1; i <= 7; i++) {
    const nextDay = (day + i) % 7;
    const hrs = OPENING_HOURS[nextDay];
    if (hrs) {
      // Same-day tomorrow is just the day name; further out, show the weekday.
      const label =
        i === 1
          ? `Opens ${fmtHour(hrs.open)} ${DAY_NAMES[nextDay]}`
          : `Opens ${fmtHour(hrs.open)} ${DAY_NAMES[nextDay]}`;
      return { open: false, label: `Opens ${fmtHour(hrs.open)} ${DAY_NAMES[nextDay]}` };
    }
  }
  return { open: false, label: "Closed" };
}

export const PHONE = "0508041316";
export const WHATSAPP = "233508041316";
export const DIRECTIONS_URL =
  "https://www.google.com/maps/search/?api=1&query=Poshnluxury+eyewear+Lashibi+Accra";

export const SOCIALS = [
  { name: "Instagram", url: "https://www.instagram.com/poshnluxury_eyewear" },
  { name: "TikTok", url: "https://www.tiktok.com/@poshnluxury_eyewear" },
  { name: "Snapchat", url: "https://www.snapchat.com/add/poshnluxury_eyewear" },
  { name: "Facebook", url: "https://www.facebook.com/poshnluxuryeyewear" },
];
