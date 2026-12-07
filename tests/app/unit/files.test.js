// Sending a file out (product spec import-export.md, "Sending the file out"): what a
// failed share menu leads to (ui/files.js). The share menu itself, a download and a
// closed menu are checked once in backup.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterShareError } from '../../../app/src/ui/files.js';

// Rules: the share menu closed without a choice — nothing else happens; the share menu
// refused by the browser — the file is downloaded instead; any other failure is
// downloaded too (the file is never lost) and logged.
test('a failed share menu is closed, downloaded, or downloaded and logged', () => {
  assert.equal(afterShareError('AbortError'), 'closed');
  assert.equal(afterShareError('NotAllowedError'), 'download');
  for (const name of ['InvalidStateError', 'DataError', 'TypeError', undefined]) {
    assert.equal(afterShareError(name), 'download-and-log', String(name));
  }
});
