// News and videos of the spin-off AI Methods, read when the site is built.
//
// News: the website's RSS feed is not usable (it lists old posts, all stamped
// with the same date), so the posts are taken from the site map instead and
// the real title, date and picture are read from each post's own page.
// Videos: from the company's YouTube channel.
// Both fall back quietly (a link, or the list below) if the source is down.

export interface FeedItem {
  title: string;
  url: string;
  date: Date | null;
  image: string | null;
}

const YOUTUBE_FEED = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCsM5Ed6AFOrTaq6_HW7H5Qw';

const clean = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? '';

async function getText(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

const SITEMAP = 'https://www.aimethods.com/blog-posts-sitemap.xml';

const meta = (html: string, property: string) =>
  html.match(new RegExp(`<meta[^>]+property="${property}"[^>]+content="([^"]*)"`))?.[1] ?? '';

// Wix serves pictures at any size asked for in the address; ask for a small one.
function smallImage(url: string): string | null {
  if (!url) return null;
  return url.replace(/\/v1\/fill\/w_(\d+),h_(\d+)/, (_, w, h) => {
    const width = Math.min(Number(w), 800);
    return `/v1/fill/w_${width},h_${Math.round((width * Number(h)) / Number(w))}`;
  });
}

async function loadNews(): Promise<FeedItem[]> {
  try {
    const sitemap = await getText(SITEMAP);
    // The most recently changed posts are the candidates for "latest news".
    const candidates = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)]
      .map(([, entry]) => ({ url: clean(tag(entry, 'loc')), changed: clean(tag(entry, 'lastmod')) }))
      .filter((p) => p.url.includes('/post/'))
      .sort((a, b) => b.changed.localeCompare(a.changed))
      .slice(0, 8);

    const posts = await Promise.all(
      candidates.map(async ({ url }): Promise<FeedItem | null> => {
        try {
          const html = await getText(url);
          const date = new Date(meta(html, 'article:published_time'));
          const title = clean(meta(html, 'og:title'));
          if (!title) return null;
          return {
            title,
            url,
            date: Number.isNaN(date.getTime()) ? null : date,
            image: smallImage(meta(html, 'og:image').replace(/&amp;/g, '&')),
          };
        } catch {
          return null;
        }
      }),
    );
    return posts
      .filter((p): p is FeedItem => p !== null && p.date !== null)
      .sort((a, b) => b.date!.getTime() - a.date!.getTime())
      .slice(0, 4);
  } catch (err) {
    console.warn(`[ai-methods] Could not load company news (${(err as Error).message}); showing links only.`);
    return [];
  }
}

// Used only if the YouTube feed cannot be read at build time.
const VIDEO_FALLBACK: FeedItem[] = [
  ['Qbrx12njmwY', 'Anticipate the weather, improve your aviation operations with AI METHODS', '2026-11-23'],
  ['jcFPPhIIVEY', 'ISSR-Aware: AI Forecasts of Contrail-Prone Skies | SESAR Innovation Days 2026', '2026-12-04'],
  ['52tOfnkH7Cw', 'The KAIROS project: Interview with Aniel Jardines', '2026-03-17'],
  ['ETIBCEiI7t4', 'AI Methods x Airspace World 2025', '2025-05-16'],
  ['xGspVFNOwg4', 'AI METHODS x ESA BIC Madrid Region', '2024-11-22'],
  ['gqMyUytUK5E', 'AI METHODS at ENAIRE Open Innovation acceleration program', '2024-04-26'],
].map(([id, title, date]) => video(id, title, new Date(date)));

function video(id: string, title: string, date: Date | null): FeedItem {
  return {
    title,
    url: `https://www.youtube.com/watch?v=${id}`,
    date,
    image: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  };
}

async function loadVideos(): Promise<FeedItem[]> {
  try {
    const xml = await getText(YOUTUBE_FEED);
    const items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) =>
      video(clean(tag(entry, 'yt:videoId')), clean(tag(entry, 'title')), new Date(clean(tag(entry, 'published')))),
    );
    return items.length > 0 ? items : VIDEO_FALLBACK;
  } catch (err) {
    console.warn(`[ai-methods] Could not load the video list (${(err as Error).message}); using the saved list.`);
    return VIDEO_FALLBACK;
  }
}

let news: Promise<FeedItem[]> | undefined;
let videos: Promise<FeedItem[]> | undefined;

export const getCompanyNews = () => (news ??= loadNews());
export const getCompanyVideos = () => (videos ??= loadVideos());
