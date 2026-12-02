// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import snowflakeSql from './src/lib/snowflake-sql.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://blog.davidemauri.it',
  trailingSlash: 'always',
  redirects: {
    '/blog/[...slug]': '/post/[...slug]',
  },
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      langs: ['sql', snowflakeSql],
    },
  },
  fonts: [
    {
      // Downloaded at build time and self-hosted; visitors never call Google.
      provider: fontProviders.google(),
      name: 'Roboto',
      cssVariable: '--font-body',
      weights: [400, 500, 700],
      styles: ['normal', 'italic'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      // Headings font, matching www.davidemauri.it.
      provider: fontProviders.google(),
      name: 'Sora',
      cssVariable: '--font-heading',
      weights: [400, 500, 600],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Avenir Next', 'system-ui', 'sans-serif'],
    },
  ],
});
