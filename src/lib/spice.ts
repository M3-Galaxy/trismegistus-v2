// シナリオ生成用のランダムスパイス（発想のタネ）を日本語Wikipedia APIから取得するユーティリティ

export interface SpiceFetchResult {
  words: string[];
  source: 'wikipedia' | 'fallback';
}

// オフライン時やAPI取得失敗時に使う予備ワード集
const FALLBACK_SPICE_WORDS: string[] = [
  '蓄音機',
  '熱水噴出孔',
  '終電',
  '硝子細工',
  '忘れ物預かり所',
  '潮汐',
  '写植',
  '防波堤',
  '温室',
  '郵便局',
  '鏡像',
  '鉱山鉄道',
  '砂時計',
  '古い地図',
  '夜間飛行',
  '調律',
  '水没林',
  '公衆電話',
  '標本室',
  '暗室',
  '路面電車',
  '紙飛行機',
  '灯台守',
  '古書店',
  '自動販売機',
  '観覧車',
  '無線交信',
  '塩田',
  '地下街',
  '手紙の束',
  '時計塔',
  '水族館',
  '霧笛',
  '刺繍',
  '貯水池',
  '夜行バス',
  '映画館',
  '万華鏡',
  '踏切',
  '気象観測',
];

// シナリオのタネにしづらい機械的な記事タイトル（年号・一覧・曖昧さ回避など）を軽く除外
function isNoisyWikipediaTitle(title: string): boolean {
  const trimmed = title.trim();
  if (!trimmed) return true;
  if (/^(紀元前)?\d{1,4}年(\s*の.*)?$/.test(trimmed)) return true;
  if (/^\d{1,2}月\d{1,2}日$/.test(trimmed)) return true;
  if (/の一覧$/.test(trimmed)) return true;
  if (/\(曖昧さ回避\)$/.test(trimmed)) return true;
  if (/^\(\d+\)\s/.test(trimmed)) return true;
  return false;
}

// crypto.getRandomValues を使って配列から重複なく指定件数をランダム抽出
function pickRandomFallbackWords(count: number): string[] {
  const pool = [...FALLBACK_SPICE_WORDS];
  const picked: string[] = [];
  const buf = new Uint32Array(1);

  while (picked.length < count && pool.length > 0) {
    crypto.getRandomValues(buf);
    const idx = buf[0] % pool.length;
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

interface MediaWikiRandomResponse {
  query?: {
    random?: Array<{
      id?: number;
      ns?: number;
      title?: string;
    }>;
  };
}

/**
 * 日本語版Wikipediaの公式MediaWiki APIからランダムな記事タイトルをcount件取得する。
 * ネットワークエラーやオフライン時はアプリ内蔵の予備ワード集へフォールバックする。
 */
export async function fetchRandomSpices(count = 3): Promise<SpiceFetchResult> {
  // フィルタ除外分を見込んで1リクエストで多めに取得する
  const requestLimit = Math.max(count + 5, 8);
  const endpoint =
    `https://ja.wikipedia.org/w/api.php?action=query&list=random` +
    `&rnnamespace=0&rnlimit=${requestLimit}&format=json&origin=*`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Wikipedia API HTTP ${res.status}`);
    }

    const data = (await res.json()) as MediaWikiRandomResponse;
    const rawTitles = (data.query?.random ?? [])
      .map((item) => item.title?.trim() ?? '')
      .filter(Boolean);

    // 重複を除きつつノイズをフィルタ
    const uniqueRaw = Array.from(new Set(rawTitles));
    const filtered = uniqueRaw.filter((t) => !isNoisyWikipediaTitle(t));

    // フィルタ後が不足した場合のみ、フィルタ前の記事から補完する
    const selected = [...filtered];
    for (const title of uniqueRaw) {
      if (selected.length >= count) break;
      if (!selected.includes(title)) {
        selected.push(title);
      }
    }

    if (selected.length >= count) {
      return {
        words: selected.slice(0, count),
        source: 'wikipedia',
      };
    }

    throw new Error('Wikipedia API returned insufficient titles');
  } catch {
    return {
      words: pickRandomFallbackWords(count),
      source: 'fallback',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
