// Unit tests of the build of the published folder (tools/build.js) and of the preview
// name (tools/preview-name.js), environments.md (M103): the prod folder is app/
// byte for byte (plus _headers with --noindex only); a preview has the same files
// plus _headers, a VERSION with the commit, and every file of the offline list; the
// workflows that run Wrangler use one version of it.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { build, parseArgs, withCommitVersion, NOINDEX_HEADERS } from '../../tools/build.js';
import { previewName } from '../../tools/preview-name.js';
import { offlineFilesOf, versionOf } from '../../tools/check.js';

const APP = 'app';
const COMMIT = 'fd0240d1c2b3a4958677a8b9c0d1e2f3a4b5c6d7';
let dir;

before(() => { dir = mkdtempSync(join(tmpdir(), 'setlist-build-')); });
after(() => rmSync(dir, { recursive: true, force: true }));

/** Lists all files under a folder, relative to it, sorted. */
function filesOf(root) {
  return readdirSync(root, { recursive: true })
    .map((path) => join(root, path))
    .filter((path) => statSync(path).isFile())
    .map((path) => relative(root, path).split('\\').join('/'))
    .sort();
}

const appFiles = filesOf(APP);
const changed = (out, files) => files.filter((path) => !readFileSync(join(APP, path)).equals(readFileSync(join(out, path))));

// Rule: the prod app is exactly the app in the repository: nothing added or changed.
test('prod copies app/ unchanged and adds nothing', () => {
  const out = join(dir, 'prod');
  build(parseArgs(['prod', out]));
  assert.deepEqual(filesOf(out), appFiles);
  assert.deepEqual(changed(out, appFiles), []);
});

// Rule: until the switch, every file of the Worker's production is served with noindex.
test('prod --noindex adds only _headers with noindex', () => {
  const out = join(dir, 'prod-noindex');
  build(parseArgs(['prod', out, '--noindex']));
  assert.deepEqual(filesOf(out), [...appFiles, '_headers'].sort());
  assert.deepEqual(changed(out, appFiles), []);
  assert.equal(readFileSync(join(out, '_headers'), 'utf8'), NOINDEX_HEADERS);
  assert.match(NOINDEX_HEADERS, /^\/\*\n\s+X-Robots-Tag: noindex\n$/);
});

// Rules: every push to a pull request is a new version of its preview; every file of
// a preview is served with noindex; the offline file list stays valid.
test('preview: VERSION gets the commit, _headers has noindex, nothing else changes', () => {
  const out = join(dir, 'preview');
  build(parseArgs(['preview', out, '--commit', COMMIT]));
  assert.deepEqual(filesOf(out), [...appFiles, '_headers'].sort());
  assert.deepEqual(changed(out, appFiles), ['sw.js']);
  const version = versionOf(readFileSync(join(APP, 'sw.js'), 'utf8'));
  assert.equal(versionOf(readFileSync(join(out, 'sw.js'), 'utf8')), `${version}+fd0240d`);
  assert.equal(readFileSync(join(out, '_headers'), 'utf8'), NOINDEX_HEADERS);
  for (const file of offlineFilesOf(readFileSync(join(out, 'sw.js'), 'utf8'))) {
    assert.ok(appFiles.includes(file), `${file} of the offline list exists in the preview`);
  }
});

test('the build refuses a folder that exists already', () => {
  assert.throws(() => build(parseArgs(['prod', dir])), /exists already/);
});

test('withCommitVersion edits only VERSION and needs one', () => {
  const source = "// Worker.\nconst VERSION = '2026.12.12.3';\nconst CACHE = `setlist-${VERSION}`;\n";
  assert.equal(withCommitVersion(source, 'abcdef1234'), source.replace('2026.12.12.3', '2026.12.12.3+abcdef1'));
  assert.throws(() => withCommitVersion('// No version.\n', 'abcdef1'), /no VERSION/);
});

test('parseArgs accepts the two modes and refuses anything else', () => {
  assert.deepEqual(parseArgs(['prod', '_site']), { mode: 'prod', out: '_site', noindex: false, commit: null });
  assert.deepEqual(parseArgs(['preview', '_site', '--commit', 'abcdef1']), { mode: 'preview', out: '_site', noindex: false, commit: 'abcdef1' });
  assert.throws(() => parseArgs([]), /Usage/);
  assert.throws(() => parseArgs(['test', '_site']), /Usage/);
  assert.throws(() => parseArgs(['prod']), /Usage/);
  assert.throws(() => parseArgs(['prod', '_site', '--commit', 'abcdef1']), /Unknown argument/);
  assert.throws(() => parseArgs(['preview', '_site']), /needs --commit/);
  assert.throws(() => parseArgs(['preview', '_site', '--commit', 'main; rm -rf /']), /needs --commit/);
  assert.throws(() => parseArgs(['preview', '_site', '--noindex', '--commit', 'abcdef1']), /Unknown argument/);
});

// Rule: the preview of a branch has its own address made from the pull request's
// number and the branch's name; only characters valid in a host name reach it.
test('previewName: pr-<number>-<slug>, at most 30 characters', () => {
  assert.equal(previewName('212', 'fix/sort-order'), 'pr-212-fix-sort-order');
  assert.equal(previewName('7', 'Feat/Gig_Mode.v2'), 'pr-7-feat-gig-mode-v2');
  assert.equal(previewName('210', 'refactor/app-at-the-root-of-its-address'), 'pr-210-refactor-app-at-the-roo');
  assert.equal(previewName('5', 'feat/a--b//c'), 'pr-5-feat-a-b-c');
  assert.equal(previewName('42', 'x/abcdefghijklmnopqrstu-wxyz'), 'pr-42-x-abcdefghijklmnopqrstu');
  assert.equal(previewName('9', '$(whoami);`id`'), 'pr-9-whoami-id');
  for (const name of [previewName('212', 'fix/sort-order'), previewName('1', '-')]) {
    assert.match(name, /^[a-z0-9-]{1,30}$/);
    assert.doesNotMatch(name, /-$/);
  }
  assert.throws(() => previewName('', 'fix/x'), /not a pull request number/);
  assert.throws(() => previewName('12; id', 'fix/x'), /not a pull request number/);
  assert.throws(() => previewName(undefined, 'fix/x'), /not a pull request number/);
});

// Wrangler runs by npx at an exact version written in three workflows; they must agree.
test('the workflows use one Wrangler version', () => {
  const versions = ['ci.yml', 'deploy.yml', 'preview-delete.yml']
    .flatMap((file) => [...readFileSync(join('.github/workflows', file), 'utf8').matchAll(/wrangler@(\d+\.\d+\.\d+)/g)].map((match) => match[1]));
  assert.equal(versions.length, 3);
  assert.equal(new Set(versions).size, 1, `one version in all workflows, found ${[...new Set(versions)].join(', ')}`);
});
