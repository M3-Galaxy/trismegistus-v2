import { CharacterSheet, CoC7Judgement, DiceRollEntry, ActiveVitalState } from '../types';
import { INITIAL_VALUE_GROUPS, OCCUPATION_CALC_METHODS, SKILL_DICTIONARY } from '../constants';

// 1〜sidesの乱数を返す（crypto.getRandomValues使用で偏りを防止）
export function rollDie(sides: number): number {
  if (sides <= 1) return 1;
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] % sides) + 1;
}

// 複数ダイスを振る（例: 3d6）
export function rollDice(count: number, sides: number): number[] {
  const results: number[] = [];
  for (let i = 0; i < count; i++) {
    results.push(rollDie(sides));
  }
  return results;
}

// 簡易ダイス式をパースして振る（例: "1d6", "1d10+1", "2d6-1", "1"）
export function rollExpression(expr: string): { total: number; detail: string } {
  const cleaned = expr.trim().toLowerCase().replace(/\s+/g, '');
  if (/^\d+$/.test(cleaned)) {
    const val = parseInt(cleaned, 10);
    return { total: val, detail: `${val}` };
  }
  const match = cleaned.match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!match) {
    return { total: 0, detail: '不正なダイス式' };
  }
  const count = match[1] ? Math.min(20, Math.max(1, parseInt(match[1], 10))) : 1;
  const sides = Math.min(1000, Math.max(2, parseInt(match[2], 10)));
  const mod = match[3] ? parseInt(match[3], 10) : 0;
  const rolls = rollDice(count, sides);
  const sum = rolls.reduce((a, b) => a + b, 0);
  const total = Math.max(0, sum + mod);
  const modStr = mod > 0 ? `+${mod}` : mod < 0 ? `${mod}` : '';
  const detail = count > 1 ? `[${rolls.join('+')}]${modStr}=${total}` : `${rolls[0]}${modStr}=${total}`;
  return { total, detail };
}

// クトゥルフ神話TRPG（第7版準拠）1d100判定
export function judgeCoC7(rolled: number, target: number): CoC7Judgement {
  if (rolled === 1) return 'クリティカル';
  // 目標値50未満は96〜100がファンブル、50以上は100のみファンブル
  if (rolled === 100 || (target < 50 && rolled >= 96)) return 'ファンブル';
  if (rolled <= Math.floor(target / 5)) return 'イクストリーム成功';
  if (rolled <= Math.floor(target / 2)) return 'ハード成功';
  if (rolled <= target) return 'レギュラー成功';
  return '失敗';
}

// 1d100技能判定を実行してエントリを返す（actorName指定時はバディ2人プレイ用に名前を付与）
export function rollCoC7Skill(label: string, target: number, actorName?: string): DiceRollEntry {
  const rolled = rollDie(100);
  const judgement = judgeCoC7(rolled, target);
  const now = new Date();
  const timestamp = now.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const prefix = actorName ? `【判定（${actorName}）】` : '【判定】';
  const formattedText = `${prefix}${label} (目標${target}) → 1d100=${rolled} 【${judgement}】`;

  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    actorName,
    label,
    expression: '1d100',
    rolled,
    target,
    judgement,
    formattedText,
  };
}

// 能力値から派生ステータス（HP/MP/SAN/MOV/DB/BUILD等）を計算
export function calculateDerivedStatus(
  c: CharacterSheet['characteristics']
): CharacterSheet['status'] {
  const HP = Math.floor((c.CON + c.SIZ) / 10);
  const MP = Math.floor(c.POW / 5);
  const SAN = c.POW;
  const IDA = c.INT;
  const KNOW = c.EDU;

  let MOV = 8;
  if (c.DEX < c.SIZ && c.STR < c.SIZ) MOV = 7;
  else if (c.DEX > c.SIZ && c.STR > c.SIZ) MOV = 9;

  const strSiz = c.STR + c.SIZ;
  let DB = '0';
  let BUILD = 0;
  if (strSiz <= 64) {
    DB = '-2';
    BUILD = -2;
  } else if (strSiz <= 84) {
    DB = '-1';
    BUILD = -1;
  } else if (strSiz <= 124) {
    DB = '0';
    BUILD = 0;
  } else if (strSiz <= 164) {
    DB = '+1D4';
    BUILD = 1;
  } else if (strSiz <= 204) {
    DB = '+1D6';
    BUILD = 2;
  } else {
    DB = '+2D6';
    BUILD = 3;
  }

  return { HP, MP, SAN, MOV, IDA, KNOW, DB, BUILD };
}

