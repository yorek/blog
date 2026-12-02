import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createHighlighter } from 'shiki';
import snowflakeSql from '../src/lib/snowflake-sql.mjs';

const highlighter = await createHighlighter({
  themes: ['github-light'],
  langs: ['sql', snowflakeSql],
});

const render = (code) =>
  highlighter.codeToHtml(code, {
    lang: 'snowflake-sql',
    theme: 'github-light',
  });

const tokenSpans = (html) =>
  [...html.matchAll(/<span([^>]*)>([^<]*)<\/span>/g)].map(([, attributes, text]) => ({
    attributes,
    text: text.trim(),
  }));

const colorOf = (html, token) => {
  const span = tokenSpans(html).find(({ text }) => text.includes(token));
  assert.ok(span, `Expected ${JSON.stringify(token)} to be highlighted`);

  const color = span.attributes.match(/color:(#[\da-f]+)/i)?.[1];
  assert.ok(color, `Expected ${JSON.stringify(token)} to have a foreground color`);
  return color.toLowerCase();
};

const defaultColor = colorOf(render('plain_identifier'), 'plain_identifier');

test('all Snowflake SQL fences in the Advent post render', async () => {
  const post = await readFile(
    new URL('../src/content/posts/advent-of-code-2026-day-01.md', import.meta.url),
    'utf8',
  );
  const blocks = [...post.matchAll(/^```snowflake-sql\s*\r?\n([\s\S]*?)^```/gm)];

  assert.ok(blocks.length > 0, 'Expected the post to contain Snowflake SQL blocks');
  for (const [, code] of blocks) {
    assert.doesNotThrow(() => render(code));
  }
});

test('two-part table names stay in the default text color', () => {
  for (const code of [
    'CREATE OR REPLACE TABLE DAY01.INPUT;',
    'CREATE TABLE IF NOT EXISTS DAY01.INPUT;',
  ]) {
    assert.equal(colorOf(render(code), 'DAY01.INPUT'), defaultColor);
  }
});

test('Snowflake option values have a different color from their parameter names', () => {
  const html = render(`TYPE = CSV
FIELD_DELIMITER = NONE
COMPRESSION = NONE
MULTI_LINE = FALSE
FILE_FORMAT = (FORMAT_NAME = 'raw_lines')
ON_ERROR = ABORT_STATEMENT;`);
  const keywordColor = colorOf(html, 'FIELD_DELIMITER');
  const valueColor = colorOf(html, 'CSV');

  assert.notEqual(valueColor, keywordColor);
  for (const value of ['NONE', 'FALSE', 'ABORT_STATEMENT']) {
    assert.equal(colorOf(html, value), valueColor);
  }

  for (const keyword of ['FILE_FORMAT', 'FORMAT_NAME', 'ON_ERROR']) {
    assert.equal(colorOf(html, keyword), keywordColor);
  }
});

test('ACCUMULATE uses the same color as the SQL COUNT function', () => {
  const html = render('SELECT ACCUMULATE(value), COUNT(*)');
  assert.equal(colorOf(html, 'ACCUMULATE'), colorOf(html, 'COUNT'));
});

test('METADATA is highlighted while its dollar suffix and stage path stay default-colored', () => {
  const html = render('SELECT METADATA$FILE_ROW_NUMBER FROM @~/day-01-input.txt');

  assert.notEqual(colorOf(html, 'METADATA'), defaultColor);
  assert.equal(colorOf(html, '$FILE_ROW_NUMBER'), defaultColor);
  assert.equal(colorOf(html, '@~/day-01-input.txt'), defaultColor);
});
