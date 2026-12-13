// Name of the Cloudflare preview of a pull request (environments.md, Previews, M103):
// `pr-<number>-<slug>`, where the slug is the branch name in lower case with every
// run of characters outside a-z0-9 turned into one `-` (none at its ends), and the
// name is cut to 30 characters with no `-` at its end. `fix/sort-order` in #212 → `pr-212-fix-sort-order`.
// The number keeps two branches whose slugs collide apart. The name becomes part
// of the preview's address, so it holds only characters valid in a host name.
//
// The CI preview jobs pass the values as environment variables, never inside the
// command line (a branch name is text anyone who pushes a branch chooses):
//   PR_NUMBER=212 BRANCH=fix/sort-order node tools/preview-name.js

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_LENGTH = 30;

/**
 * Makes the preview name of a pull request.
 * @param {string} number the pull request's number
 * @param {string} branch the pull request's branch
 * @returns {string}
 * @throws {Error} when the number is not a positive whole number
 */
export function previewName(number, branch) {
  if (!/^[1-9][0-9]*$/.test(number ?? '')) throw new Error(`'${number}' is not a pull request number.`);
  const slug = (branch ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `pr-${number}-${slug}`.slice(0, MAX_LENGTH).replace(/-+$/, '');
}

function main() {
  try {
    console.log(previewName(process.env.PR_NUMBER, process.env.BRANCH));
  } catch (error) {
    console.error(`preview-name: ${error.message} Set PR_NUMBER and BRANCH.`);
    process.exit(1);
  }
}

// Run only when started as a script, not when imported by tests (see tools/check.js).
const isScript = resolve(process.argv[1] ?? '').toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isScript) main();
