// Unit tests of the project check (tools/check.js): the rules in ARCHITECTURE.md
// that the check enforces — header comments, part isolation, app layers and the
// files HTML and CSS load, HTML written into the page only by the renderer, the
// offline file list of the service worker, a new version for every app change, and
// statuses that agree across milestones, the roadmap, the ADRs and the specs, and
// consistent task tables, links to existing headings, functions of a limited length,
// a new dbVersion with an upgrade step for every change of the stored shape, and the
// third person in SECURITY.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assetProblems, assetReferencesOf, errorHandlingProblems, headerProblem, importProblems, importsOf, offlineFilesOf, offlineListProblems,
  mainProblems, pureViewProblems, rawHtmlProblems, stripComments, versionOf, versionProblems,
  adrFileProblems, adrIndexProblems, indexStatusProblems, milestoneProblems, statusOf, tableRows, taskTableProblems,
  firstPersonProblems, headingAnchors, headingLinkProblems, FUNCTION_LIMIT, functionLengthProblems, functionsOf,
  stepsOf, storedShape, storedShapeProblems, typedefFields,
} from '../../tools/check.js';
import { scanCode } from '../../tools/scan-code.js';

const all = () => true;

// Rule: every source file starts with a header comment (a doctype may come first).
test('header comment is required', () => {
  assert.equal(headerProblem('app/src/main.js', '// Start-up.\nfoo();'), null);
  assert.equal(headerProblem('app/index.html', '<!doctype html>\n<!-- Entry page. -->'), null);
  assert.match(headerProblem('app/src/main.js', 'foo();\n'), /missing header comment/);
});

// Static imports, re-exports and dynamic imports are found; commented-out ones are not.
// Helper: the rules look at source without its comments.
test('comments are stripped', () => {
  assert.equal(stripComments('a(); /* b\n c */ d();\n  // e();\nf(); // g'), 'a();  d();\n\nf(); // g');
  assert.equal(stripComments('a { /* b */ color: red; }\n// c', 'css'), 'a {  color: red; }\n// c');
});

test('imports are found', () => {
  const source = `import { a } from './a.js';\nimport './b.js';\nexport { c } from "./c.js";\nconst d = import('./d.js');\n// import x from './x.js';`;
  assert.deepEqual(importsOf(source), ['./a.js', './b.js', './c.js', './d.js']);
});

// A string that ends with the word "import" is no side-effect import, also when quotes follow.
test('the word import at the end of a string is not an import', () => {
  const source = `const title = done ? 'Import done' : 'Nothing to import';\nconst kind = 'song';\nimport './e.js'; import './f.js';`;
  assert.deepEqual(importsOf(source), ['./e.js', './f.js']);
});

// Layers: main.js → ui → data → domain; imports point only to the right.
test('layer imports follow main → ui → data → domain', () => {
  assert.deepEqual(importProblems('app/src/ui/songs.js', `import { x } from '../domain/song.js';`, all), []);
  assert.deepEqual(importProblems('app/src/main.js', `import { x } from './data/songs.js';`, all), []);
  assert.match(importProblems('app/src/domain/song.js', `import { x } from '../ui/songs.js';`, all)[0], /domain layer may import only: domain/);
  assert.match(importProblems('app/src/data/songs.js', `import { x } from '../ui/songs.js';`, all)[0], /from the ui layer/);
});

// The app has no runtime dependencies and no CDN; imported files must exist.
test('the app imports only existing relative files', () => {
  assert.match(importProblems('app/src/ui/a.js', `import x from 'lit-html';`, all)[0], /no runtime dependencies/);
  assert.match(importProblems('app/src/ui/a.js', `import x from 'https://cdn.example/x.js';`, all)[0], /no runtime dependencies/);
  assert.match(importProblems('app/src/ui/a.js', `import x from './b';`, () => false)[0], /does not exist/);
});

