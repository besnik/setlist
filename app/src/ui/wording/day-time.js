// A day and time in words, in the device's time zone and the language shown, for the lines
// that say when something happened (the last sync, the versions of a sync conflict, the
// guest setlist, a song's dates) or will happen (the end of a live room). The current time
// is passed in; the dates are ISO date-times already checked (isDateTime).

import { dateText, t } from '../texts.js';

/** "12 December" this year, "12 December 2025" any other. */
const dayText = (/** @type {Date} */ day, /** @type {Date} */ now) =>
  dateText(day, { day: 'numeric', month: 'long', ...(day.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });

/** "18:04", in 24 hours in every language. */
const clockText = (/** @type {Date} */ time) => dateText(time, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Whether a time is on the day so many days after today (0: today, -1: yesterday). */
const isDay = (/** @type {Date} */ time, /** @type {Date} */ now, /** @type {number} */ days) =>
  time.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() + days).toDateString();

/**
 * "today at 18:04", "tomorrow at 18:04" (when a live room ends), "12 December at 18:04" (this year) or "12 December 2025 at 18:04".
 * @param {string} dateTime an ISO date-time
 * @param {Date} now
 * @returns {string}
 */
export function dayAndTime(dateTime, now) {
  const day = new Date(dateTime);
  const time = clockText(day);
  if (isDay(day, now, 0)) return t('time.todayAt', { time });
  if (isDay(day, now, 1)) return t('time.tomorrowAt', { time });
  return t('time.dateAt', { date: dayText(day, now), time });
}

/**
 * The time of a version in a sync conflict: "today 18:04", "yesterday 21:10",
 * "12 December 18:04" (this year) or "12 December 2025 18:04".
 * @param {string} updatedAt an ISO date-time
 * @param {Date} now
 * @returns {string}
 */
export function versionTime(updatedAt, now) {
  const day = new Date(updatedAt);
  const time = clockText(day);
  if (isDay(day, now, 0)) return t('time.today', { time });
  if (isDay(day, now, -1)) return t('time.yesterday', { time });
  return t('time.date', { date: dayText(day, now), time });
}

/**
 * A date alone, short: "12 Dec 2026".
 * @param {string} dateTime an ISO date-time
 * @returns {string}
 */
export const shortDate = (dateTime) => dateText(new Date(dateTime), { day: 'numeric', month: 'short', year: 'numeric' });
