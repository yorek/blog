// Global site settings. Edit these to customize the blog.
export const SITE_TITLE = "Davide Mauri's Blog";
export const SITE_TAGLINE = 'Notes on data, databases and AI';
export const SITE_DESCRIPTION = SITE_TAGLINE;
export const AUTHOR = 'Davide Mauri';
export const AVATAR = 'https://github.com/yorek.png';

export const NAV = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/tags/', label: 'Tags', icon: 'tag' },
  { href: '/archives/', label: 'Archives', icon: 'archive' },
  { href: 'https://www.davidemauri.it/', label: 'About', icon: 'info' },
] as const;

export const SOCIAL = [
  { href: 'https://github.com/yorek', label: 'GitHub', icon: 'github' },
  { href: '/rss.xml', label: 'RSS', icon: 'rss' },
] as const;
