import { ActiveVitalState, CharacterSheet, SessionMemo } from '../types';

const KEYS = {
  CHARACTERS: 'trismegistus_v2_characters',
  SELECTED_INDEX: 'trismegistus_v2_selected_index',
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
    // 欠けやすい配列フィールドは安全に補完
    const normalized: CharacterSheet = {
      ...json,
      session_history: Array.isArray(json.session_history) ? json.session_history : [],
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
