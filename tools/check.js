// Project check (`npm run check`): verifies the rules from ARCHITECTURE.md that a
// machine can verify, and tells how to fix each problem it finds.
//
// Rules:
// 1. Every source file (.js, .css, .html) starts with a header comment.
// 2. Parts are isolated: a part imports only its own files. The only exception is
//    the app's pure domain layer (app/src/domain/), which other parts may import —
//    except tools/, which import nothing from app/, with one exception: the song report
//    (tools/song-report.js) reads songs with the app's own readers. Tests may import anything.
// 3. The app and the server (worker/) import only relative paths to existing files
//    (no packages, no CDN); the server may also import the runtime's own `cloudflare:` modules.
// 4. Layers inside app/src: main.js → ui → data → domain. A layer imports only
//    itself and layers to its right.
// 5. HTML and CSS load only files of their own part, by relative path: <script src>,
//    <link href>, src of media and frames, CSS url() and @import (nothing from other
//    websites, no root paths: relative paths work at any address, the root or a folder).
// 6. Only app/src/ui/html.js writes HTML into the page (innerHTML and similar);
//    everything else renders through its escaping `html` template (ADR P-0004).
// 7. The offline file list (FILES in app/sw.js) holds every published file of the
//    app — all files under app/ except sw.js itself and documentation (.md, .txt) —
//    and nothing that does not exist.
// 8. When a file under app/ differs from the base, VERSION in app/sw.js differs too.
//    Base: $CHECK_VERSION_BASE (CI: origin/main on a pull request, HEAD^ on deploy),
//    else origin/main. Skipped with a note when that base is missing locally.
// 9. Views and components (app/src/ui/views/, app/src/ui/components/) are pure:
//    state in, HTML out. They import only ui/html.js, ui/routes.js, other views
//    and components, and the domain layer, and use no browser globals.
// 10. app/src/main.js only wires the layers together: no state (let), no own
//    functions, no event listeners, no rendering and no work with the address.
// 11. No error is silently swallowed in app/, worker/ and tools/: no catch without its
//    error, no empty catch block and no .catch() with an empty handler.
// 12. In app/, only app/src/ui/log.js writes to the console.
// 13. Plan statuses agree (close-milestone skill): a done milestone has only done or
//     rejected tasks and links no ADR that is still proposed; every ADR is in the index
//     of its own folder; the status in the roadmap, the ADR indexes and the spec index
//     matches the status line of the file each row links to. ADRs live only in
//     docs/harness/decisions/ (Area: harness) and docs/product/decisions/ (Area: product);
//     the file name carries the prefix of its folder (H-NNNN-… / P-NNNN-…), the Area field of an ADR equals its folder, and numbers are unique within a prefix.
// 14. Task tables (milestones and improvements.md): every status is a lifecycle status,
//     a done task has a PR link, Kind in improvements.md is fix or change, and each
//     task ID appears only once across all files.
// 15. Every link to a heading in a markdown file (`file.md#anchor`, or `#anchor` within
//     the same file) points to a heading that exists, so a heading that is renamed or
//     removed does not leave a dead link behind.
// 16. No function in app/, worker/ and tools/ is longer than FUNCTION_LIMIT lines (its inner
//     functions included), unless the line above it says why:
//     `// check: long function — <reason>`.
// 17. Stored data (ARCHITECTURE.md, "Stored data and dbVersion"): the upgrade steps in
//     app/src/data/migrations.js are toVersion1 … toVersionN, listed in that order in
//     STEPS (dbVersion = N); the stored shape — the stores the steps create, and every
//     field of the stored record types (STORED_TYPES) — matches tools/stored-shape.json;
//     a change of the shape comes with a new dbVersion, and a step that is on the base
//     (released) never changes. Base as in rule 8.
// 18. SECURITY.md speaks in the third person (docs/product/writing-style.md). It is here and
//     not in a unit test, because a pull request with only markdown runs only this check.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SOURCE_EXTENSIONS = ['.js', '.css', '.html'];
const SKIP_DIRS = new Set(['.git', '.github', '.claude', 'node_modules', 'docs', 'test-results', 'playwright-report', '_site', '.wrangler']);
const LAYERS = ['domain', 'data', 'ui', 'main'];
const DOMAIN_DIR = 'app/src/domain/';
const SONG_REPORT = 'tools/song-report.js'; // the one tool that may import the domain layer
const RENDERER = 'app/src/ui/html.js';
const WORKER = 'app/sw.js';
const DEFAULT_BASE = 'origin/main';
const SECURITY_POLICY = 'SECURITY.md';
const MIGRATIONS = 'app/src/data/migrations.js';
const STORED_SHAPE = 'tools/stored-shape.json';
// The types of the records the database stores, by the file that defines each.
const STORED_TYPES = [
  ['Song', 'app/src/domain/songs.js'],
  ['Setlist', 'app/src/domain/setlists.js'],
  ['DeletionMark', 'app/src/domain/sync-file.js'],
  ['SyncBaseEntry', 'app/src/data/database.js'],
  ['GuestSetlist', 'app/src/domain/guest-setlist.js'],
  ['LedRoom', 'app/src/domain/led-room.js'],
];

/**
 * Returns a problem message when the file does not start with a header comment.
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @returns {string | null}
 */
export function headerProblem(path, source) {
  const lines = source.split('\n').map((line) => line.trim()).filter(Boolean);
  // A shebang or doctype may come before the header comment.
  const first = /^(#!|<!doctype)/i.test(lines[0] ?? '') ? lines[1] : lines[0];
  if (first && /^(\/\/|\/\*|<!--)/.test(first)) return null;
  return `${path}: missing header comment. Start the file with a short comment on what it is for (golden principle 12).`;
}

/**
 * Removes comments from source before a rule looks at it, so commented-out code
 * neither counts nor hides problems: block comments, and in JavaScript also lines
 * that start with //.
 * @param {string} source
 * @param {'js' | 'css'} [language]
 * @returns {string}
 */
export function stripComments(source, language = 'js') {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '');
  return language === 'js' ? code.replace(/^\s*\/\/.*$/gm, '') : code;
}

/**
 * Lists the module specifiers a JavaScript file imports (static, re-exports and dynamic).
 * @param {string} source
 * @returns {string[]}
 */
export function importsOf(source) {
  const code = stripComments(source);
  // A side-effect import (import './x.js') starts a statement: a line or follows a ';',
  // so a word "import" at the end of a string ('Nothing to import') is not one.
  const pattern = /\b(?:import|export)\s[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]|(?:^|;)[ \t]*import\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm;
  return [...code.matchAll(pattern)].map((match) => match[1] ?? match[2] ?? match[3]);
}

