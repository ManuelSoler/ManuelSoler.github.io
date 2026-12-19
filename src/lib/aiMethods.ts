// News and videos of the spin-off AI Methods, read when the site is built:
// news from the company website's RSS feed, videos from its YouTube channel.
// Both fall back quietly (a link, or the list below) if the source is down.

export interface FeedItem {
  title: string;
  url: string;
  date: Date | null;
  image: string | null;
}

const NEWS_FEED = 'https://www.aimethods.com/blog-feed.xml';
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

async function loadNews(): Promise<FeedItem[]> {
  try {
    const xml = await getText(NEWS_FEED);
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
      const date = new Date(clean(tag(item, 'pubDate')));
      return {
        title: clean(tag(item, 'title')),
        url: clean(tag(item, 'link')),
        date: Number.isNaN(date.getTime()) ? null : date,
        image: item.match(/<enclosure[^>]+url="([^"]+)"/)?.[1] ?? null,
      };
    });
    console.info(
      `[ai-methods] feed: ${items.length} items\n` +
        items.map((i) => `  ${i.date?.toISOString().slice(0, 10) ?? '????-??-??'}  ${i.title}  ${i.url}`).join('\n'),
    );
    // The feed is not guaranteed to be newest-first.
    return items.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0)).slice(0, 4);
  } catch (err) {
    console.warn(`[ai-methods] Could not load company news (${(err as Error).message}); showing link only.`);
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
