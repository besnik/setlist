// The backup reminder's rule (product spec import-export.md, "Backup reminder (M101)";
// domain/backup-reminder.js): when it is due, the 30-day edge, a missing backup, a
// clock before the reference time, Not now for 7 days, the stored state and the title.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NO_BACKUP_STATE,
  afterBackup,
  backupReminder,
  backupReminderTitle,
  readBackupState,
  withChange,
  withSnooze,
} from '../../../app/src/domain/backup-reminder.js';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.parse('2026-10-01T12:00:00.000Z');
const state = (fields) => ({ ...NO_BACKUP_STATE, ...fields });

// Rule: nothing changed since the last backup → no reminder, however old the backup is;
// also nothing at all (a new install, after Reset data).
test('no change, no reminder', () => {
  assert.deepEqual(backupReminder(NO_BACKUP_STATE, T0 + 400 * DAY), { due: false, days: null });
  assert.deepEqual(backupReminder(state({ lastBackupAt: T0 }), T0 + 400 * DAY), { due: false, days: 400 });
});

// Rule: changed and 30 days or more since the last backup → due; 29 days and a bit → not.
test('the 30-day edge after a backup', () => {
  const changed = state({ lastBackupAt: T0, changedAt: T0 + DAY });
  assert.deepEqual(backupReminder(changed, T0 + 30 * DAY - 1), { due: false, days: 29 });
  assert.deepEqual(backupReminder(changed, T0 + 30 * DAY), { due: true, days: 30 });
  assert.deepEqual(backupReminder(changed, T0 + 42 * DAY + 5000), { due: true, days: 42 });
});

// Rule: no backup yet → the reference is the first change; days is null ("No backup yet").
test('no backup yet counts from the first change', () => {
  const changed = state({ changedAt: T0 });
  assert.deepEqual(backupReminder(changed, T0 + 29 * DAY), { due: false, days: null });
  assert.deepEqual(backupReminder(changed, T0 + 35 * DAY), { due: true, days: null });
});

// Rule: a clock before the reference time (the backup or the first change) → no reminder.
test('a clock before the reference time shows nothing', () => {
  assert.equal(backupReminder(state({ lastBackupAt: T0, changedAt: T0 }), T0 - DAY).due, false);
  assert.equal(backupReminder(state({ changedAt: T0 }), T0 - 40 * DAY).due, false);
});

// Rule: Not now hides it for 7 days; then it shows again while still due. A clock before
// the Not now no longer hides it.
test('Not now hides the reminder for 7 days', () => {
  const due = state({ lastBackupAt: T0, changedAt: T0 + DAY });
  const snoozed = withSnooze(due, T0 + 40 * DAY);
  assert.equal(backupReminder(snoozed, T0 + 40 * DAY).due, false);
  assert.equal(backupReminder(snoozed, T0 + 47 * DAY - 1).due, false);
  assert.equal(backupReminder(snoozed, T0 + 47 * DAY).due, true);
  assert.equal(backupReminder(snoozed, T0 + 39 * DAY).due, true);
});

// Rules: the first change since the backup is kept while later changes follow; a backup
// clears the change and Not now; a change after it counts from the backup.
test('a change, a backup and a change again', () => {
  const first = withChange(NO_BACKUP_STATE, T0);
  assert.deepEqual(first, state({ changedAt: T0 }));
  assert.equal(withChange(first, T0 + DAY), first);
  const backedUp = afterBackup(T0 + 10 * DAY);
  assert.deepEqual(backedUp, { lastBackupAt: T0 + 10 * DAY, changedAt: null, snoozedAt: null });
  const again = withChange(backedUp, T0 + 11 * DAY);
  assert.equal(backupReminder(again, T0 + 39 * DAY).due, false);
  assert.deepEqual(backupReminder(again, T0 + 40 * DAY), { due: true, days: 30 });
});

// Reading the stored text: valid times kept, anything else counts as none.
test('the stored state is read safely', () => {
  assert.deepEqual(readBackupState(null), NO_BACKUP_STATE);
  assert.deepEqual(readBackupState('not json'), NO_BACKUP_STATE);
  assert.deepEqual(readBackupState('[1,2]'), NO_BACKUP_STATE);
  assert.deepEqual(readBackupState('7'), NO_BACKUP_STATE);
  assert.deepEqual(readBackupState(JSON.stringify({ lastBackupAt: T0, changedAt: 'x', snoozedAt: null })), state({ lastBackupAt: T0 }));
  assert.deepEqual(readBackupState(JSON.stringify(state({ changedAt: T0, snoozedAt: T0 + DAY }))), state({ changedAt: T0, snoozedAt: T0 + DAY }));
});

// Rule: the title says how long ago the last backup was, or that there is none.
test('the title', () => {
  assert.equal(backupReminderTitle(42), 'Last backup: 42 days ago');
  assert.equal(backupReminderTitle(1), 'Last backup: 1 day ago');
  assert.equal(backupReminderTitle(null), 'No backup yet');
});
