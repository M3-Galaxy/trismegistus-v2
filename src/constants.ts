import { CharacterSheet } from './types';

// オリジナル Trismegistus と互換の初期値グループ・技能辞書
export const INITIAL_VALUE_GROUPS = {
  Group_01: 1,
  Group_05: 5,
  Group_10: 10,
  Group_20: 20,
  Group_25: 25,
} as const;

export const SKILL_DICTIONARY: {
  name: string;
  group: keyof typeof INITIAL_VALUE_GROUPS | 'Special';
}[] = [
  { name: '目星', group: 'Group_25' },
  { name: '聞き耳', group: 'Group_20' },
  { name: '図書館', group: 'Group_20' },
  { name: '心理学', group: 'Group_10' },
  { name: '説得', group: 'Group_10' },
  { name: '言いくるめ', group: 'Group_05' },
  { name: '信用', group: 'Special' },
  { name: 'オカルト', group: 'Group_05' },
  { name: '隠密', group: 'Group_20' },
  { name: '回避', group: 'Special' },
  { name: '格闘（近接戦闘）', group: 'Group_25' },
  { name: '拳銃', group: 'Group_20' },
  { name: 'ライフル/ショットガン', group: 'Group_25' },
  { name: '投擲', group: 'Group_20' },
  { name: '医学', group: 'Group_01' },
  { name: '精神分析', group: 'Group_01' },
  { name: '考古学', group: 'Group_01' },
  { name: '鑑定', group: 'Group_01' },
  { name: '芸術/製作', group: 'Group_01' },
  { name: '科学', group: 'Group_01' },
  { name: '言語（ほか）', group: 'Group_01' },
  { name: '重機械操作', group: 'Group_05' },
  { name: '人類学', group: 'Group_10' },
  { name: '歴史', group: 'Group_10' },
  { name: '自然', group: 'Group_10' },
  { name: '追跡', group: 'Group_10' },
  { name: '変装', group: 'Group_20' },
  { name: '母国語', group: 'Special' },
];

export const OCCUPATION_CALC_METHODS = [
  { id: 'EDU4', label: 'EDU×4（知識重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 4 },
  { id: 'EDU2DEX2', label: 'EDU×2+DEX×2（運動能力重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 2 + c.DEX * 2 },
  { id: 'EDU2STR2', label: 'EDU×2+STR×2（身体能力重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 2 + c.STR * 2 },
  { id: 'EDU2APP2', label: 'EDU×2+APP×2（対人・魅力重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 2 + c.APP * 2 },
  { id: 'EDU2POW2', label: 'EDU×2+POW×2（精神・神秘重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 2 + c.POW * 2 },
  { id: 'EDU2SIZ2', label: 'EDU×2+SIZ×2（体格・重量重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 2 + c.SIZ * 2 },
  { id: 'EDU2INT2', label: 'EDU×2+INT×2（閃き・洞察重視職）', formula: (c: CharacterSheet['characteristics']) => c.EDU * 2 + c.INT * 2 },
];

export const SKILL_PRESETS = [
  {
    id: 'explorer',
    name: '探索型',
    skills: [
      { name: '目星', occ: 40, int: 10 },
      { name: '聞き耳', occ: 30, int: 10 },
      { name: '図書館', occ: 40, int: 0 },
      { name: '隠密', occ: 0, int: 30 },
    ],
  },
  {
    id: 'negotiator',
    name: '交渉型',
    skills: [
      { name: '説得', occ: 50, int: 0 },
      { name: '心理学', occ: 40, int: 10 },
      { name: '言いくるめ', occ: 30, int: 0 },
      { name: '信用', occ: 20, int: 0 },
    ],
  },
  {
    id: 'combatant',
    name: '戦闘型',
    skills: [
      { name: '格闘（近接戦闘）', occ: 50, int: 10 },
      { name: '回避', occ: 30, int: 0 },
      { name: '拳銃', occ: 40, int: 0 },
      { name: '目星', occ: 0, int: 20 },
    ],
  },
];

// ロールプレイセリフ・行動入力を助ける定型チップ
export const DEFAULT_RP_CHIPS: { label: string; text: string }[] = [
  { label: '周囲を調べる', text: '周囲に不審なものや手がかりがないか注意深く調べる。' },
  { label: '耳を澄ます', text: '物音や気配がないか静かに耳を澄ます。' },
  { label: '相手に尋ねる', text: '「少しお話を聞かせていただけますか？」' },
  { label: '相棒に相談', text: '「ねえ、これってどう思う……？」' },
  { label: '警戒して進む', text: '足音を忍ばせながら、慎重に先へ進む。' },
  { label: '資料を探す', text: '本棚や書類の山から関連しそうな資料を探す。' },
];