// Parts are isolated; only app/src/domain may be shared, and never with tools/.
test('the server imports only its own files, the domain layer and the runtime', () => {
  assert.deepEqual(importProblems('worker/src/index.js', `import { DurableObject } from 'cloudflare:workers';`, all), []);
  assert.deepEqual(importProblems('worker/src/room.js', `import x from '../../app/src/domain/library-file.js';`, all), []);
  assert.match(importProblems('worker/src/index.js', `import { Hono } from 'hono';`, all)[0], /server has no runtime dependencies/);
  assert.match(importProblems('worker/src/index.js', `import x from '../../app/src/data/database.js';`, all)[0], /another part/);
});

test('parts are isolated', () => {
  assert.deepEqual(importProblems('importer/parse.js', `import x from '../app/src/domain/song.js';`, all), []);
  assert.match(importProblems('importer/parse.js', `import x from '../app/src/ui/songs.js';`, all)[0], /another part/);
  assert.match(importProblems('tools/x.js', `import x from '../app/src/domain/song.js';`, all)[0], /another part/);
  // The one exception: the song report reads songs with the domain layer's readers.
  assert.deepEqual(importProblems('tools/song-report.js', `import x from '../app/src/domain/song.js';`, all), []);
  assert.match(importProblems('tools/song-report.js', `import x from '../app/src/ui/a.js';`, all)[0], /another part/);
  assert.match(importProblems('app/src/ui/a.js', `import x from '../../../tools/serve.js';`, all)[0], /another part/);
  assert.deepEqual(importProblems('tests/app/unit/a.test.js', `import x from '../../../app/src/ui/a.js';`, all), []);
});

// Files loaded by HTML and CSS are found; canonical links, links to other languages, data: URLs and comments are not.
test('HTML and CSS references are found', () => {
  const html = `<link rel="stylesheet" href="styles/a.css"><script type="module" src='src/main.js'></script>
<link rel="canonical" href="app/"><link rel="alternate" hreflang="sk" href="https://example.org/sk"><link rel="alternate" href="feed.xml"><img src=icon.png><!-- <script src="old.js"></script> -->
<style>body { background: url("bg.png"); }</style><p>Text with url(not-loaded.png)</p>`;
  assert.deepEqual(assetReferencesOf('app/index.html', html), ['styles/a.css', 'src/main.js', 'feed.xml', 'icon.png', 'bg.png']);
  const css = `@import "b.css";\n@font-face { src: url(../assets/f.woff2) format("woff2"); }\n.x { background: url('data:image/png;base64,AA'); }\n/* url(old.png) */`;
  assert.deepEqual(assetReferencesOf('app/styles/a.css', css), ['b.css', '../assets/f.woff2']);
});

