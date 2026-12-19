// Videos of the spin-off AI Methods, read from its YouTube channel when the
// site is built; the list below is used if the channel cannot be read.
//
// Company news is not read automatically: the website's RSS feed
// (https://www.aimethods.com/blog-feed.xml) currently lists old posts, all
// stamped with the same date, so "latest news" cannot be told from it.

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

let videos: Promise<FeedItem[]> | undefined;

export const getCompanyVideos = () => (videos ??= loadVideos());
