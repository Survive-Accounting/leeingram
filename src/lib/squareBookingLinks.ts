// Square booking links for virtual tutoring, one per course level.
// Auto-infers the level from the numeric portion of a school's course code.

export const SQUARE_LINKS = {
  intro1:
    "https://book.squareup.com/appointments/30fvidwxlwh9vt/location/LY1BCZ6Q74JRF/services/TBQJ7LPAKECDWW6VNMKAR3TH",
  intro2:
    "https://book.squareup.com/appointments/30fvidwxlwh9vt/location/LY1BCZ6Q74JRF/services/ZAFY5HTHMXVJ6YLLB545Z32M",
  intermediate1:
    "https://book.squareup.com/appointments/30fvidwxlwh9vt/location/LY1BCZ6Q74JRF/services/IBNCFGAT47FXZ3K53GO3NYZO",
  intermediate2:
    "https://book.squareup.com/appointments/30fvidwxlwh9vt/location/LY1BCZ6Q74JRF/services/6THZHPJWVSECXUZTXWSUDDVC",
} as const;

export const SQUARE_FALLBACK_URL =
  "https://book.squareup.com/appointments/30fvidwxlwh9vt/location/LY1BCZ6Q74JRF";

/**
 * Infer Square link from a course code like "ACCY 201", "ACC 2301", "ACCT 302".
 *
 * Rule: take the last 3 digits of the first integer in the string.
 *   1xx -> Intro 1
 *   2xx -> Intro 2
 *   3xx -> Intermediate 1
 *   4xx -> Intermediate 2
 *
 * Returns null if no number is present or it doesn't bucket cleanly.
 */
export function getSquareLinkForCourseCode(code: string): string | null {
  if (!code) return null;
  const match = code.match(/\d+/);
  if (!match) return null;
  const num = match[0];
  // Use last 3 digits (e.g. "2301" -> "301", "201" -> "201").
  const lastThree = num.length >= 3 ? num.slice(-3) : num.padStart(3, "0");
  const firstDigit = lastThree[0];
  switch (firstDigit) {
    case "1":
      return SQUARE_LINKS.intro1;
    case "2":
      return SQUARE_LINKS.intro2;
    case "3":
      return SQUARE_LINKS.intermediate1;
    case "4":
      return SQUARE_LINKS.intermediate2;
    default:
      return null;
  }
}
