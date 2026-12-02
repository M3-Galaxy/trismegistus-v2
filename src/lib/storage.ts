import { ActiveVitalState, CharacterSheet, PlayStyle, SessionMemo, SessionRecord } from '../types';

const KEYS = {
  CHARACTERS: 'trismegistus_v2_characters',
  SELECTED_INDEX: 'trismegistus_v2_selected_index',
  BUDDY_INDEX: 'trismegistus_v2_buddy_index',
  PLAY_STYLE: 'trismegistus_v2_play_style',
  VITALS_MAP: 'trismegistus_v2_vitals_map',
  MEMO: 'trismegistus_v2_memo',
  CUSTOM_CHIPS: 'trismegistus_v2_custom_chips',
} as const;

// 探索者一覧の読み込み
export function loadCharacters(): CharacterSheet[] {
  try {
    const raw = localStorage.getItem(KEYS.CHARACTERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCharacters(characters: CharacterSheet[]): void {
  localStorage.setItem(KEYS.CHARACTERS, JSON.stringify(characters));
}

export function loadSelectedIndex(): number {
  const raw = localStorage.getItem(KEYS.SELECTED_INDEX);
  const idx = raw ? parseInt(raw, 10) : 0;
  return Number.isNaN(idx) ? 0 : Math.max(0, idx);
}

export function saveSelectedIndex(index: number): void {
  localStorage.setItem(KEYS.SELECTED_INDEX, String(index));
}

// 相棒（バディ）探索者のインデックス読み書き（未選択は null）
export function loadBuddyIndex(): number | null {
  const raw = localStorage.getItem(KEYS.BUDDY_INDEX);
  if (raw === null || raw === '') return null;
  const idx = parseInt(raw, 10);
  return Number.isNaN(idx) || idx < 0 ? null : idx;
}

export function saveBuddyIndex(index: number | null): void {
  if (index === null) {
    localStorage.removeItem(KEYS.BUDDY_INDEX);
  } else {
    localStorage.setItem(KEYS.BUDDY_INDEX, String(index));
  }
}

// 進行スタイルの読み書き
export function loadPlayStyle(): PlayStyle {
  const raw = localStorage.getItem(KEYS.PLAY_STYLE);
  if (raw === 'gm_and_buddy' || raw === 'gm_and_support' || raw === 'gm_only') {
    return raw;
  }
  return 'gm_and_support';
}

export function savePlayStyle(style: PlayStyle): void {
  localStorage.setItem(KEYS.PLAY_STYLE, style);
}

// 探索者ごとの現在バイタル（インデックスまたは名前キー）
export function loadVitalsMap(): Record<string, ActiveVitalState> {
  try {
    const raw = localStorage.getItem(KEYS.VITALS_MAP);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveVitalsMap(map: Record<string, ActiveVitalState>): void {
  localStorage.setItem(KEYS.VITALS_MAP, JSON.stringify(map));
}

export function loadMemo(): SessionMemo {
  try {
    const raw = localStorage.getItem(KEYS.MEMO);
    if (raw) return JSON.parse(raw);
  } catch {
    // 初期値へフォールバック
  }
  return {
    scenarioTitle: '',
    currentScene: '',
    clues: '',
    freeNotes: '',
  };
}

export function saveMemo(memo: SessionMemo): void {
  localStorage.setItem(KEYS.MEMO, JSON.stringify(memo));
}

export function loadCustomChips(): { label: string; text: string }[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_CHIPS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomChips(chips: { label: string; text: string }[]): void {
  localStorage.setItem(KEYS.CUSTOM_CHIPS, JSON.stringify(chips));
}

// Trismegistus互換JSONのバリデーション
export function parseCharacterJSON(text: string): { ok: true; data: CharacterSheet } | { ok: false; error: string } {
  try {
    const json = JSON.parse(text);
    if (!json || typeof json !== 'object') {
      return { ok: false, error: 'JSONオブジェクトではありません。' };
    }
    if (!json.personal_data || !json.characteristics || !json.status || !Array.isArray(json.skills)) {
      return { ok: false, error: 'Trismegistus形式の必須項目（personal_data / characteristics / status / skills）が不足しています。' };
    }
    // v1形式の session_history（scenario_title / outcome / san_change）も自動正規化
    const rawHistory = Array.isArray(json.session_history) ? json.session_history : [];
    const normalizedHistory: SessionRecord[] = rawHistory.map((rec: Record<string, unknown>) => {
      const sanChange = typeof rec.san_change === 'number' ? rec.san_change : 0;
      const defaultGrowth =
        sanChange !== 0 ? `SAN変動 ${sanChange > 0 ? '+' : ''}${sanChange}` : '';
      return {
        date: typeof rec.date === 'string' ? rec.date : '',
        scenarioName:
          typeof rec.scenarioName === 'string'
            ? rec.scenarioName
            : typeof rec.scenario_title === 'string'
            ? rec.scenario_title
            : '',
        result:
          typeof rec.result === 'string'
            ? rec.result
            : typeof rec.outcome === 'string'
            ? rec.outcome
            : '',
        growth: typeof rec.growth === 'string' ? rec.growth : defaultGrowth,
        notes: typeof rec.notes === 'string' ? rec.notes : '',
      };
    });

    // 欠けやすい配列フィールドは安全に補完
    const normalized: CharacterSheet = {
      ...json,
      session_history: normalizedHistory,
      special_rewards: Array.isArray(json.special_rewards) ? json.special_rewards : [],
      titles: Array.isArray(json.titles) ? json.titles : [],
      backstory: json.backstory || {
        key_connection: '',
        meaningful_location: '',
        treasured_possession: '',
      },
      points: json.points || {
        occupational: 0,
        interest: 0,
        remainingOccupational: 0,
        remainingInterest: 0,
      },
    };
    return { ok: true, data: normalized };
  } catch {
    return { ok: false, error: 'JSONの構文解析に失敗しました。ファイル内容を確認してください。' };
  }
}

// クリップボードコピー（フォールバック付き）
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // フォールバックへ
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
