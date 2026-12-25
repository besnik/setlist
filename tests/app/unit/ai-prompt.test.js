// The AI prompt (product spec songs.md, "Bringing songs in (M011)": AI prompt; UX
// "Start block of the New song form", AI prompt window): the prompt equals the code
// block of "The AI prompt" in the contract, and the window's markup.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AI_PROMPT } from '../../../app/src/domain/ai-prompt.js';
import { AI_PROMPT_IDS, COPY_STATUS, aiPromptButton, aiPromptDialog } from '../../../app/src/ui/components/ai-prompt-dialog.js';
import { startBlock } from '../../../app/src/ui/components/start-block.js';

// Rule: the prompt is the text of "The AI prompt" in the contract, word for word.
test('the prompt equals the code block of The AI prompt in the contract', async () => {
  const contract = await readFile(new URL('../../../docs/product/chordpro-contract.md', import.meta.url), 'utf8');
  const block = /## The AI prompt\n[\s\S]*?```\n([\s\S]*?)\n```/.exec(contract);
  assert.ok(block, 'the contract has The AI prompt code block');
  assert.equal(AI_PROMPT, block[1]);
});

// Rule: the window — title, instruction, the prompt read-only, Close and Copy to clipboard.
test('the window holds the instruction, the prompt and its buttons', () => {
  const markup = String(aiPromptDialog());
  assert.match(markup, /<dialog class="dialog" id="ai-prompt-dialog" aria-labelledby="ai-prompt-dialog-title">/);
  assert.match(markup, /<h2 class="dialog__title" id="ai-prompt-dialog-title">AI prompt<\/h2>/);
  assert.match(markup, /Copy this prompt into an AI chat together with a photo, a PDF or the text of a song\. Then copy the AI&#39;s answer and tap Paste from clipboard\./);
  assert.match(markup, /<textarea class="ai-prompt__text" id="ai-prompt-text" rows="10" readonly/);
  // The prompt is the text area's whole value (the parser drops the first line break).
  const value = /<textarea[^>]*>\n([\s\S]*?)<\/textarea>/.exec(markup)[1];
  assert.equal(value.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'), AI_PROMPT);
  assert.match(markup, /<p class="ai-prompt__status" id="ai-prompt-status" role="status" aria-live="polite"><\/p>/);
});

// Rules: Close is the safe choice with the focus; Copy to clipboard is an action that
// keeps the window open, and holds both of its texts.
test('Close has the focus and Copy to clipboard does not close the window', () => {
  const markup = String(aiPromptDialog());
  assert.match(markup, /<button class="pill-button pill-button--plain" type="button" value="close" data-dialog-choice autofocus>Close<\/button>/);
  const copy = /<button class="pill-button pill-button--accent ai-prompt__copy" type="button" data-action="copy-ai-prompt">(.*?)<\/button>/.exec(markup);
  assert.ok(copy, 'Copy to clipboard is an action button');
  assert.doesNotMatch(copy[0], /data-dialog-choice|autofocus/);
  assert.match(copy[1], /<span class="ai-prompt__copy-label">Copy to clipboard<\/span><span class="ai-prompt__copied-label">Copied<\/span>/);
  assert.ok(markup.indexOf('value="close"') < markup.indexOf('copy-ai-prompt'), 'Close comes first');
});

test('the copy statuses', () => {
  assert.equal(COPY_STATUS.copied(), 'Copied');
  assert.equal(COPY_STATUS.failed(), 'Could not copy. Select the prompt and copy it by hand.');
});

// Rule (Start block): the paste area has the link that opens the window; the result
// line has none, and the window is in the block in both states.
test('the paste area links the window; the result line does not', () => {
  assert.match(String(aiPromptButton()), /<button class="start-block__link start-block__ai-prompt" type="button" data-action="open-ai-prompt" aria-haspopup="dialog" aria-controls="ai-prompt-dialog">No ChordPro yet\? Use the AI prompt<\/button>/);
  const paste = String(startBlock({ text: '', status: '', undo: false }));
  assert.match(paste, /data-action="open-ai-prompt"/);
  assert.ok(paste.indexOf('id="start-block-status"') < paste.indexOf('open-ai-prompt'), 'the link is under the status');
  const result = String(startBlock({ text: 'la', status: '', undo: false }));
  assert.doesNotMatch(result, /open-ai-prompt/);
  for (const markup of [paste, result]) assert.match(markup, new RegExp(`<dialog[^>]*id="${AI_PROMPT_IDS.dialog}"`));
});