// Rule (app-shell.md, Start and address): the app loads nothing from other websites.
test('HTML and CSS load only existing files of their own part', () => {
  assert.deepEqual(assetProblems('app/styles/fonts.css', 'src: url("../assets/f.woff2");', all), []);
  assert.match(assetProblems('app/index.html', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2">', all)[0], /nothing comes from other websites/i);
  assert.match(assetProblems('app/index.html', '<script src="//cdn.example/x.js"></script>', all)[0], /other websites/);
  assert.match(assetProblems('app/index.html', '<script src="/src/main.js"></script>', all)[0], /root path/);
  assert.match(assetProblems('app/styles/a.css', '@import "../../site/x.css";', all)[0], /another part/);
  assert.match(assetProblems('app/styles/a.css', 'src: url(../assets/missing.woff2);', () => false)[0], /does not exist/);
});

// Only the renderer (app/src/ui/html.js) writes HTML into the page; reading it or a comment is fine.
test('app code writes HTML only through the renderer', () => {
  assert.match(rawHtmlProblems('app/src/ui/songs.js', `list.innerHTML = '<li>' + title;`)[0], /html`…` template/);
  assert.match(rawHtmlProblems('app/src/ui/songs.js', `el.insertAdjacentHTML('beforeend', x);`)[0], /insertAdjacentHTML/);
  assert.match(rawHtmlProblems('app/src/main.js', `document.write(x);`)[0], /document\.write/);
  assert.deepEqual(rawHtmlProblems('app/src/ui/html.js', `element.innerHTML = template.value;`), []);
  assert.deepEqual(rawHtmlProblems('app/src/ui/songs.js', `// never set innerHTML = x\nif (el.innerHTML === '') el.textContent = 'x';`), []);
  assert.deepEqual(rawHtmlProblems('tests/app/unit/x.test.js', `el.innerHTML = x;`), []);
});

// The offline list and the version are read from the service worker; commented-out entries do not count.
test('offline list and version are read from sw.js', () => {
  const source = `const VERSION = '2026.11.30';\nconst FILES = [\n  'index.html',\n  // 'old.js',\n  "src/main.js",\n];`;
  assert.deepEqual(offlineFilesOf(source), ['index.html', 'src/main.js']);
  assert.equal(versionOf(source), '2026.11.30');
  assert.equal(offlineFilesOf('const VERSION = "1";'), null);
  assert.equal(versionOf('const FILES = [];'), null);
});

// Rule (install-offline.md, Offline): every published app file is stored; sw.js and documentation are not.
test('offline list matches the published files of the app', () => {
  const files = ['app/index.html', 'app/sw.js', 'app/src/main.js', 'app/assets/fonts/README.md', 'app/assets/fonts/OFL-x.txt'];
  assert.deepEqual(offlineListProblems(['index.html', 'src/main.js'], files), []);
  assert.match(offlineListProblems(['index.html'], files)[0], /app\/src\/main\.js is missing from the offline file list/);
  assert.match(offlineListProblems(['index.html', 'src/main.js', 'gone.js'], files)[0], /names 'gone\.js', which is not a published file/);
  assert.match(offlineListProblems(['index.html', 'src/main.js', 'sw.js'], files)[0], /names 'sw\.js'/);
  assert.match(offlineListProblems(['index.html', 'src/main.js', 'assets/fonts/README.md'], files)[0], /names 'assets\/fonts\/README\.md'/);
  assert.match(offlineListProblems(null, files)[0], /no offline file list found/);
});

// Rule (install-offline.md, Updates): a change under app/ must come with a new version.
test('a change under app/ changes the version', () => {
  assert.deepEqual(versionProblems(['docs/a.md', 'tools/check.js'], '1', '1', 'origin/main'), []);
  assert.deepEqual(versionProblems(['app/src/main.js'], '2', '1', 'origin/main'), []);
  assert.deepEqual(versionProblems(['app/sw.js'], '1', null, 'HEAD^'), []); // the worker is new in the base
  assert.match(versionProblems(['app/src/main.js'], '1', '1', 'origin/main')[0], /changed against origin\/main \(app\/src\/main\.js\), but VERSION is still '1'/);
  assert.match(versionProblems(['app/README.md'], '1', '1', 'HEAD^')[0], /against HEAD\^/);
});

test('views and components are pure', () => {
  const view = 'app/src/ui/views/song-view.js';
  assert.deepEqual(pureViewProblems(view, [
    `import { html } from '../html.js';`,
    `import { songHash } from '../routes.js';`,
    `import { keyChip } from '../components/key-chip.js';`,
    `import { sortSongs } from '../../domain/songs.js';`,
    `/** @param {import('../../domain/songs.js').Song} song */`,
    `// never touch document here`,
  ].join('\n')), []);
  assert.match(pureViewProblems(view, `import { getSong } from '../../data/song-repository.js';`)[0], /imports '..\/..\/data\/song-repository.js'.*pure/);
  assert.match(pureViewProblems(view, `import { render } from '../router.js';`)[0], /imports/);
  assert.match(pureViewProblems('app/src/ui/components/x.js', `const w = window.innerWidth;`)[0], /uses 'window'/);
  assert.match(pureViewProblems(view, `document.title = song.title;`)[0], /uses 'document'/);
  assert.deepEqual(pureViewProblems('app/src/ui/screens/song-screen.js', `window.scrollTo(0, 0);`), []);
  // An element passed in still lets a component change the page (M203 review).
  const component = 'app/src/ui/components/x.js';
  assert.match(pureViewProblems(component, `root.querySelectorAll('.chip');`)[0], /works on the page \('\.querySelectorAll'\).*pure/);
  assert.match(pureViewProblems(component, `chip.setAttribute('aria-pressed', 'true');`)[0], /'\.setAttribute'/);
  assert.match(pureViewProblems(component, `extra[0]?.focus();`)[0], /'\.focus'/);
  assert.match(pureViewProblems(component, `more?.remove();`)[0], /'\.remove'/);
  assert.match(pureViewProblems(component, `tag.dataset.extra = 'false';`)[0], /'\.dataset'/);
  assert.deepEqual(pureViewProblems(component, `// the screen calls .focus() and .remove()`), []);
  assert.deepEqual(pureViewProblems('app/src/ui/tag-chips.js', `root.querySelector('.x')?.remove();`), []);
});

test('main.js only wires the layers together', () => {
  const wiring = [
    `// start-up: never let state live here`,
    `const songsScreen = createSongsScreen();`,
    `await startRouter(document.getElementById('app'), { songs: songsScreen });`,
    `appVersion().then((version) => songsScreen.setVersion(version));`,
  ].join('\n');
  assert.deepEqual(mainProblems('app/src/main.js', wiring), []);
  assert.match(mainProblems('app/src/main.js', `let query = '';`)[0], /uses 'let'.*only wires/);
  assert.match(mainProblems('app/src/main.js', `window.addEventListener('hashchange', show);`)[0], /addEventListener/);
  assert.match(mainProblems('app/src/main.js', `function closeSong() { history.back(); }`).join(), /'function'.*'history'/s);
  assert.match(mainProblems('app/src/main.js', `delegate(root, 'click', {});`)[0], /uses 'delegate'/);
  assert.deepEqual(mainProblems('app/src/ui/router.js', `let latest = 0; history.back();`), []);
});

// Rule 11 (golden principle 20): an error is caught only for an expected case;
// nothing is swallowed silently.
test('no error is swallowed silently in app/ and tools/', () => {
  const handled = [
    `try { a(); } catch (error) {\n  if (error.name !== 'NotAllowedError') log.warn('x', error);\n}`,
    `promise.catch((error) => log.warn('x', error));`,
    `// a comment about catch {} is fine`,
    `return () => {};`,
  ];
  for (const source of handled) assert.deepEqual(errorHandlingProblems('app/src/ui/x.js', source), [], source);
  assert.match(errorHandlingProblems('app/src/ui/x.js', `try { a(); } catch {\n  // refused\n}`)[0], /catch without its error.*golden principle 20/);
  assert.match(errorHandlingProblems('tools/x.js', `try { a(); } catch (error) {\n  // ignored\n}`)[0], /empty catch block/);
  assert.match(errorHandlingProblems('app/src/ui/x.js', `lock.release().catch(() => {});`)[0], /empty \.catch\(\) handler/);
  assert.match(errorHandlingProblems('app/src/ui/x.js', `p.catch(() => undefined);`)[0], /empty \.catch\(\) handler/);
  // Tests may build servers that answer anything with 404.
  assert.match(errorHandlingProblems('worker/src/x.js', `try { a(); } catch {\n  // refused\n}`)[0], /catch without its error/);
  assert.deepEqual(errorHandlingProblems('worker/src/x.js', `console.error('x', error);`), []);
  assert.deepEqual(errorHandlingProblems('tests/app/e2e/x.spec.js', `try { a(); } catch {}`), []);
});

// Rule 12: the app writes to the console only through its log.
test('only the app log writes to the console', () => {
  assert.deepEqual(errorHandlingProblems('app/src/ui/log.js', `console.warn(PREFIX, message);`), []);
  assert.match(errorHandlingProblems('app/src/main.js', `p.catch((error) => console.warn('x', error));`)[0], /writes to the console.*ui\/log\.js/);
  assert.deepEqual(errorHandlingProblems('tools/serve.js', `console.log('dev server');`), []);
});

// Rule 16: comments, strings, template text and regular expressions hide no braces;
// the code inside a template's ${…} stays, and lines and positions do not move.
test('code is masked before braces are counted', () => {
  const source = "a('{', \"}\"); // {\nb(/[}{]\\//g, x / 2); /* { */\nc(`{ ${d({ e: 1 })} }`, '🎸{');";
  const masked = scanCode(source).code;
  assert.equal(masked.length, source.length);
  assert.equal(masked.split('\n').length, 3);
  assert.equal(masked.replace(/[^{}]/g, ''), '{}');
  assert.match(masked, /x \/ 2/); // a division is code
  assert.match(masked, /d\(\{ e: 1 \}\)/);
});

// Rule 16: declarations, methods and arrow functions with a block body are found,
// with their name, first line and lines; a block of if or for is no function.
test('functions and their lines are found', () => {
  const source = [
    'export async function load(a = () => 1) {', // 1
    '  if (a) {',
    '    const nested = (x) => {', // 3
    '      return x;',
    '    };',
    '  }',
    '}',
    'const screen = {', // 8
    '  show(root) {',
    '    items.map((item) => {',
    '      item.done = true;',
    '    });',
    '  },',
    '};',
  ].join('\n');
  assert.deepEqual(functionsOf(source), [
    { name: 'load', line: 1, lines: 7 },
    { name: 'nested', line: 3, lines: 3 },
    { name: 'show', line: 9, lines: 5 },
    { name: '(arrow function)', line: 10, lines: 3 },
  ]);
});

// Rule 16: a function longer than the limit is a problem unless the line above it
// gives a reason; tests and other files are not measured.
test('functions are not longer than the limit', () => {
  const fn = (lines, above = '') => `// File.\n${above}${above && '\n'}function long() {\n${'  a();\n'.repeat(lines - 2)}}\n`;
  assert.deepEqual(functionLengthProblems('app/src/ui/x.js', fn(FUNCTION_LIMIT)), []);
  assert.match(functionLengthProblems('tools/x.js', fn(FUNCTION_LIMIT + 1))[0], /^tools\/x\.js:2: function long has 201 lines \(limit 200\)\. Split it by its jobs/);
  assert.deepEqual(functionLengthProblems('app/src/ui/x.js', fn(FUNCTION_LIMIT + 1, '// check: long function — one table of cases')), []);
  assert.match(functionLengthProblems('app/src/ui/x.js', fn(FUNCTION_LIMIT + 1, '// check: long function'))[0], /:3: .*marker gives no reason/);
  assert.match(functionLengthProblems('app/src/ui/x.js', fn(FUNCTION_LIMIT + 1, '// check: long function — '))[0], /marker gives no reason/);
  assert.deepEqual(functionLengthProblems('tests/app/e2e/x.spec.js', fn(FUNCTION_LIMIT + 1)), []);
});

// Rule 13: the status line is read without its explanation.
test('status line is read', () => {
  assert.equal(statusOf('# M4\n\n- **Status:** done — tasks T-033–T-037 done\n'), 'done');
  assert.equal(statusOf('- **Status:** approved (Manage songs: draft)'), 'approved (Manage songs: draft)');
  assert.equal(statusOf('# No status'), null);
});

// Rule 13: tables are read by their header.
test('table rows are read by header', () => {
  const rows = tableRows('| ID | Status |\n|---|---|\n| T-001 | done |\n\ntext\n| A | B |\n|---|---|\n| 1 | 2 |');
  assert.deepEqual(rows, [{ ID: 'T-001', Status: 'done' }, { A: '1', B: '2' }]);
});

// Rule 13: a done milestone holds only done or rejected tasks and no proposed ADR.
test('done milestone has no open tasks and no proposed ADR', () => {
  const adr = (path) => (path === 'docs/product/decisions/P-0008-x.md' ? 'proposed' : 'accepted');
  const table = '| ID | Task | Status | PR |\n|---|---|---|---|\n| T-001 | A | done | #1 |\n| T-002 | B | rejected | — |\n';
  assert.deepEqual(milestoneProblems('docs/plan/milestones/M1.md', `- **Status:** done\n\n${table}`, adr), []);
  const open = `- **Status:** done\n\n${table}| T-003 | C | approved | — |\n\nSee [ADR](../../product/decisions/P-0008-x.md).`;
  const problems = milestoneProblems('docs/plan/milestones/M1.md', open, adr);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /T-003 is 'approved'/);
  assert.match(problems[1], /P-0008-x\.md, which is still 'proposed'/);
  // A milestone in progress may hold open tasks and proposed ADRs.
  assert.deepEqual(milestoneProblems('docs/plan/milestones/M1.md', open.replace('done', 'in-progress'), adr), []);
});

// Rule 13: an index row says the same status as the file it links.
test('index status matches the linked file', () => {
  const index = '| Milestone | Status |\n|---|---|\n| [M1](milestones/M1.md) | done |\n| M9 *(later)* | not started |\n';
  assert.deepEqual(indexStatusProblems('docs/plan/roadmap.md', index, () => 'done'), []);
  assert.match(indexStatusProblems('docs/plan/roadmap.md', index, () => 'in-progress')[0], /says 'done', but the file says 'in-progress'/);
  const adrs = '| # | Title | Status |\n|---|---|---|\n| [H-0001](H-0001-a.md) | A | accepted (part superseded by 0002) |\n';
  assert.deepEqual(indexStatusProblems('docs/harness/decisions/harness-decisions.md', adrs, () => 'accepted', { wordOnly: true }), []);
  assert.equal(indexStatusProblems('docs/harness/decisions/harness-decisions.md', adrs, () => 'proposed', { wordOnly: true }).length, 1);
});

// Rule 13: every ADR file is in the ADR index.
test('every ADR is in the index', () => {
  const index = '| # | Title | Status |\n|---|---|---|\n| [H-0001](H-0001-a.md) | A | accepted |\n';
  assert.deepEqual(adrIndexProblems('docs/harness/decisions/harness-decisions.md', index, ['docs/harness/decisions/H-0001-a.md']), []);
  assert.match(adrIndexProblems('docs/harness/decisions/harness-decisions.md', index, ['docs/harness/decisions/H-0001-a.md', 'docs/harness/decisions/H-0002-b.md'])[0], /H-0002-b\.md is missing/);
});

// Rule 13: file name prefix and Area of an ADR equal its folder, numbers are unique per prefix, ADRs live only in the two folders.
test('ADR files match their folder, numbers and location', () => {
  const adr = (path, area) => ({ path, markdown: `# x\n\n- **Status:** accepted\n- **Area:** ${area}\n` });
  const good = [adr('docs/harness/decisions/H-0001-a.md', 'harness'), adr('docs/product/decisions/P-0001-b.md', 'product')];
  assert.deepEqual(adrFileProblems(good, ['docs/plan/roadmap.md']), []);
  assert.match(adrFileProblems([adr('docs/product/decisions/P-0004-b.md', 'harness')], [])[0], /Area is 'harness', but the folder docs\/product\/decisions\/ holds 'product'/);
  assert.match(adrFileProblems([{ path: 'docs/product/decisions/P-0004-b.md', markdown: '# x\n' }], [])[0], /Area is 'missing'/);
  assert.match(adrFileProblems([adr('docs/product/decisions/H-0004-b.md', 'product')], [])[0], /must start with P-NNNN-/);
  assert.match(adrFileProblems([adr('docs/product/decisions/0004-b.md', 'product')], [])[0], /must start with P-NNNN-/);
  assert.match(adrFileProblems([...good, adr('docs/product/decisions/P-0001-c.md', 'product')], [])[0], /number P-0001 is already used by docs\/product\/decisions\/P-0001-b\.md/);
  assert.match(adrFileProblems(good, ['docs/decisions/P-0011-d.md'])[0], /outside docs\/harness\/decisions and docs\/product\/decisions/);
});

// Rule 14: task tables hold lifecycle statuses, PR links of done tasks, a valid Kind and unique IDs.
test('task tables are consistent', () => {
  const milestone = '| ID | Task | Status | PR |\n|---|---|---|---|\n| T-001 | A | done | [#1](https://x/1) |\n| T-002 | B | approved | — |\n| T-003 | C | done | — (manual) |\n';
  const improvements = '| ID | Kind | Task | Status | PR |\n|---|---|---|---|---|\n| T-010 | fix | D | done | [#2](https://x/2) |\n';
  assert.deepEqual(taskTableProblems({ 'm.md': milestone, 'i.md': improvements }), []);

  const bad = '| ID | Kind | Task | Status | PR |\n|---|---|---|---|---|\n| T-001 | bug | D | finished | — |\n| T-011 | change | E | done | — |\n';
  const problems = taskTableProblems({ 'm.md': milestone, 'i.md': bad });
  assert.equal(problems.length, 4);
  assert.match(problems[0], /T-001 is already used in m\.md/);
  assert.match(problems[1], /status 'finished'/);
  assert.match(problems[2], /Kind 'bug'/);
  assert.match(problems[3], /T-011 is done, but has no PR link/);
});

// Rule 15: heading anchors are made the way GitHub makes them.
test('heading anchors follow GitHub', () => {
  const md = '# Title\n\n## Manage songs *(M5)*\n\n### `npm run check`\n\n## Manage songs (M5)\n\n## Čo je [nové](x.md)?\n\n```\n# not a heading\n```\n';
  assert.deepEqual([...headingAnchors(md)], ['title', 'manage-songs-m5', 'npm-run-check', 'manage-songs-m5-1', 'čo-je-nové']);
});

// Rule 15: a link to a heading needs the file and the heading to exist.
test('links to headings point to existing headings', () => {
  const anchors = { 'docs/b.md': new Set(['intro', 'part-two']) };
  const anchorsOf = (path) => anchors[path] ?? null;
  const ok = 'See [b](b.md#intro), [here](#own), [web](https://x.org/a#b), `[code](b.md#nope)` and [file](b.md).\n\n## Own\n';
  assert.deepEqual(headingLinkProblems('docs/a.md', ok, anchorsOf), []);
  const bad = '[gone](b.md#removed) and [missing](c.md#intro) and [self](#nothing)\n';
  const problems = headingLinkProblems('docs/a.md', bad, anchorsOf);
  assert.equal(problems.length, 3);
  assert.match(problems[0], /b\.md#removed points to a heading that does not exist in docs\/b\.md/);
  assert.match(problems[1], /docs\/c\.md, which does not exist/);
  assert.match(problems[2], /#nothing/);
});

// Rule 17 (stored data): the steps, the stored shape and its snapshot.
const MIGRATIONS = (steps) => `// Steps.\n${steps.map((v) => `function toVersion${v}(db) {\n  db.createObjectStore('s${v}', { keyPath: 'id' });\n}\n`).join('')}export const STEPS = Object.freeze([${steps.map((v) => `toVersion${v}`).join(', ')}]);\n`;
const RECORDS = { Song: ['id: string', '[video]: string'] };
const stateOf = (source, records = RECORDS) => ({ steps: stepsOf(source), shape: storedShape(source, records) });

test('typedef fields keep their types and mark optional ones', () => {
  const source = '/**\n * A song.\n * @typedef {object} Song\n * @property {string} id\n * @property {string} [video] a link\n *   on two lines\n * @property {number} [tempo=120]\n */\n/** @typedef {object} Other\n * @property {number} n */';
  assert.deepEqual(typedefFields(source, 'Song'), ['id: string', '[video]: string', '[tempo]: number']);
  assert.equal(typedefFields(source, 'Setlist'), null);
});

test('steps and store calls are read from the migrations source', () => {
  const steps = stepsOf(MIGRATIONS([1, 2]));
  assert.deepEqual(steps.versions, [1, 2]);
  assert.deepEqual(steps.listed, ['toVersion1', 'toVersion2']);
  assert.match(steps.texts.get(2), /^function toVersion2\(db\) \{\n.*s2.*\n\}$/);
  assert.deepEqual(storedShape(MIGRATIONS([1]), {}).stores, ["createObjectStore('s1', { keyPath: 'id' })"]);
});

test('a matching snapshot passes; a missing step or a step out of STEPS fails', () => {
  const current = stateOf(MIGRATIONS([1, 2]));
  assert.deepEqual(storedShapeProblems({ ...current, snapshot: { dbVersion: 2, shape: current.shape } }, null), []);
  const gap = stateOf(MIGRATIONS([1, 3]));
  assert.match(storedShapeProblems({ ...gap, snapshot: { dbVersion: 2, shape: gap.shape } }, null)[0], /toVersion1 … toVersionN/);
  const unlisted = stateOf(MIGRATIONS([1, 2]).replace('toVersion1, toVersion2', 'toVersion1'));
  assert.match(storedShapeProblems({ ...unlisted, snapshot: { dbVersion: 2, shape: unlisted.shape } }, null)[0], /STEPS lists toVersion1\)/);
});

test('a changed shape without a new dbVersion fails, with one that updates the snapshot it passes', () => {
  const before = stateOf(MIGRATIONS([1]));
  const snapshot = { dbVersion: 1, shape: before.shape };
  const field = stateOf(MIGRATIONS([1]), { Song: ['id: string', '[video]: string', '[tempo]: number'] });
  assert.match(storedShapeProblems({ ...field, snapshot }, null)[0], /stored shape changed.*Add a step toVersion2/);
  const stepped = stateOf(MIGRATIONS([1, 2]));
  assert.match(storedShapeProblems({ ...stepped, snapshot }, null)[0], /says dbVersion 1, but .* has 2 steps/);
  assert.deepEqual(storedShapeProblems({ ...stepped, snapshot: { dbVersion: 2, shape: stepped.shape } }, { steps: before.steps, snapshot }), []);
  assert.match(storedShapeProblems({ ...before, snapshot: null }, null)[0], /missing/);
  assert.match(storedShapeProblems({ ...before, shape: { stores: [], records: { Song: null } }, snapshot }, null)[0], /no '@typedef \{object\} Song'/);
});

test('a snapshot rewritten without a new dbVersion and a changed released step fail against the base', () => {
  const base = stateOf(MIGRATIONS([1]));
  const baseState = { steps: base.steps, snapshot: { dbVersion: 1, shape: base.shape } };
  const field = stateOf(MIGRATIONS([1]), { Song: ['id: string'] });
  assert.match(storedShapeProblems({ ...field, snapshot: { dbVersion: 1, shape: field.shape } }, baseState)[0], /shape changed but its dbVersion \(1\) did not/);
  const edited = stateOf(MIGRATIONS([1]).replace("keyPath: 'id'", "keyPath: 'uid'"));
  const problems = storedShapeProblems({ ...edited, snapshot: { dbVersion: 1, shape: edited.shape } }, baseState);
  assert.ok(problems.some((problem) => /released step toVersion1 changed/.test(problem)));
});

// Rule: legal and security texts speak in the third person (docs/product/writing-style.md).
test('the first person in a security text is reported, but not in code, comments or link targets', () => {
  assert.deepEqual(firstPersonProblems('SECURITY.md', 'The author replies. <!-- we --> `my` [Terms](https://example.com/our/)'), []);
  const problems = firstPersonProblems('SECURITY.md', 'We reply soon.\nWrite to me, not to me twice.');
  assert.equal(problems.length, 2);
  assert.match(problems[0], /SECURITY\.md: says 'We'.*third person/);
});
