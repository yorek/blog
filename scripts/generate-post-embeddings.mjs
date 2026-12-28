import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = path.join(root, 'src/content/posts');
const outputFile = path.join(root, 'src/data/post-embeddings.json');
const model = process.env.OLLAMA_EMBED_MODEL ?? 'nomic-embed-text:v1.5';
const ollamaHost = (process.env.OLLAMA_HOST ?? 'http://127.0.0.1:11434').replace(/\/$/, '');
const maxWords = 420;
const overlapWords = 45;

function scalar(frontmatter, key) {
  const match = frontmatter.match(new RegExp(`^${key}:\\s*(.*?)\\s*$`, 'm'));
  if (!match) return '';
  const value = match[1];
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  if (value.startsWith('"') && value.endsWith('"')) {
    try { return JSON.parse(value); } catch { return value.slice(1, -1); }
  }
  return value;
}

function readPost(source, id) {
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) throw new Error(`${id}: expected YAML frontmatter between --- lines`);
  const [, frontmatter, rawBody] = match;
  return {
    id,
    title: scalar(frontmatter, 'title'),
    description: scalar(frontmatter, 'description'),
    draft: /^draft:\s*true\s*$/m.test(frontmatter),
    body: rawBody.trim(),
  };
}

function cleanMarkdown(markdown) {
  return markdown
    .replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, ' ')
    .replace(/^~~~[^\n]*\n[\s\S]*?^~~~\s*$/gm, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*([-*_]\s*){3,}$/gm, ' ')
    .replace(/[`*_~>#]/g, '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitIntoChunks(text) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let current = [];
  let wordCount = 0;

  const flush = () => {
    if (current.length) chunks.push(current.join(' '));
    current = [];
    wordCount = 0;
  };

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/);
    if (words.length > maxWords) {
      flush();
      for (let offset = 0; offset < words.length; offset += maxWords - overlapWords) {
        const part = words.slice(offset, offset + maxWords);
        if (part.length) chunks.push(part.join(' '));
        if (offset + maxWords >= words.length) break;
      }
      continue;
    }
    if (wordCount + words.length > maxWords) flush();
    current.push(paragraph);
    wordCount += words.length;
  }
  flush();
  return chunks;
}

function hashPost(post) {
  return createHash('sha256').update(`${post.title}\n${post.description}\n${post.body}`).digest('hex');
}

async function embed(inputs) {
  const response = await fetch(`${ollamaHost}/api/embed`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, input: inputs.map((text) => `clustering: ${text}`), truncate: false }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Ollama returned ${response.status}: ${body}`);
  }
  const result = await response.json();
  if (!Array.isArray(result.embeddings) || result.embeddings.length !== inputs.length) {
    throw new Error('Ollama returned an unexpected embedding response');
  }
  return result.embeddings;
}

const files = (await readdir(postsDir)).filter((file) => /\.mdx?$/.test(file)).sort();
const posts = [];
for (const file of files) {
  const id = file.replace(/\.mdx?$/, '');
  const post = readPost(await readFile(path.join(postsDir, file), 'utf8'), id);
  if (post.draft) continue;
  const text = cleanMarkdown(`${post.title}\n\n${post.description}\n\n${post.body}`);
  posts.push({ ...post, chunks: splitIntoChunks(text) });
}

if (posts.length === 0) throw new Error('No published posts found');
if (posts.some((post) => post.chunks.length === 0)) throw new Error('At least one post produced no embedding chunks');

const index = { model, generatedAt: new Date().toISOString(), posts: {} };
let totalChunks = 0;
for (const post of posts) {
  const vectors = [];
  for (let offset = 0; offset < post.chunks.length; offset += 32) {
    vectors.push(...await embed(post.chunks.slice(offset, offset + 32)));
  }
  index.posts[post.id] = { contentHash: hashPost(post), chunks: vectors };
  totalChunks += vectors.length;
  process.stdout.write(`Embedded ${post.id}: ${vectors.length} chunk(s)\n`);
}

await mkdir(path.dirname(outputFile), { recursive: true });
await writeFile(outputFile, `${JSON.stringify(index, null, 2)}\n`);
process.stdout.write(`Wrote ${totalChunks} embeddings for ${posts.length} posts to ${path.relative(root, outputFile)}\n`);