/** The layer of a file inside app/src, or null for files outside it. */
export function layerOf(path) {
  if (path === 'app/src/main.js') return 'main';
  const match = /^app\/src\/([^/]+)\//.exec(path);
  return match ? match[1] : null;
}

/**
 * Checks the imports of one JavaScript file against rules 2–4.
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @param {(path: string) => boolean} exists whether a repository-relative file exists
 * @returns {string[]} problem messages
 */
export function importProblems(path, source, exists) {
  const part = path.includes('/') ? path.split('/')[0] : null;
  if (part === null || part === 'tests') return []; // root config files and tests may import anything
  const problems = [];
  const layer = layerOf(path);

  if (part === 'app' && path.startsWith('app/src/') && !LAYERS.includes(layer)) {
    problems.push(`${path}: not in a layer. Put app code in app/src/domain, data or ui (see ARCHITECTURE.md, "Layers of the app").`);
  }

  for (const specifier of importsOf(source)) {
    const where = `${path}: imports '${specifier}'`;
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
      if (part === 'app') {
        problems.push(`${where} — the app has no runtime dependencies and loads nothing from other websites. Import our own files with a relative path ('./x.js').`);
      }
      if (part === 'worker' && !specifier.startsWith('cloudflare:')) {
        problems.push(`${where} — the server has no runtime dependencies (ADR P-0016). Import our own files with a relative path ('./x.js'), or a module of the runtime ('cloudflare:workers').`);
      }
      continue; // packages and Node built-ins are fine outside the app
    }

    const target = posix.normalize(posix.join(posix.dirname(path), specifier));
    if (!exists(target)) {
      problems.push(`${where}, but ${target} does not exist. Fix the path; browsers need the full file name including '.js'.`);
      continue;
    }

    const targetPart = target.split('/')[0];
    if (targetPart !== part) {
      const domainAllowed = (part !== 'tools' || path === SONG_REPORT) && target.startsWith(DOMAIN_DIR);
      if (!domainAllowed) {
        problems.push(`${where} from another part (${targetPart}/). Parts are isolated; only ${DOMAIN_DIR} may be shared, and tools/ import nothing from app/ (but the song report, which may import the domain layer; see ARCHITECTURE.md, "Repository layout").`);
      }
      continue;
    }

    const targetLayer = layerOf(target);
    if (layer && targetLayer && LAYERS.indexOf(targetLayer) > LAYERS.indexOf(layer)) {
      const allowed = LAYERS.slice(0, LAYERS.indexOf(layer) + 1).filter((name) => name !== 'main').join(', ');
      problems.push(`${where} from the ${targetLayer} layer. The ${layer} layer may import only: ${allowed}. Move the shared code to a lower layer or pass it in from the caller (see ARCHITECTURE.md, "Layers of the app").`);
    }
  }
  return problems;
}

/**
 * Lists the files an HTML or CSS file loads: <script src>, <link href> (except
 * rel=canonical, which loads nothing), src of <img>, <source>, <video>, <audio>,
 * <iframe> and <embed>, CSS url() and @import (in .css files and <style> blocks).
 * Inline data: URLs and fragment-only references are left out.
 * @param {string} path repository-relative path ending in .html or .css
 * @param {string} source file content
 * @returns {string[]}
 */
