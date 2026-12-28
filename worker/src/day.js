// The days of the server: always in UTC, as Cloudflare's free limits. One place, so the
// admin's check of a key's last day and the Lobby's check of its end agree on "today".

/**
 * The day of a moment in UTC; days written so compare as text.
 * @param {number} time milliseconds since 1970
 * @returns {string} `YYYY-MM-DD`
 */
export const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
