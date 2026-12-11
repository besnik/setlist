// The backup reminder (product spec import-export.md, "Backup reminder (M101)"): when
// the Songs screen reminds the user to back up, and what it says. Pure rules, no
// storage (the state is kept by data/settings-repository.js): reading the stored
// state, how a change, a backup and Not now change it, and whether the reminder is due.
//
// The state holds three times (milliseconds since 1970, or null): the last backup,
// the first change of the songs or setlists since then (null: nothing changed), and
// the last Not now.

/** The reminder shows once this many whole days have passed since the reference time. */
export const BACKUP_REMINDER_DAYS = 30;

/** Not now hides the reminder for this many days. */
export const BACKUP_SNOOZE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * @typedef {object} BackupState
 * @property {number | null} lastBackupAt when Back up everything last sent the file out
 * @property {number | null} changedAt the first change of the data since then (null: none)
 * @property {number | null} snoozedAt when Not now was last tapped
 */

/** No backup, no change, no Not now: the state of a new install and after Reset data. */
export const NO_BACKUP_STATE = Object.freeze({ lastBackupAt: null, changedAt: null, snoozedAt: null });

/**
 * The state in stored text. Each time that is not a finite number counts as none;
 * no text, not JSON or the wrong shape give NO_BACKUP_STATE: the reminder is a
 * convenience, never worth an error.
 * @param {string | null} text
 * @returns {BackupState}
 */
export function readBackupState(text) {
  let value;
  try {
    value = JSON.parse(text ?? 'null');
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error; // not JSON: nothing stored
    return NO_BACKUP_STATE;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return NO_BACKUP_STATE;
  const time = (field) => (Number.isFinite(value[field]) ? value[field] : null);
  return { lastBackupAt: time('lastBackupAt'), changedAt: time('changedAt'), snoozedAt: time('snoozedAt') };
}

/**
 * The state after a change of the data at `now`: the first change since the last
 * backup is kept while later changes follow.
 * @param {BackupState} state
 * @param {number} now
 * @returns {BackupState}
 */
export function withChange(state, now) {
  return state.changedAt === null ? { ...state, changedAt: now } : state;
}

/**
 * The state after Back up everything sent the file out at `now`: nothing changed
 * since, and an earlier Not now no longer counts.
 * @param {number} now
 * @returns {BackupState}
 */
export function afterBackup(now) {
  return { lastBackupAt: now, changedAt: null, snoozedAt: null };
}

/**
 * The state after Not now at `now`.
 * @param {BackupState} state
 * @param {number} now
 * @returns {BackupState}
 */
export function withSnooze(state, now) {
  return { ...state, snoozedAt: now };
}

/**
 * Whether the reminder shows now, and the whole days since the last backup. Due when
 * the data changed since the last backup, and 30 days or more have passed since the
 * reference time — the last backup, or the first change when there has been none — and
 * Not now was not tapped in the last 7 days. A clock before the reference time shows
 * nothing; a clock before the last Not now no longer hides it.
 * @param {BackupState} state
 * @param {number} now
 * @returns {{ due: boolean, days: number | null }} days: since the last backup; null
 *   when there has been none
 */
export function backupReminder({ lastBackupAt, changedAt, snoozedAt }, now) {
  const days = lastBackupAt === null ? null : wholeDays(lastBackupAt, now);
  if (changedAt === null) return { due: false, days };
  const reference = lastBackupAt ?? changedAt;
  if (now < reference || wholeDays(reference, now) < BACKUP_REMINDER_DAYS) return { due: false, days };
  const snoozed = snoozedAt !== null && snoozedAt <= now && wholeDays(snoozedAt, now) < BACKUP_SNOOZE_DAYS;
  return { due: !snoozed, days };
}

/**
 * The reminder's title: "Last backup: 42 days ago", "Last backup: 1 day ago" or
 * "No backup yet".
 * @param {number | null} days whole days since the last backup; null when none
 * @returns {string}
 */
export function backupReminderTitle(days) {
  if (days === null) return 'No backup yet';
  return `Last backup: ${days} ${days === 1 ? 'day' : 'days'} ago`;
}

// Whole days (of 24 hours) from `from` to `to`.
function wholeDays(from, to) {
  return Math.floor((to - from) / DAY_MS);
}