export function assetReferencesOf(path, source) {
  const references = [];
  const isHtml = path.endsWith('.html');
  // In HTML, only inline <style> blocks hold CSS; comments are left out.
  let css = source;
  if (isHtml) {
    const html = source.replace(/<!--[\s\S]*?-->/g, '');
    css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1]).join('\n');
    for (const [tag, name] of html.matchAll(/<(script|link|img|source|video|audio|iframe|embed)\b[^>]*>/gi)) {
      if (/\brel\s*=\s*["']?canonical\b/i.test(tag)) continue;
      const attribute = name.toLowerCase() === 'link' ? 'href' : 'src';
      const match = new RegExp(`\\b${attribute}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
      if (match) references.push(match[1] ?? match[2] ?? match[3]);
    }
  }
  css = stripComments(css, 'css');
  for (const match of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi)) {
    references.push(match.slice(1).find((value) => value !== undefined));
  }
  return references.filter((reference) => reference && !reference.startsWith('data:') && !reference.startsWith('#'));
}

/**
 * Checks the files an HTML or CSS file loads against rule 5.
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @param {(path: string) => boolean} exists whether a repository-relative file exists
 * @returns {string[]} problem messages
 */
export function assetProblems(path, source, exists) {
  const part = path.split('/')[0];
  if (!['app', 'site'].includes(part)) return [];
  const problems = [];
  for (const reference of assetReferencesOf(path, source)) {
    const where = `${path}: loads '${reference}'`;
    if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(reference)) {
      problems.push(`${where} — load only the part's own files by relative path ('styles/x.css', '../assets/x.woff2'). Nothing comes from other websites, and a root path ('/x') ties the app to one address; relative paths work at the root and in a folder.`);
      continue;
    }
    const target = posix.normalize(posix.join(posix.dirname(path), reference.split(/[?#]/)[0]));
    if (target.split('/')[0] !== part) {
      problems.push(`${where} from another part. Parts are isolated: copy the file into ${part}/ (see ARCHITECTURE.md, "Repository layout").`);
    } else if (!exists(target)) {
      problems.push(`${where}, but ${target} does not exist. Fix the path (relative to ${path}).`);
    }
  }
  return problems;
}

/**
 * Checks rule 6: app code other than the renderer must not write HTML strings into
 * the page, because they bypass escaping.
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @returns {string[]} problem messages
 */
export function rawHtmlProblems(path, source) {
  if (!path.startsWith('app/') || !path.endsWith('.js') || path === RENDERER) return [];
  const code = stripComments(source);
  const pattern = /\.(?:inner|outer)HTML\s*\+?=(?!=)|\b(?:insertAdjacentHTML|createContextualFragment|setHTMLUnsafe|parseHTMLUnsafe)\b|\bdocument\.write(?:ln)?\b/g;
  return [...new Set(code.match(pattern) ?? [])].map((found) =>
    `${path}: writes HTML directly ('${found.trim()}'). Build it with the html\`…\` template and insert it with render() from ${RENDERER}, which escape values (see ARCHITECTURE.md, "Layers of the app").`);
}

const PURE_UI_DIRS = ['app/src/ui/views/', 'app/src/ui/components/'];
const PURE_UI_IMPORTS = ['app/src/ui/html.js', 'app/src/ui/routes.js', ...PURE_UI_DIRS, DOMAIN_DIR];
const BROWSER_GLOBALS = /\b(?:window|document|location|history|navigator|localStorage|sessionStorage|indexedDB|fetch)\b/g;
// Calls that find, change or move the focus in a drawn page (M203 review: an element passed in
// lets a component change the page without any global).
const PAGE_CALLS = /\.(?:querySelector(?:All)?|getElementById|closest|setAttribute|removeAttribute|toggleAttribute|addEventListener|focus|blur|remove|append|prepend|replaceWith|scrollIntoView)\s*\(|\.(?:classList|dataset)\b/g;

/**
 * Checks rule 9: views and components only turn state into HTML. Loading data,
 * reacting to events, changing a drawn page and other side effects belong to the
 * screens (ui/screens/) and the ui/ modules they use.
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @returns {string[]} problem messages
 */
export function pureViewProblems(path, source) {
  if (!path.endsWith('.js') || !PURE_UI_DIRS.some((dir) => path.startsWith(dir))) return [];
  const hint = 'Views and components are pure: state in, HTML out. Do loading, events and other side effects in a screen (app/src/ui/screens/) and pass the result in (see ARCHITECTURE.md, "Screens and routing").';
  const problems = [];
  for (const specifier of importsOf(source)) {
    const target = posix.normalize(posix.join(posix.dirname(path), specifier));
    if (!PURE_UI_IMPORTS.some((allowed) => target === allowed || (allowed.endsWith('/') && target.startsWith(allowed)))) {
      problems.push(`${path}: imports '${specifier}'. ${hint}`);
    }
  }
  const code = stripComments(source).replace(/import\([^)]*\)/g, '');
  for (const name of new Set(code.match(BROWSER_GLOBALS) ?? [])) {
    problems.push(`${path}: uses '${name}'. ${hint}`);
  }
  for (const call of new Set(code.match(PAGE_CALLS) ?? [])) {
    problems.push(`${path}: works on the page ('${call.replace(/\s*\($/, '')}'). ${hint}`);
  }
  return problems;
}

const MAIN = 'app/src/main.js';
const MAIN_FORBIDDEN = /\blet\b|\bfunction\b|\baddEventListener\b|\bdelegate\(|\bonKeys\(|\brender\(|\bhistory\b|\blocation\b/g;

/**
 * Checks rule 10: start-up code stays small. Screen state, actions and routing
 * belong to the screens and the router (ARCHITECTURE.md, "Screens and routing").
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @returns {string[]} problem messages
 */
export function mainProblems(path, source) {
  if (path !== MAIN) return [];
  const code = stripComments(source);
  return [...new Set(code.match(MAIN_FORBIDDEN) ?? [])].map((found) =>
    `${MAIN}: uses '${found.replace('(', '')}'. main.js only wires the layers together: create the screens, start the router and the service worker. Put state, actions, rendering and work with the address into a screen (app/src/ui/screens/) or the router (see ARCHITECTURE.md, "Screens and routing").`);
}

const SWALLOWED = [
  [/\bcatch\s*\{/, 'a catch without its error'],
  [/\bcatch\s*\(\s*\w+\s*\)\s*\{\s*\}/, 'an empty catch block'],
  [/\.catch\(\s*(\(\s*\w*\s*\)|\w+)\s*=>\s*(\{\s*\}|undefined|null)\s*\)/, 'an empty .catch() handler'],
];
const LOG = 'app/src/ui/log.js';

/**
 * Checks rules 11 and 12: errors are handled or seen, and the app logs only
 * through its log (ARCHITECTURE.md, "Errors and logging"; golden principle 20).
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @returns {string[]} problem messages
 */
export function errorHandlingProblems(path, source) {
  if (!path.endsWith('.js') || !/^(app|worker|tools)\//.test(path)) return [];
  const code = stripComments(source);
  const problems = SWALLOWED.filter(([pattern]) => pattern.test(code)).map(([, what]) =>
    `${path}: ${what} hides every error. Catch only the expected case (by error name, type or code) and rethrow or log the rest (golden principle 20; ARCHITECTURE.md, "Errors and logging").`);
  if (path.startsWith('app/') && path !== LOG && /\bconsole\./.test(code)) {
    problems.push(`${path}: writes to the console. Use log.error / log.warn / log.info from ${LOG} (ARCHITECTURE.md, "Errors and logging").`);
  }
  return problems;
}

// Rule 16: function length.

export const FUNCTION_LIMIT = 200;
const LONG_MARKER = /^\s*\/\/\s*check:\s*long function\b(?:\s*[—–-]\s*(.*))?$/;
const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
const NOT_A_METHOD = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'function']);

/**
 * Blanks out comments, strings, template text and regular expressions of
 * JavaScript, keeping line breaks and the code inside template `${…}`, so the
 * braces left are the braces of the code. A small scanner instead of a parser
 * (no dependency): a `/` is a regular expression unless it follows a value.
 * @param {string} source
 * @returns {string} code of the same length and lines
 */
export function maskCode(source) {
  const out = source.split(''); // UTF-16 units, so indexes match source
  const blank = (from, to) => { for (let i = from; i < to; i += 1) if (out[i] !== '\n') out[i] = ' '; };
  const templates = []; // brace depth at which each open `${` closes
  let depth = 0;
  let i = 0;

  // Skips a template literal's text from i (after ` or the } of a `${…}`), up to its end or the next `${`.
  const templateText = () => {
    const start = i;
    while (i < source.length && source[i] !== '`' && !(source[i] === '$' && source[i + 1] === '{')) i += source[i] === '\\' ? 2 : 1;
    if (source[i] === '`') { i += 1; blank(start, i); return; }
    i += 2;
    blank(start, i);
    templates.push(depth);
    depth += 1;
  };
  const previousWord = () => /(\w+|[^\s\w])?\s*$/.exec(out.slice(Math.max(0, i - 40), i).join(''))?.[1] ?? '';

  while (i < source.length) {
    const char = source[i];
    const next = source[i + 1];
    if (char === '/' && next === '/') {
      const end = source.indexOf('\n', i);
      blank(i, end === -1 ? source.length : end);
      i = end === -1 ? source.length : end;
    } else if (char === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      blank(i, end === -1 ? source.length : end + 2);
      i = end === -1 ? source.length : end + 2;
    } else if (char === '"' || char === "'") {
      const start = i;
      i += 1;
      while (i < source.length && source[i] !== char && source[i] !== '\n') i += source[i] === '\\' ? 2 : 1;
      i += 1;
      blank(start, i);
    } else if (char === '`') {
      i += 1;
      blank(i - 1, i);
      templateText();
    // A / after a name, a number, ) ] or } is a division, so `if (x) /re/.test(y)` is misread (rare): keep such a regex in a constant.
    } else if (char === '/' && (!/^[\w$)\]}]$/.test(previousWord().slice(-1)) || REGEX_AFTER_WORD.has(previousWord()))) {
      const start = i;
      let inClass = false;
      i += 1;
      while (i < source.length && source[i] !== '\n' && (inClass || source[i] !== '/')) {
        if (source[i] === '\\') i += 1;
        else if (source[i] === '[') inClass = true;
        else if (source[i] === ']') inClass = false;
        i += 1;
      }
      i += 1;
      blank(start, i);
    } else if (char === '{') {
      depth += 1;
      i += 1;
    } else if (char === '}' && templates.at(-1) === depth - 1) {
      templates.pop();
      depth -= 1;
      blank(i, i + 1);
      i += 1;
      templateText();
    } else {
      if (char === '}') depth -= 1;
      i += 1;
    }
  }
  return out.join('');
}

/**
 * Lists the functions of a JavaScript file with their lines: declarations,
 * methods and arrow functions with a block body. A function's lines run from the
 * line of its name (or of `function`, or of the arrow's parameters) to its closing
 * brace, so they include the functions inside it.
 * @param {string} source
 * @returns {{ name: string, line: number, lines: number }[]} line is 1-based
 */
export function functionsOf(source) {
  const code = maskCode(source);
  const lineAt = (index) => code.slice(0, index).split('\n').length;
  const opens = [];
  const functions = [];
  for (let i = 0; i < code.length; i += 1) {
    if (code[i] === '{') opens.push(i);
    if (code[i] !== '}') continue;
    const open = opens.pop();
    const head = open === undefined ? null : functionHead(code, open);
    if (head) functions.push({ name: head.name, line: lineAt(head.start), lines: lineAt(i) - lineAt(head.start) + 1 });
  }
  return functions.sort((a, b) => a.line - b.line);
}

/** The name and start of the function whose body opens at code[open], or null when the brace opens no function. */
function functionHead(code, open) {
  const before = code.slice(0, open).trimEnd();
  if (before.endsWith('=>')) {
    let end = before.length - 2;
    while (/\s/.test(code[end - 1])) end -= 1;
    const params = code[end - 1] === ')' ? matchingParen(code, end - 1) : end - /[\w$]*$/.exec(code.slice(0, end))[0].length;
    const named = /(?:(?:const|let|var)\s+([\w$]+)\s*=|([\w$]+)\s*:|([\w$.]+)\s*=)\s*(?:async\s+)?$/.exec(code.slice(0, params));
    const name = named ? named[1] ?? named[2] ?? named[3] : '(arrow function)';
    return { name, start: named ? named.index + code.slice(named.index).search(/[\w$]/) : params };
  }
  if (!before.endsWith(')')) return null;
  const paren = matchingParen(code, before.length - 1);
  const named = /(?:\bfunction\b\s*\*?\s*([\w$]*)|([\w$]+))\s*$/.exec(code.slice(0, paren));
  if (!named) return null;
  if (named[2] !== undefined && NOT_A_METHOD.has(named[2])) return null;
  return { name: named[1] || named[2] || '(function)', start: named.index };
}

/** The index of the ( that matches the ) at code[close]. */
function matchingParen(code, close) {
  let depth = 0;
  for (let i = close; i >= 0; i -= 1) {
    if (code[i] === ')') depth += 1;
    if (code[i] === '(' && --depth === 0) return i;
  }
  return 0;
}

/**
 * Checks rule 16: no function in app/, worker/ or tools/ is longer than FUNCTION_LIMIT
 * lines, unless the line above it is a marker with a reason:
 * `// check: long function — <reason>`.
 * @param {string} path repository-relative path with forward slashes
 * @param {string} source file content
 * @returns {string[]} problem messages
 */
export function functionLengthProblems(path, source) {
  if (!path.endsWith('.js') || !/^(app|worker|tools)\//.test(path)) return [];
  const lines = source.split('\n');
  return functionsOf(source).filter((fn) => fn.lines > FUNCTION_LIMIT).flatMap((fn) => {
    const marker = LONG_MARKER.exec(lines[fn.line - 2] ?? '');
    if (marker?.[1]?.trim()) return [];
    const where = `${path}:${fn.line}: function ${fn.name} has ${fn.lines} lines (limit ${FUNCTION_LIMIT}).`;
    if (marker) return [`${where} Its marker gives no reason: write '// check: long function — <reason>'.`];
    return [`${where} Split it by its jobs into shorter functions. Only when it does one job that reads better in one piece, put '// check: long function — <reason>' on the line above it and name the marker in the PR (see ARCHITECTURE.md, "Function length").`];
  });
}

/** Whether an app file is documentation, which is published but not stored offline. */
export function isDocumentation(path) {
  return /\.(md|txt)$/i.test(path);
}

/**
 * Reads the offline file list (the FILES array) from the service worker.
 * @param {string} source content of app/sw.js
 * @returns {string[] | null} paths relative to app/, or null when there is no list
 */
export function offlineFilesOf(source) {
  const list = /\bconst\s+FILES\s*=\s*\[([\s\S]*?)\]/.exec(stripComments(source));
  return list ? [...list[1].matchAll(/['"]([^'"]+)['"]/g)].map((match) => match[1]) : null;
}

/**
 * Reads VERSION from the service worker.
 * @param {string} source content of app/sw.js
 * @returns {string | null}
 */
export function versionOf(source) {
  return /\bconst\s+VERSION\s*=\s*['"]([^'"]+)['"]/.exec(source)?.[1] ?? null;
}

/**
 * Checks rule 7: the offline list matches the published files of the app.
 * @param {string[] | null} listed the offline list, relative to app/
 * @param {string[]} appFiles repository-relative paths of all files under app/
 * @returns {string[]} problem messages
 */
export function offlineListProblems(listed, appFiles) {
  if (!listed) return [`${WORKER}: no offline file list found. Keep the list as 'const FILES = [ ... ];' (see ARCHITECTURE.md, "Offline and updates").`];
  const expected = appFiles.filter((path) => path !== WORKER && !isDocumentation(path)).map((path) => path.slice('app/'.length));
  const listedSet = new Set(listed);
  const expectedSet = new Set(expected);
  return [
    ...expected.filter((file) => !listedSet.has(file)).map((file) =>
      `${WORKER}: app/${file} is missing from the offline file list (FILES). Add '${file}' there and change VERSION, or the app breaks offline (see ARCHITECTURE.md, "Offline and updates").`),
    ...[...new Set(listed)].filter((file) => !expectedSet.has(file)).map((file) =>
      `${WORKER}: the offline file list (FILES) names '${file}', which is not a published file of the app (app/${file} does not exist, or it is sw.js or documentation). Remove it or fix the path; one missing file fails the whole install.`),
  ];
}

/**
 * Checks rule 8: a change under app/ comes with a new VERSION.
 * @param {string[]} changed repository-relative paths that differ from the base
 * @param {string | null} version VERSION now
 * @param {string | null} baseVersion VERSION in the base
 * @param {string} base the git revision compared against
 * @returns {string[]} problem messages
 */
export function versionProblems(changed, version, baseVersion, base) {
  const appChanges = changed.filter((path) => path.startsWith('app/'));
  if (!appChanges.length || version !== baseVersion) return [];
  const shown = appChanges.slice(0, 5).join(', ') + (appChanges.length > 5 ? ', …' : '');
  return [`${WORKER}: files under app/ changed against ${base} (${shown}), but VERSION is still '${version}'. Change VERSION in ${WORKER} (YYYY.MM.DD, .2, .3 for more releases on one day), otherwise installed apps never get the change (see ARCHITECTURE.md, "Offline and updates").`];
}

// Rule 13: statuses in the plan, the ADRs and the specs.

/**
 * The status in a document's "- **Status:** …" line, without its explanation after " — ".
 * @param {string} markdown
 * @returns {string | null}
 */
export function statusOf(markdown) {
  const match = /^- \*\*Status:\*\*\s*(.+)$/m.exec(markdown);
  return match ? match[1].split(' — ')[0].trim() : null;
}

/** The first word of a status, lowercase ("accepted (planning part …)" → "accepted"). */
const firstWord = (status) => (status ?? '').trim().split(/\s+/)[0].toLowerCase();

/**
 * The rows of all markdown tables in a document, each as an object keyed by its header cells.
 * @param {string} markdown
 * @returns {Record<string, string>[]}
 */
export function tableRows(markdown) {
  const lines = markdown.split(/\r?\n/);
  const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
  const rows = [];
  let header = null;
  lines.forEach((line, index) => {
    if (!line.trim().startsWith('|')) { header = null; return; }
    if (!header) {
      if (/^\s*\|[\s|:-]+\|\s*$/.test(lines[index + 1] ?? '')) header = cells(line);
      return;
    }
    if (/^\s*\|[\s|:-]+\|\s*$/.test(line)) return;
    const values = cells(line);
    rows.push(Object.fromEntries(header.map((name, i) => [name, values[i] ?? ''])));
  });
  return rows;
}

/** The target of the first markdown link in a table cell, without an anchor. */
const linkOf = (cell) => /\]\(([^)#\s]+)/.exec(cell ?? '')?.[1] ?? null;

/**
 * Checks a milestone file: a done milestone holds only done or rejected tasks and
 * links no ADR whose status is still proposed.
 * @param {string} path repository-relative path of the milestone file
 * @param {string} markdown its content
 * @param {(adrPath: string) => string | null} adrStatus status of an ADR by repository path
 * @returns {string[]} problem messages
 */
export function milestoneProblems(path, markdown, adrStatus) {
  if (firstWord(statusOf(markdown)) !== 'done') return [];
  const problems = tableRows(markdown)
    .filter((row) => /^T-\d+$/.test(row.ID ?? '') && row.Status !== undefined && !['done', 'rejected'].includes(firstWord(row.Status)))
    .map((row) => `${path}: the milestone is done, but task ${row.ID} is '${row.Status}'. Finish or reject it, or move it into the next milestone (close-milestone skill, step "Carry over open tasks").`);
  const adrs = new Set([...markdown.matchAll(/\]\(([^)#\s]*decisions\/[HP]-\d{4}-[^)#\s]+\.md)/g)].map((match) => posix.join(posix.dirname(path), match[1])));
  for (const adr of adrs) {
    if (firstWord(adrStatus(adr)) === 'proposed') problems.push(`${path}: the milestone is done, but it links ${adr}, which is still 'proposed'. Set the ADR (and its row in the ADR index) to the CEO's decision (close-milestone skill, step "Statuses").`);
  }
  return problems;
}

/**
 * Checks an index table (roadmap, ADR index, spec index): the Status cell of every row
 * that links a file must match the status line of that file.
 * @param {string} path repository-relative path of the index
 * @param {string} markdown its content
 * @param {(linkedPath: string) => string | null} fileStatus status of a linked file, or null when it has none
 * @param {{ wordOnly?: boolean }} [options] compare only the first word (ADR statuses carry notes)
 * @returns {string[]} problem messages
 */
export function indexStatusProblems(path, markdown, fileStatus, { wordOnly = false } = {}) {
  return tableRows(markdown).flatMap((row) => {
    const first = Object.values(row)[0];
    const link = linkOf(first);
    if (!link || !link.endsWith('.md') || row.Status === undefined) return [];
    const linked = posix.join(posix.dirname(path), link);
    const status = fileStatus(linked);
    if (status === null) return [];
    const same = wordOnly ? firstWord(status) === firstWord(row.Status) : status.toLowerCase() === row.Status.toLowerCase();
    return same ? [] : [`${path}: the row of ${linked} says '${row.Status}', but the file says '${status}'. Make them the same (close-milestone skill, step "Statuses").`];
  });
}

/**
 * Checks that every ADR file is listed in the ADR index.
 * @param {string} indexPath repository-relative path of the ADR index
 * @param {string} markdown its content
 * @param {string[]} adrPaths repository-relative paths of the ADR files (without the template)
 * @returns {string[]} problem messages
 */
export function adrIndexProblems(indexPath, markdown, adrPaths) {
  const listed = new Set(tableRows(markdown).map((row) => linkOf(Object.values(row)[0])).filter(Boolean).map((link) => posix.join(posix.dirname(indexPath), link)));
  return adrPaths.filter((adr) => !listed.has(adr)).map((adr) => `${indexPath}: ${adr} is missing from the index. Add a row with its number, title and status.`);
}

/** The two ADR folders and the Area each one holds (each has its own numbering: H-NNNN, P-NNNN). */
export const ADR_FOLDERS = { 'docs/harness/decisions': 'harness', 'docs/product/decisions': 'product' };

/**
 * Checks the ADR files: the file name starts with the prefix of its folder (H-NNNN for
 * harness, P-NNNN for product), the Area field equals the folder, a number is used once
 * per prefix, and no ADR (a file named H-NNNN-….md or P-NNNN-….md) lies outside the two folders.
 * @param {{ path: string, markdown: string | null }[]} adrs ADR files in the two folders
 * @param {string[]} otherPaths paths of all other markdown files of the repository
 * @returns {string[]} problem messages
 */
export function adrFileProblems(adrs, otherPaths) {
  const problems = [];
  const seen = new Map();
  for (const { path, markdown } of adrs) {
    const folder = posix.dirname(path);
    const expected = ADR_FOLDERS[folder];
    const area = /^- \*\*Area:\*\*\s*(\w+)/m.exec(markdown ?? '')?.[1] ?? null;
    if (area !== expected) problems.push(`${path}: the Area is '${area ?? 'missing'}', but the folder ${folder}/ holds '${expected}' ADRs. Set "- **Area:** ${expected}" or move the file (new-adr skill, step "Pick the area").`);
    const name = /^([HP])-(\d{4})-/.exec(posix.basename(path));
    if (!name || name[1] !== expected[0].toUpperCase()) {
      problems.push(`${path}: the file name must start with ${expected[0].toUpperCase()}-NNNN- (harness ADRs H-, product ADRs P-).`);
      continue;
    }
    const key = `${name[1]}-${name[2]}`;
    if (seen.has(key)) problems.push(`${path}: the number ${key} is already used by ${seen.get(key)}. Take the next free number of this prefix.`);
    else seen.set(key, path);
  }
  for (const path of otherPaths) {
    if (/^[HP]-\d{4}-.+\.md$/.test(posix.basename(path))) {
      problems.push(`${path}: a file named like an ADR (H-NNNN-….md or P-NNNN-….md) lies outside ${Object.keys(ADR_FOLDERS).join(' and ')}. Move it there or rename it.`);
    }
  }
  return problems;
}

const TASK_STATUSES = ['proposed', 'approved', 'in-progress', 'done', 'rejected'];

/**
 * Checks the task tables of the plan (milestones and improvements): the status is one
 * of the lifecycle statuses, a done task has a PR link (or says "(manual)" for work
 * done without a PR), a task of improvements.md has Kind `fix` or `change`, and a
 * task ID is used only once across all files.
 * @param {Record<string, string>} files repository-relative path → content of each plan file with tasks
 * @returns {string[]} problem messages
 */
export function taskTableProblems(files) {
  const problems = [];
  const firstSeen = new Map();
  for (const [path, markdown] of Object.entries(files)) {
    for (const row of tableRows(markdown)) {
      if (!/^T-\d+$/.test(row.ID ?? '') || row.Status === undefined) continue;
      const status = firstWord(row.Status);
      if (firstSeen.has(row.ID)) problems.push(`${path}: task ${row.ID} is already used in ${firstSeen.get(row.ID)}. Give it a new ID (the next free T-NNN).`);
      else firstSeen.set(row.ID, path);
      if (!TASK_STATUSES.includes(status)) problems.push(`${path}: task ${row.ID} has status '${row.Status}'. Use one of: ${TASK_STATUSES.join(', ')} (task lifecycle in docs/plan/README.md).`);
      if (status === 'done' && !/\]\(/.test(row.PR ?? '') && !/\(manual\)/.test(row.PR ?? '')) problems.push(`${path}: task ${row.ID} is done, but has no PR link. Add the link of the pull request that merged it.`);
      if (row.Kind !== undefined && !['fix', 'change'].includes(row.Kind)) problems.push(`${path}: task ${row.ID} has Kind '${row.Kind}'. Use 'fix' or 'change' (docs/plan/improvements.md).`);
    }
  }
  return problems;
}

/** Rule 14 over the repository's milestone and improvements files. */
function taskTableCheck() {
  const paths = ['docs/plan/improvements.md', ...readdirSync(join(ROOT, 'docs/plan/milestones')).filter((name) => name.endsWith('.md')).sort().map((name) => `docs/plan/milestones/${name}`)];
  return taskTableProblems(Object.fromEntries(paths.map((path) => [path, readFileSync(join(ROOT, path), 'utf8')])));
}

/** Removes fenced code blocks, so their lines are not read as headings or links. */
const withoutCodeBlocks = (markdown) => markdown.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '');

/**
 * The anchors of the headings of a markdown file, made the way GitHub makes them:
 * lowercase, formatting and punctuation removed, spaces as hyphens, and `-1`, `-2` added
 * to a heading that repeats an earlier one.
 * @param {string} markdown
 * @returns {Set<string>}
 */
export function headingAnchors(markdown) {
  const anchors = new Set();
  const counts = new Map();
  for (const match of withoutCodeBlocks(markdown).matchAll(/^ {0,3}#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$/gm)) {
    const base = match[1]
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_\s-]/gu, '')
      .trim()
      .replace(/\s/g, '-');
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    anchors.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return anchors;
}

/**
 * Checks the links to headings in one markdown file.
 * @param {string} path repository-relative path of the file
 * @param {string} markdown its content
 * @param {(targetPath: string) => Set<string> | null} anchorsOf anchors of a markdown file by repository path, or null when it does not exist
 * @returns {string[]} problem messages
 */
export function headingLinkProblems(path, markdown, anchorsOf) {
  const problems = [];
  const text = withoutCodeBlocks(markdown).replace(/`[^`\n]*`/g, '');
  for (const match of text.matchAll(/\]\(([^)\s#:]*)#([^)\s]+)\)/g)) {
    const [, file, rawAnchor] = match;
    if (file && !file.endsWith('.md')) continue;
    const target = file ? posix.join(posix.dirname(path), file) : path;
    let anchor = rawAnchor;
    try { anchor = decodeURIComponent(rawAnchor); } catch (error) { anchor = rawAnchor; }
    const anchors = target === path ? headingAnchors(markdown) : anchorsOf(target);
    if (anchors === null) problems.push(`${path}: the link ${file}#${rawAnchor} points to ${target}, which does not exist. Fix the path.`);
    else if (!anchors.has(anchor.toLowerCase())) problems.push(`${path}: the link ${file}#${rawAnchor} points to a heading that does not exist in ${target}. Fix the link to the current heading, or link the file without an anchor.`);
  }
  return problems;
}

/** All markdown files of the repository (not node_modules or .git), as repository-relative paths. */
function markdownFiles(dir = ROOT) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return ['.git', 'node_modules', 'test-results', 'playwright-report'].includes(entry.name) ? [] : markdownFiles(full);
    return entry.name.endsWith('.md') ? [relative(ROOT, full).split('\\').join('/')] : [];
  });
}

/** Rule 15 over all markdown files of the repository. */
function headingLinkCheck() {
  const files = markdownFiles();
  const contents = new Map(files.map((path) => [path, readFileSync(join(ROOT, path), 'utf8')]));
  const cache = new Map();
  const anchorsOf = (path) => {
    if (!contents.has(path)) return null;
    if (!cache.has(path)) cache.set(path, headingAnchors(contents.get(path)));
    return cache.get(path);
  };
  return files.flatMap((path) => headingLinkProblems(path, contents.get(path), anchorsOf));
}

/**
 * Checks that a legal or security text has no first person ("I", "we" and their forms).
 * Comments, code and link targets are not read as text.
 * @param {string} path repository-relative path of the file
 * @param {string} markdown its content
 * @returns {string[]} problem messages, one per word used
 */
export function firstPersonProblems(path, markdown) {
  const text = withoutCodeBlocks(markdown).replace(/<!--[\s\S]*?-->/g, '').replace(/`[^`\n]*`/g, '').replace(/\]\([^)]*\)/g, ']');
  const words = new Set([...text.matchAll(/\b(I|me|my|mine|we|us|our|ours)\b/gi)].map(([word]) => word));
  return [...words].map((word) => `${path}: says '${word}'. Legal and security texts speak in the third person: write "the author" or leave the person out (docs/product/writing-style.md).`);
}

/** Rule 13 over the repository's plan, ADR and spec files. */
function statusCheck() {
  const read = (path) => (statSync(join(ROOT, path), { throwIfNoEntry: false })?.isFile() ? readFileSync(join(ROOT, path), 'utf8') : null);
  const statusFile = (path) => { const markdown = read(path); return markdown === null ? null : statusOf(markdown); };
  const list = (dir) => readdirSync(join(ROOT, dir)).filter((name) => name.endsWith('.md')).map((name) => `${dir}/${name}`);
  const adrIndexes = { 'docs/harness/decisions': 'harness-decisions.md', 'docs/product/decisions': 'product-decisions.md' };
  const adrsOf = (dir) => list(dir).filter((path) => /\/[HP]-\d{4}-/.test(path));
  const adrPaths = Object.keys(adrIndexes).flatMap(adrsOf);
  const indexes = [
    ['docs/plan/roadmap.md', {}],
    ...Object.entries(adrIndexes).map(([dir, index]) => [`${dir}/${index}`, { wordOnly: true }]),
    ['docs/product/specs/index.md', {}],
  ];
  return [
    ...list('docs/plan/milestones').flatMap((path) => milestoneProblems(path, read(path), statusFile)),
    ...Object.entries(adrIndexes).flatMap(([dir, index]) => adrIndexProblems(`${dir}/${index}`, read(`${dir}/${index}`), adrsOf(dir))),
    ...adrFileProblems(adrPaths.map((path) => ({ path, markdown: read(path) })), markdownFiles().filter((path) => !adrPaths.includes(path))),
    ...indexes.flatMap(([path, options]) => indexStatusProblems(path, read(path), statusFile, options)),
  ];
}

/**
 * The fields of a JSDoc `@typedef {object} <name>` as 'name: type' (an optional field
 * keeps its brackets: '[source]: string'), or null when the file has no such typedef.
 * @param {string} source
 * @param {string} name
 * @returns {string[] | null}
 */
export function typedefFields(source, name) {
  const start = source.search(new RegExp(`@typedef\\s+\\{object\\}\\s+${name}\\b`));
  if (start < 0) return null;
  const block = source.slice(start, source.indexOf('*/', start));
  return [...block.matchAll(/@property\s+\{([^}]*)\}\s+(\[[\w$]+(?:=[^\]]*)?\]|[\w$]+)/g)].map(([, type, field]) => `${field.replace(/=[^\]]*/, '')}: ${type.trim()}`);
}

/**
 * The upgrade steps of migrations.js: the dbVersion of each `toVersionN` function in
 * the order they are written, the names listed in STEPS, and each step's source text.
 * @param {string} source
 * @returns {{ versions: number[], listed: string[], texts: Map<number, string> }}
 */
export function stepsOf(source) {
  const lines = source.split('\n');
  const texts = new Map();
  const versions = [];
  for (const fn of functionsOf(source)) {
    const match = /^toVersion(\d+)$/.exec(fn.name);
    if (!match) continue;
    versions.push(Number(match[1]));
    texts.set(Number(match[1]), lines.slice(fn.line - 1, fn.line - 1 + fn.lines).join('\n'));
  }
  const list = /\bSTEPS\s*=\s*Object\.freeze\(\[([^\]]*)\]\)/.exec(stripComments(source));
  const listed = list ? list[1].split(',').map((item) => item.trim()).filter(Boolean) : [];
  return { versions, listed, texts };
}

/**
 * The stored shape: the store calls of the steps (create or delete a store or an
 * index, with their arguments, in order) and the fields of each stored record type.
 * @param {string} migrations source of migrations.js
 * @param {Record<string, string[] | null>} records fields by type name
 * @returns {{ stores: string[], records: Record<string, string[] | null> }}
 */
export function storedShape(migrations, records) {
  const calls = [...stripComments(migrations).matchAll(/\b(createObjectStore|deleteObjectStore|createIndex|deleteIndex)\(([^)]*)\)/g)];
  return { stores: calls.map(([, call, args]) => `${call}(${args.replace(/\s+/g, ' ').trim()})`), records };
}

/**
 * Checks rule 17 on the current steps, shape and snapshot, and on the base's (null
 * when the base has none).
 * @param {{ steps: ReturnType<typeof stepsOf>, shape: object, snapshot: { dbVersion: number, shape: object } | null }} current
 * @param {{ steps: ReturnType<typeof stepsOf>, snapshot: { dbVersion: number, shape: object } | null } | null} base
 * @returns {string[]} problem messages
 */
export function storedShapeProblems(current, base) {
  const { steps, shape, snapshot } = current;
  const version = steps.versions.length;
  const expected = Array.from({ length: version }, (_, i) => `toVersion${i + 1}`);
  const problems = [];
  if (steps.versions.some((v, i) => v !== i + 1) || steps.listed.join() !== expected.join()) {
    problems.push(`${MIGRATIONS}: the steps must be functions toVersion1 … toVersionN, written and listed in STEPS in that order (found ${steps.versions.map((v) => `toVersion${v}`).join(', ') || 'none'}; STEPS lists ${steps.listed.join(', ') || 'nothing'}). One step per dbVersion, appended at the end.`);
  }
  for (const [type, fields] of Object.entries(shape.records)) {
    if (fields === null) problems.push(`check: the stored record type ${type} has no '@typedef {object} ${type}' in its file. Restore it or fix STORED_TYPES in tools/check.js.`);
  }
  const wanted = JSON.stringify({ dbVersion: version, shape }, null, 2);
  if (!snapshot) {
    problems.push(`${STORED_SHAPE}: missing. Write the stored shape into it:\n${wanted}`);
  } else if (snapshot.dbVersion !== version) {
    problems.push(`${STORED_SHAPE}: says dbVersion ${snapshot.dbVersion}, but ${MIGRATIONS} has ${version} steps. After adding a step, write the new version and shape into it:\n${wanted}`);
  } else if (JSON.stringify(snapshot.shape) !== JSON.stringify(shape)) {
    problems.push(`The stored shape changed (a store, index or field of ${Object.keys(shape.records).join(', ')}), but dbVersion is still ${version}. Add a step toVersion${version + 1} to ${MIGRATIONS} that converts the old records without losing any (a missing value gets a reasonable default), test it on an old database (seedDatabase in tests/app/stored.js) and with a unit test, then write the new version and shape into ${STORED_SHAPE} (ARCHITECTURE.md, "Stored data and dbVersion").`);
  }
  if (!base) return problems;
  if (base.snapshot && snapshot && base.snapshot.dbVersion === snapshot.dbVersion && JSON.stringify(base.snapshot.shape) !== JSON.stringify(snapshot.shape)) {
    problems.push(`${STORED_SHAPE}: its shape changed but its dbVersion (${snapshot.dbVersion}) did not. A change of the stored shape needs a new step and dbVersion; a released version never changes its shape.`);
  }
  for (const [v, text] of base.steps.texts) {
    if (steps.texts.get(v) !== text) problems.push(`${MIGRATIONS}: the released step toVersion${v} changed or is gone. Released steps are history: restore it and put the change into a new step.`);
  }
  return problems;
}

/** Runs git in the repository and returns its output, or null when git fails or is missing. */
function git(...args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (error) {
    // Expected: git exits with an error (e.g. no such base) or is not installed.
    if (error.status === undefined && error.code !== 'ENOENT') throw error;
    return null;
  }
}

/** Rule 8 against git: returns problems, or a note when the rule is skipped. */
function versionCheck() {
  const base = process.env.CHECK_VERSION_BASE || DEFAULT_BASE;
  const required = Boolean(process.env.CHECK_VERSION_BASE);
  if (git('rev-parse', '--verify', '--quiet', `${base}^{commit}`) === null) {
    if (required) return { problems: [`check: base ${base} for the version rule (CHECK_VERSION_BASE) is missing. Fetch it (e.g. 'git fetch origin main') or fix the workflow.`] };
    return { note: `check: version rule skipped — ${base} is missing (run 'git fetch origin main' to check it).` };
  }
  // Compares the base with the working tree, so uncommitted edits count too.
  const diff = git('diff', '--name-only', base, '--', 'app/');
  const untracked = git('ls-files', '--others', '--exclude-standard', '--', 'app/');
  if (diff === null || untracked === null) return { problems: [`check: could not compare app/ with ${base} (git diff failed).`] };
  const changed = [...diff.split('\n'), ...untracked.split('\n')].filter(Boolean);
  const baseSource = git('show', `${base}:${WORKER}`);
  const version = versionOf(readFileSync(join(ROOT, WORKER), 'utf8'));
  return { problems: versionProblems(changed, version, baseSource === null ? null : versionOf(baseSource), base) };
}

/** Rule 17 against the files and, when it is there, the base. */
function storedShapeCheck() {
  const read = (path) => readFileSync(join(ROOT, path), 'utf8');
  const parseSnapshot = (text) => (text === null ? null : JSON.parse(text));
  const migrations = read(MIGRATIONS);
  const records = Object.fromEntries(STORED_TYPES.map(([type, path]) => [type, typedefFields(read(path), type)]));
  const snapshotPath = join(ROOT, STORED_SHAPE);
  const snapshot = statSync(snapshotPath, { throwIfNoEntry: false }) ? parseSnapshot(readFileSync(snapshotPath, 'utf8')) : null;
  const current = { steps: stepsOf(migrations), shape: storedShape(migrations, records), snapshot };
  const base = process.env.CHECK_VERSION_BASE || DEFAULT_BASE;
  const baseMigrations = git('show', `${base}:${MIGRATIONS}`);
  const baseState = baseMigrations === null ? null : { steps: stepsOf(baseMigrations), snapshot: parseSnapshot(git('show', `${base}:${STORED_SHAPE}`)) };
  return storedShapeProblems(current, baseState);
}

/** Repository-relative paths of all files under app/. */
function appFiles(dir = join(ROOT, 'app')) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? appFiles(full) : [relative(ROOT, full).split('\\').join('/')];
  });
}

/** Repository-relative paths (forward slashes) of all source files to check. */
function sourceFiles(dir = ROOT) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : sourceFiles(full);
    const path = relative(ROOT, full).split('\\').join('/');
    return SOURCE_EXTENSIONS.some((ext) => path.endsWith(ext)) ? [path] : [];
  });
}

function main() {
  // Only files count: browsers do not resolve a folder to its index file.
  const exists = (path) => statSync(join(ROOT, path), { throwIfNoEntry: false })?.isFile() ?? false;
  const files = sourceFiles();
  const problems = files.flatMap((path) => {
    const source = readFileSync(join(ROOT, path), 'utf8');
    const header = headerProblem(path, source);
    const references = path.endsWith('.js') ? importProblems(path, source, exists) : assetProblems(path, source, exists);
    return [...(header ? [header] : []), ...references, ...rawHtmlProblems(path, source), ...pureViewProblems(path, source), ...mainProblems(path, source), ...errorHandlingProblems(path, source), ...functionLengthProblems(path, source)];
  });
  problems.push(...offlineListProblems(offlineFilesOf(readFileSync(join(ROOT, WORKER), 'utf8')), appFiles()));
  problems.push(...statusCheck());
  problems.push(...taskTableCheck());
  problems.push(...headingLinkCheck());
  problems.push(...firstPersonProblems(SECURITY_POLICY, readFileSync(join(ROOT, SECURITY_POLICY), 'utf8')));
  problems.push(...storedShapeCheck());
  const version = versionCheck();
  problems.push(...(version.problems ?? []));
  if (version.note) console.log(version.note);

  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\ncheck: ${problems.length} problem(s) in ${files.length} files.`);
    process.exit(1);
  }
  console.log(`check: ${files.length} files OK.`);
}

// Run only when started as a script, not when imported by tests. Paths are compared
// case-insensitively because Windows may report the drive letter in either case.
const isScript = resolve(process.argv[1] ?? '').toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isScript) main();
