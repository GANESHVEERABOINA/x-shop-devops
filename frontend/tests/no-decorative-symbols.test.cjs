const assert = require('node:assert/strict');
const { readdir, readFile } = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');

const decorative = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u20E3→↗✕⌘]/u;

async function inspect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await inspect(file);
    else if (/\.(?:jsx?|mjs|css|html)$/.test(file)) {
      const text = (await readFile(file, 'utf8')).replaceAll('©', '');
      assert.doesNotMatch(text, decorative, `Use text or a purposeful SVG control in ${file}`);
    }
  }
}

test('storefront and admin UI source contain no decorative glyphs', async () => {
  for (const root of ['../../frontend/src', '../../admin/src']) {
    await inspect(path.resolve(__dirname, root));
  }
});
