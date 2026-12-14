// The time of a change (product spec sync.md, "Merge"): every song and setlist has a
// time of its last change, and a deleted one leaves a deletion mark with the time of
// the delete. A new time is always later than the time stored before it — at least
// 1 ms — even when the device's clock is behind (another device, or this one before
// its clock was set back), so the merge of a sync can always tell which came last.
// Pure: the caller passes the moment `now`.

/**
 * The fixed old time the sample songs and the sample setlist are saved with, as added
 * and last changed (sync.md, "Reset data and samples"): untouched samples never win
 * over a song changed or deleted on another device, and the merge of a sync knows an
 * untouched sample by it (domain/sync-merge.js).
 */
export const SAMPLE_TIME = '2000-01-01T00:00:00.000Z';

/**
 * The time to store for a change made at `now`: `now`, or 1 ms after the latest of
 * the earlier times when `now` is not later than it. Earlier times that are missing
 * or not a date (a damaged record) are left out.
 * @param {string} now an ISO date-time, the device's clock
 * @param {...(string | undefined)} earlier the times stored before: the record's
 *   last change, its deletion mark
 * @returns {string} an ISO date-time
 */
export function changeTime(now, ...earlier) {
  let time = Date.parse(now);
  if (Number.isNaN(time)) throw new TypeError('changeTime: now is not a date');
  for (const value of earlier) {
    const before = typeof value === 'string' ? Date.parse(value) : Number.NaN;
    if (!Number.isNaN(before) && before >= time) time = before + 1;
  }
  return new Date(time).toISOString();
}
