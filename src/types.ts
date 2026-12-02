// オリジナル Trismegistus 互換の型定義 + v2コンパニオン拡張型

export interface SkillState {
  name: string;
  initialValue: number;
  occupationalPoints: number;
  interestPoints: number;
  total: number;
  group: string;
}

export interface SessionRecord {
  date: string;
  scenarioName: string;
  result: string;
  growth: string;
  notes: string;
}

export interface SpecialReward {
  name: string;
  effect: string;
  description: string;
}

export interface CharacterSheet {
  personal_data: {
    name: string;
    occupation: string;
    age: string;
    sex: string;
    residence: string;
    ideology: string;
    appearance: string;
    occupationCalcMethod: string;
  };
  characteristics: {
    STR: number;
    CON: number;
    SIZ: number;
    DEX: number;
    APP: number;
    INT: number;
    POW: number;
    EDU: number;
    LUK: number;
  };
  status: {
    HP: number;
    MP: number;
    SAN: number;
    MOV: number;
    IDA: number;
    KNOW: number;
    DB: string;
    BUILD: number;
  };
  skills: SkillState[];
  points: {
    occupational: number;
    interest: number;
    remainingOccupational: number;
    remainingInterest: number;
  };
  backstory: {
    key_connection: string;
    meaningful_location: string;
    treasured_possession: string;
  };
  session_history: SessionRecord[];
  special_rewards: SpecialReward[];
  titles: string[];
}

// 卓上プレイ中の変動ステータス（キャラシの最大値とは別に現在値を管理）
export interface ActiveVitalState {
  currentHP: number;
  currentMP: number;
  currentSAN: number;
  currentLUK: number;
  // 1日のSAN減少累計（不定の狂気判定用）
  dailySanLoss: number;
}

// ダイスロール結果の型
export type CoC7Judgement =
  | 'クリティカル'
  | 'イクストリーム成功'
  | 'ハード成功'
  | 'レギュラー成功'
  | '失敗'
  | 'ファンブル';

export interface DiceRollEntry {
  id: string;
  timestamp: string;
  actorName?: string;
  label: string;
  expression: string;
  rolled: number;
  target?: number;
  judgement?: CoC7Judgement;
  formattedText: string;
}

// セッションの進行スタイル（3モード）
export type PlayStyle = 'gm_and_buddy' | 'gm_and_support' | 'gm_only';

// セッション中の進行メモ
export interface SessionMemo {
  scenarioTitle: string;
  currentScene: string;
  clues: string;
  freeNotes: string;
}

export type AppTab = 'play' | 'characters' | 'bridge';
