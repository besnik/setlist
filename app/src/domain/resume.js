// Where a setlist was left in play mode (product spec play-mode.md, "Continue"): per
// setlist the song that was shown last and when. Pure rules, no storage (the repository
// is data/settings-repository.js): reading what is stored, the 12-hour lifetime and
// which song the Setlist screen marks and which one its keys start at. A place is never
// cleared: after 12 hours it stops counting, and on the first or the last song it is no place
// to continue from, only where the keys start right after play mode.

/** How long a place is kept after the last move in play mode. */
export const RESUME_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/**
 * @typedef {object} Resume
 * @property {string} setlistId
 * @property {string} songId
 * @property {number} at milliseconds since 1970 of the last move
 */

/**
 * The places in stored text: only valid ones, and not older than 12 hours (nor from the
 * future, e.g. after the clock was set back). Anything else (no text, not JSON, the
 * wrong shape) gives no places: a place is a convenience, never worth an error.
 * @param {string | null} text
 * @param {number} now
 * @returns {Resume[]}
 */
export function readResumes(text, now) {
  let list;
  try {
    list = JSON.parse(text ?? '[]');
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error; // not JSON: no places
    return [];
  }
  if (!Array.isArray(list)) return [];
  return list.filter(
    (item) =>
      item !== null &&
      typeof item === 'object' &&
      typeof item.setlistId === 'string' &&
      typeof item.songId === 'string' &&
      Number.isFinite(item.at) &&
      item.at <= now &&
      now - item.at < RESUME_MAX_AGE_MS,
  ).map(({ setlistId, songId, at }) => ({ setlistId, songId, at }));
}

/**
 * The places with this one set (the others of the same setlist replaced).
 * @param {Resume[]} resumes
 * @param {Resume} resume
 * @returns {Resume[]}
 */
export function withResume(resumes, resume) {
  return [...resumes.filter((item) => item.setlistId !== resume.setlistId), resume];
}

/**
 * The id of the song to continue with, or null. The place counts only when its song is
 * still in the setlist and is neither the first one (Continue would do what Play does)
 * nor the last one (the setlist was played to its end).
 * @param {Resume | null} resume this setlist's place
 * @param {{ id: string }[]} songs the setlist's songs that exist, in order
 * @returns {string | null}
 */
export function continueSongId(resume, songs) {
  if (!resume) return null;
  const index = songs.findIndex((song) => song.id === resume.songId);
  return index > 0 && index < songs.length - 1 ? resume.songId : null;
}

/**
 * The id of the song the keys start at on the Setlist screen (keyboard-and-pedal.md, "Choosing
 * in a list"): right after play mode the song it showed last, wherever it is in the setlist;
 * else the song to continue with; else the first one. Null for an empty setlist.
 * @param {Resume | null} resume this setlist's place
 * @param {{ id: string }[]} songs the setlist's songs that exist, in order
 * @param {boolean} played play mode of this setlist was shown right before
 * @returns {string | null}
 */
export function startSongId(resume, songs, played) {
  if (played && songs.some((song) => song.id === resume?.songId)) return resume.songId;
  return continueSongId(resume, songs) ?? songs[0]?.id ?? null;
}
