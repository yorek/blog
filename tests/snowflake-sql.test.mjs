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

test('all Snowflake SQL fences in the Advent posts render', async () => {
  for (const name of ['advent-of-code-2026-day-01.md', 'advent-of-code-2026-day-02.md']) {
    const post = await readFile(new URL(`../src/content/posts/${name}`, import.meta.url), 'utf8');
    const blocks = [...post.matchAll(/^```snowflake-sql\s*\r?\n([\s\S]*?)^```/gm)];

    assert.ok(blocks.length > 0, `Expected ${name} to contain Snowflake SQL blocks`);
    for (const [, code] of blocks) {
      assert.doesNotThrow(() => render(code));
    }
  }
});

test('TEMPORARY, OVERWRITE and TARGET_LAG are keywords, DOWNSTREAM is a parameter value', () => {
  const html = render(`CREATE OR REPLACE TEMPORARY TABLE DAY02.INPUT AS SELECT 1;
INSERT OVERWRITE INTO DAY02.RAW_INPUT VALUES ($v);
CREATE OR REPLACE DYNAMIC TABLE DAY02.STEPS
  TARGET_LAG = DOWNSTREAM
  WAREHOUSE = COMPUTE_WH
AS SELECT 1;`);
  const keywordColor = colorOf(html, 'CREATE');
  const valueColor = colorOf(render('TYPE = CSV'), 'CSV');

  for (const keyword of ['TEMPORARY', 'OVERWRITE', 'TARGET_LAG']) {
    assert.equal(colorOf(html, keyword), keywordColor);
  }
  assert.equal(colorOf(html, 'DOWNSTREAM'), valueColor);
  assert.notEqual(valueColor, keywordColor);
  assert.equal(colorOf(render('ALTER DYNAMIC TABLE DAY02.MAX_STEPS REFRESH;'), 'REFRESH'), keywordColor);
  assert.equal(colorOf(render('CREATE TABLE IF NOT EXISTS DAY02.RAW_INPUT (s STRING);'), 'STRING'), keywordColor);
});

test('two-part table names stay in the default text color', () => {
  for (const code of [
    'CREATE OR REPLACE TABLE DAY01.INPUT;',
    'CREATE TABLE IF NOT EXISTS DAY01.INPUT;',
  ]) {
    assert.equal(colorOf(render(code), 'DAY01.INPUT'), defaultColor);
  }
});

test('single-part object names stay in the default text color', () => {
  for (const code of [
    'CREATE OR REPLACE SCHEMA DAY02;',
    'CREATE SCHEMA IF NOT EXISTS DAY02;',
    'CREATE DATABASE AdventOfCode;',
  ]) {
    const html = render(code);
    const name = code.includes('DAY02') ? 'DAY02' : 'AdventOfCode';
    assert.equal(colorOf(html, name), defaultColor, code);
  }
  const html = render('CREATE SCHEMA IF NOT EXISTS DAY02;');
  assert.equal(colorOf(html, 'IF'), colorOf(html, 'CREATE'));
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

test('option values have a different color from system functions', () => {
  const valueColor = colorOf(render('TARGET_LAG = DOWNSTREAM'), 'DOWNSTREAM');
  assert.notEqual(valueColor, colorOf(render('SELECT MOD(1, 2)'), 'MOD'));
  assert.notEqual(valueColor, defaultColor);
});

test('ACCUMULATE uses the same color as the SQL COUNT function', () => {
  const html = render('SELECT ACCUMULATE(value), COUNT(*)');
  assert.equal(colorOf(html, 'ACCUMULATE'), colorOf(html, 'COUNT'));
});

test('system functions use the function color, LATERAL is a keyword', () => {
  const html = render(`SELECT IFF(n > 0, 'yes', 'no'), POSITION(ch IN 'roygbv'), SUBSTR(s, 1, 1), LENGTH(s), MOD(n + 5, 6), DECODE(c, 'r', 1, 0), BITOR_AGG(mask), LISTAGG(v, '') WITHIN GROUP (ORDER BY n), COUNT(*)
FROM t, LATERAL FLATTEN(input => ARRAY_GENERATE_RANGE(1, 5)) f`);
  const functionColor = colorOf(html, 'COUNT');

  for (const fn of ['IFF', 'POSITION', 'SUBSTR', 'LENGTH', 'MOD', 'DECODE', 'BITOR_AGG', 'LISTAGG', 'FLATTEN', 'ARRAY_GENERATE_RANGE']) {
    assert.equal(colorOf(html, fn), functionColor, fn);
  }
  assert.equal(colorOf(html, 'LATERAL'), colorOf(html, 'SELECT'));
  assert.notEqual(functionColor, defaultColor);
});

test('METADATA is highlighted while its dollar suffix and stage path stay default-colored', () => {
  const html = render('SELECT METADATA$FILE_ROW_NUMBER FROM @~/day-01-input.txt');

  assert.notEqual(colorOf(html, 'METADATA'), defaultColor);
  assert.equal(colorOf(html, '$FILE_ROW_NUMBER'), defaultColor);
  assert.equal(colorOf(html, '@~/day-01-input.txt'), defaultColor);
});

test('stage column placeholders stay default-colored', () => {
  const html = render('SELECT $1, TRIM($2)');

  assert.equal(colorOf(html, '$1'), defaultColor);
  assert.equal(colorOf(html, '$2'), defaultColor);
});

test('dollar-dollar delimiters highlight multiline strings', () => {
  const html = render(`SET input = $$
rgbr
?rv
$$;`);
  const stringColor = colorOf(html, 'rgbr');

  assert.equal(colorOf(html, '$$'), stringColor);
  assert.notEqual(stringColor, defaultColor);
});
