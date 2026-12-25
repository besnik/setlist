// Scanner of JavaScript source for the project check (tools/check.js, tools/check-texts.js):
// tells code from comments, strings, templates and regular expressions. A small scanner
// instead of a parser (no dependency): a `/` is a regular expression unless it follows a value.

const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

/**
 * @typedef {object} Template a template literal
 * @property {string} tag the name right before it, e.g. 'html'; '' for none
 * @property {number} start index of its opening backtick
 * @property {number} end index after its closing backtick
 * @property {string[]} chunks its text between the `${…}`, as written in the source
 */

/**
 * Reads JavaScript source.
 * @param {string} source
 * @returns {{ code: string, strings: { start: number, end: number, text: string }[], templates: Template[] }}
 *   code: the source with comments, strings, template text and regular expressions blanked
 *   out, of the same length and lines, with the code inside `${…}` kept, so the braces left
 *   are the braces of the code; strings: the quoted strings, without their quotes
 */
export function scanCode(source) {
  const out = source.split(''); // UTF-16 units, so indexes match source
  const blank = (from, to) => { for (let i = from; i < to; i += 1) if (out[i] !== '\n') out[i] = ' '; };
  const strings = [];
  const templates = [];
  const open = []; // the templates whose `${` is open, each with the brace depth at which it closes
  let depth = 0;
  let i = 0;

  // Skips a template literal's text from i (after ` or the } of a `${…}`), up to its end or the next `${`.
  const templateText = (template) => {
    const start = i;
    while (i < source.length && source[i] !== '`' && !(source[i] === '$' && source[i + 1] === '{')) i += source[i] === '\\' ? 2 : 1;
    template.chunks.push(source.slice(start, i));
    if (source[i] === '`') { i += 1; template.end = i; blank(start, i); return; }
    i += 2;
    blank(start, i);
    open.push({ template, depth });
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
      strings.push({ start, end: i, text: source.slice(start + 1, i - 1) });
      blank(start, i);
    } else if (char === '`') {
      const template = { tag: /[\w$]*$/.exec(source.slice(Math.max(0, i - 40), i))[0], start: i, end: source.length, chunks: [] };
      templates.push(template);
      i += 1;
      blank(i - 1, i);
      templateText(template);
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
    } else if (char === '}' && open.at(-1)?.depth === depth - 1) {
      const { template } = open.pop();
      depth -= 1;
      blank(i, i + 1);
      i += 1;
      templateText(template);
    } else {
      if (char === '}') depth -= 1;
      i += 1;
    }
  }
  return { code: out.join(''), strings, templates };
}