// 新規探索者の初期テンプレートを生成
export function createEmptyCharacter(): CharacterSheet {
  const characteristics = {
    STR: 50,
    CON: 50,
    SIZ: 55,
    DEX: 50,
    APP: 50,
    INT: 60,
    POW: 55,
    EDU: 65,
    LUK: 50,
  };
  const status = calculateDerivedStatus(characteristics);
  const occMethod = OCCUPATION_CALC_METHODS[0];
  const occupational = occMethod.formula(characteristics);
  const interest = characteristics.INT * 2;

  const skills = SKILL_DICTIONARY.map((s) => {
    let initialValue = 0;
    if (s.group === 'Special') {
      if (s.name === '回避') initialValue = Math.floor(characteristics.DEX / 2);
      else if (s.name === '母国語') initialValue = characteristics.EDU;
      else initialValue = 0;
    } else {
      initialValue = INITIAL_VALUE_GROUPS[s.group];
    }
    return {
      name: s.name,
      initialValue,
      occupationalPoints: 0,
      interestPoints: 0,
      total: initialValue,
      group: s.group,
    };
  });

  return {
    personal_data: {
      name: '',
      occupation: '',
      age: '25',
      sex: '',
      residence: '',
      ideology: '',
      appearance: '',
      occupationCalcMethod: occMethod.id,
    },
    characteristics,
    status,
    skills,
    points: {
      occupational,
      interest,
      remainingOccupational: occupational,
      remainingInterest: interest,
    },
    backstory: {
      key_connection: '',
      meaningful_location: '',
      treasured_possession: '',
    },
    session_history: [],
    special_rewards: [],
    titles: [],
  };
}

// 能力値をランダム生成（CoC7版: 3d6*5 / (2d6+6)*5）
export function rollRandomCharacteristics(): CharacterSheet['characteristics'] {
  const r3d6x5 = () => rollDice(3, 6).reduce((a, b) => a + b, 0) * 5;
  const r2d6p6x5 = () => (rollDice(2, 6).reduce((a, b) => a + b, 0) + 6) * 5;
  return {
    STR: r3d6x5(),
    CON: r3d6x5(),
    SIZ: r2d6p6x5(),
    DEX: r3d6x5(),
    APP: r3d6x5(),
    INT: r2d6p6x5(),
    POW: r3d6x5(),
    EDU: r2d6p6x5(),
    LUK: r3d6x5(),
  };
}

// 探索者の初期バイタル状態を作成
export function createInitialVitals(sheet: CharacterSheet): ActiveVitalState {
  return {
    currentHP: sheet.status.HP,
    currentMP: sheet.status.MP,
    currentSAN: sheet.status.SAN,
    currentLUK: sheet.characteristics.LUK,
    dailySanLoss: 0,
  };
}

// Gemini公式アプリ貼り付け用の探索者要約テキストを生成
export function formatCharacterSummary(
  sheet: CharacterSheet,
  vitals?: ActiveVitalState
): string {
  const { personal_data: pd, characteristics: ch, status: st, skills, backstory: bs } = sheet;
  const topSkills = skills
    .filter((s) => s.occupationalPoints > 0 || s.interestPoints > 0 || s.total >= 40)
    .sort((a, b) => b.total - a.total);

  const hp = vitals ? vitals.currentHP : st.HP;
  const mp = vitals ? vitals.currentMP : st.MP;
  const san = vitals ? vitals.currentSAN : st.SAN;
  const luk = vitals ? vitals.currentLUK : ch.LUK;

  return [
    `■ 探索者：${pd.name || '無名'}（${pd.occupation || '職業未設定'} / ${pd.age || '?'}歳 / ${pd.sex || '?'}）`,
    `■ 能力値：STR ${ch.STR} / CON ${ch.CON} / POW ${ch.POW} / DEX ${ch.DEX} / APP ${ch.APP} / SIZ ${ch.SIZ} / INT ${ch.INT} / EDU ${ch.EDU}`,
    `■ 現在値：HP ${hp}/${st.HP} / MP ${mp}/${st.MP} / SAN ${san}/${st.SAN} / 幸運 ${luk} / DB ${st.DB}`,
    `■ 主な技能：${topSkills.map((s) => `${s.name} ${s.total}%`).join('、') || '初期値のみ'}`,
    pd.appearance ? `■ 外見：${pd.appearance}` : '',
    pd.ideology ? `■ 信念：${pd.ideology}` : '',
    bs.key_connection ? `■ 大切な人：${bs.key_connection}` : '',
    bs.meaningful_location ? `■ 重要な場所：${bs.meaningful_location}` : '',
    bs.treasured_possession ? `■ 秘蔵の品：${bs.treasured_possession}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
