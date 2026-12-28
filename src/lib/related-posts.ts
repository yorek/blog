import { createHash } from 'node:crypto';
import index from '../data/post-embeddings.json';
import type { Post } from './posts';

interface EmbeddingPost {
  contentHash: string;
  chunks: number[][];
}

interface EmbeddingIndex {
  model: string;
  posts: Record<string, EmbeddingPost>;
}

const embeddings = index as EmbeddingIndex;

function contentHash(post: Post): string {
  return createHash('sha256')
    .update(`${post.data.title}\n${post.data.description}\n${post.body.trim()}`)
    .digest('hex');
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return -1;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA === 0 || normB === 0 ? -1 : dot / Math.sqrt(normA * normB);
}

function postSimilarity(source: number[][], candidate: number[][]): number {
  const strongestMatches = source
    .map((sourceChunk) => Math.max(...candidate.map((candidateChunk) => cosineSimilarity(sourceChunk, candidateChunk))))
    .sort((a, b) => b - a)
    .slice(0, 3);
  return strongestMatches.reduce((sum, score) => sum + score, 0) / strongestMatches.length;
}

/** Related published posts, ranked by the strongest chunk-to-chunk matches. */
export function getRelatedPosts(current: Post, posts: Post[], limit = 3): Post[] {
  const source = embeddings.posts[current.id];
  if (!source || source.contentHash !== contentHash(current) || source.chunks.length === 0) return [];

  return posts
    .filter((post) => post.id !== current.id && !post.data.draft)
    .flatMap((post) => {
      const candidate = embeddings.posts[post.id];
      if (!candidate || candidate.contentHash !== contentHash(post) || candidate.chunks.length === 0) return [];
      return [{ post, score: postSimilarity(source.chunks, candidate.chunks) }];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => post);
}
