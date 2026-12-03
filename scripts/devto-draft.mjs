// Create (or update) a dev.to article from a blog post, as an unpublished draft.
// Usage: DEVTO_API_KEY=... node scripts/devto-draft.mjs src/content/posts/<post>.md [--publish] [--cover=<image url>]
import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';

const SITE = 'https://blog.davidemauri.it';
const API = 'https://dev.to/api';

const [file, ...flags] = process.argv.slice(2);
const publish = flags.includes('--publish');
const cover = flags.find((f) => f.startsWith('--cover='))?.slice('--cover='.length);
const key = process.env.DEVTO_API_KEY;
if (!file || !key) {
  console.error('Usage: DEVTO_API_KEY=... node scripts/devto-draft.mjs <post.md> [--publish] [--cover=<image url>]');
  process.exit(1);
}

const raw = readFileSync(file, 'utf8');
const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
if (!match) throw new Error(`No frontmatter in ${file}`);
const [, fm, body] = match;

const field = (name) => {
  const m = fm.match(new RegExp(`^${name}:\\s*(.*)$`, 'm'));
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : undefined;
};
const tags = (fm.match(/^tags:\s*\[(.*)\]$/m)?.[1] ?? '')
  .split(',')
  .map((t) => t.trim().replace(/^['"]|['"]$/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''))
  .filter(Boolean)
  .slice(0, 4); // dev.to allows at most 4 alphanumeric tags

const id = basename(file, extname(file));
const canonical_url = `${SITE}/post/${id}/`;
const article = {
  title: field('title'),
  description: field('description'),
  body_markdown: body.trim() + '\n',
  tags,
  canonical_url,
  published: publish,
  ...(cover && { main_image: cover }),
};

const headers = {
  'api-key': key,
  'Content-Type': 'application/json',
  Accept: 'application/vnd.forem.api-v1+json',
  'User-Agent': 'blog-devto-draft', // dev.to rejects requests without a User-Agent
};

// Reuse an existing article with the same canonical URL, so re-running updates instead of duplicating.
const mine = await fetch(`${API}/articles/me/all?per_page=1000`, { headers });
if (!mine.ok) throw new Error(`Listing articles failed: ${mine.status} ${await mine.text()}`);
const existing = (await mine.json()).find((a) => a.canonical_url === canonical_url);

const res = await fetch(existing ? `${API}/articles/${existing.id}` : `${API}/articles`, {
  method: existing ? 'PUT' : 'POST',
  headers,
  body: JSON.stringify({ article }),
});
if (!res.ok) throw new Error(`dev.to ${existing ? 'update' : 'create'} failed: ${res.status} ${await res.text()}`);
const out = await res.json();
console.log(JSON.stringify({ action: existing ? 'updated' : 'created', id: out.id, published: out.published, url: out.url, canonical_url }));
