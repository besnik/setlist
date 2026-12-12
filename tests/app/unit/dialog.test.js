// Dialog and help button (design guidelines, "Components (M005)"; product spec
// songs.md, "Help next to a field"): the pure markup — title, content and buttons,
// the safe choice first with the focus, and every given text escaped.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html } from '../../../app/src/ui/html.js';
import { dialog } from '../../../app/src/ui/components/dialog.js';
import { helpButton } from '../../../app/src/ui/components/help-button.js';

const ATTACK = '"><img src=x onerror=alert(1)>';

test('a dialog names its title and lists its buttons, the safe choice first with the focus', () => {
  const markup = String(dialog({
    id: 'delete-question',
    title: 'Delete “Amazing Grace”?',
    content: html`<p>This cannot be undone.</p>`,
    buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Delete', value: 'delete', variant: 'danger' }],
  }));
  assert.match(markup, /^<dialog class="dialog" id="delete-question" aria-labelledby="delete-question-title">/);
  assert.match(markup, /<h2 class="dialog__title" id="delete-question-title">Delete “Amazing Grace”\?<\/h2>/);
  assert.match(markup, /<div class="dialog__content"><p>This cannot be undone.<\/p><\/div>/);
  const buttons = markup.match(/<button[^>]*>[^<]*<\/button>/g);
  assert.deepEqual(buttons, [
    '<button class="pill-button pill-button--plain" type="button" value="cancel" data-dialog-choice autofocus>Cancel</button>',
    '<button class="pill-button pill-button--danger" type="button" value="delete" data-dialog-choice >Delete</button>',
  ]);
});

// Guidelines, Dialog: a safe choice that is also the recommended one (the question
// about a draft, songs.md Simpler leave) is the last button, marked and focused.
test('a dialog with the safe choice last marks and focuses the last button', () => {
  const markup = String(dialog({ id: 'draft', title: 'Unsaved changes', safeLast: true, buttons: [
    { label: 'Discard', value: 'discard' },
    { label: 'Continue editing', value: 'continue', variant: 'accent' },
  ] }));
  assert.deepEqual(markup.match(/<button[^>]*>[^<]*<\/button>/g), [
    '<button class="pill-button pill-button--plain" type="button" value="discard" data-dialog-choice >Discard</button>',
    '<button class="pill-button pill-button--accent" type="button" value="continue" data-dialog-choice data-dialog-safe autofocus>Continue editing</button>',
  ]);
});

test('a dialog without content has no content box', () => {
  const markup = String(dialog({ id: 'discard', title: 'Discard changes?', buttons: [{ label: 'Keep editing', value: 'keep' }] }));
  assert.doesNotMatch(markup, /dialog__content/);
});

// Rule (Security): a song title in the delete question is user input and shows as text.
test('a dialog escapes its title, button labels and values', () => {
  const markup = String(dialog({ id: 'q', title: `Delete “${ATTACK}”?`, buttons: [{ label: ATTACK, value: ATTACK }] }));
  assert.doesNotMatch(markup, /<img/);
  assert.match(markup, /Delete “&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;”\?/);
  assert.match(markup, /value="&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;"/);
});

test('a help button names its dialog and opens it with one Close button', () => {
  const markup = String(helpButton({ id: 'format-help', title: 'Format', content: html`<p>Chords over lyrics</p><pre class="help-example">G  C\nla la</pre>` }));
  assert.match(markup, /<button class="help-button" type="button" aria-label="Help: Format" title="Help: Format" aria-haspopup="dialog" aria-controls="format-help" data-action="open-help">/);
  assert.match(markup, /<span class="help-button__circle" aria-hidden="true">\?<\/span>/);
  assert.match(markup, /<dialog class="dialog" id="format-help" aria-labelledby="format-help-title">/);
  assert.match(markup, /<h2 class="dialog__title" id="format-help-title">Format<\/h2>/);
  assert.match(markup, /<pre class="help-example">G  C\nla la<\/pre>/);
  assert.deepEqual(markup.match(/<button[^>]*data-dialog-choice[^>]*>[^<]*<\/button>/g), [
    '<button class="pill-button pill-button--plain" type="button" value="close" data-dialog-choice autofocus>Close</button>',
  ]);
});

test('a help button escapes its title and id', () => {
  const markup = String(helpButton({ id: ATTACK, title: ATTACK, content: html`<p>x</p>` }));
  assert.doesNotMatch(markup, /<img/);
  assert.match(markup, /aria-label="Help: &quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;"/);
});

// A question with a text field (the name question, setlists.md): the field takes the
// focus, so no button has autofocus; Enter in the field chooses the submit button.
test('a dialog whose content takes the focus marks its submit button and focuses no button', () => {
  const markup = String(dialog({
    id: 'name',
    title: 'New setlist',
    focusContent: true,
    content: html`<input autofocus>`,
    buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Create', value: 'create', variant: 'accent', submit: true }],
  }));
  assert.deepEqual(markup.match(/<button[^>]*>[^<]*<\/button>/g), [
    '<button class="pill-button pill-button--plain" type="button" value="cancel" data-dialog-choice >Cancel</button>',
    '<button class="pill-button pill-button--accent" type="button" value="create" data-dialog-choice data-dialog-submit >Create</button>',
  ]);
});

// Guidelines, "Dialog with stacked buttons": the buttons in the given order, the last
// one the safe choice (marked); the title has the focus, so opening does not scroll
// to the last button.
test('a dialog with stacked buttons marks its last button as the safe choice', () => {
  const markup = String(dialog({
    id: 'conflicts',
    title: 'Some songs differ from yours',
    stacked: true,
    buttons: [{ label: 'Keep both', value: 'keep-both', variant: 'accent' }, { label: 'Skip', value: 'skip' }, { label: 'Cancel', value: 'cancel' }],
  }));
  assert.match(markup, /^<dialog class="dialog dialog--stacked" id="conflicts" aria-labelledby="conflicts-title">\n  <h2 class="dialog__title" id="conflicts-title" tabindex="-1" autofocus>/);
  assert.deepEqual(markup.match(/<button[^>]*>[^<]*<\/button>/g), [
    '<button class="pill-button pill-button--accent" type="button" value="keep-both" data-dialog-choice >Keep both</button>',
    '<button class="pill-button pill-button--plain" type="button" value="skip" data-dialog-choice >Skip</button>',
    '<button class="pill-button pill-button--plain" type="button" value="cancel" data-dialog-choice data-dialog-safe >Cancel</button>',
  ]);
});
