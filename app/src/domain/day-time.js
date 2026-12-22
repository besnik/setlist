// A day and time in words, in the device's time zone, for the lines that say when
// something happened (the last sync, the versions of a sync conflict, the guest setlist).
// Pure logic: the current time is passed in.

/** The names of the months. */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** @param {number} value */
export const twoDigits = (value) => String(value).padStart(2, '0');

/**
 * "today at 18:04", "12 December at 18:04" (this year) or "12 December 2025 at 18:04".
 * @param {string} dateTime an ISO date-time
 * @param {Date} now
 * @returns {string}
 */
export function dayAndTime(dateTime, now) {
  const time = new Date(dateTime);
  const clock = `${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`;
  const sameYear = time.getFullYear() === now.getFullYear();
  if (sameYear && time.getMonth() === now.getMonth() && time.getDate() === now.getDate()) return `today at ${clock}`;
  return `${time.getDate()} ${MONTHS[time.getMonth()]}${sameYear ? '' : ` ${time.getFullYear()}`} at ${clock}`;
}
