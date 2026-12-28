import { AUTHOR, SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { getPosts } from '../lib/posts';

export async function GET() {
  const posts = await getPosts();
  const postLines = posts
    .map((post) => `- [${post.data.title}](https://blog.davidemauri.it/post/${post.id}/): ${post.data.description}`)
    .join('\n');

  return new Response(
    `# ${SITE_TITLE}\n\n> ${SITE_DESCRIPTION}. Written by ${AUTHOR}.\n\n## About\n\nThis blog covers data, databases, SQL, Snowflake, and AI. Posts are available as static HTML, with RSS and sitemap indexes for discovery.\n\n## Posts\n\n${postLines}\n\n## Feeds and discovery\n\n- [RSS feed](https://blog.davidemauri.it/rss.xml)\n- [Sitemap](https://blog.davidemauri.it/sitemap-index.xml)\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
}
