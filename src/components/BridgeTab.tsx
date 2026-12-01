import React, { useState } from 'react';
import { Copy, BookOpen, ScrollText, StickyNote, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { ActiveVitalState, CharacterSheet, SessionMemo } from '../types';
import { formatCharacterSummary } from '../lib/dice';
import { copyToClipboard } from '../lib/storage';
import scenarioSkillMd from '../../skills/trismegistus-scenario/SKILL.md?raw';
import gmSkillMd from '../../skills/trismegistus-gm/SKILL.md?raw';

interface BridgeTabProps {
  character: CharacterSheet | null;
  vitals: ActiveVitalState | null;
  memo: SessionMemo;
  onUpdateMemo: (next: SessionMemo) => void;
  onNotify: (msg: string) => void;
}

export default function BridgeTab({
  character,
  vitals,
  memo,
  onUpdateMemo,
  onNotify,
}: BridgeTabProps) {
  const [scenarioWish, setScenarioWish] = useState(
    '現代日本、少し不気味だけど切なさもある短編ミステリーホラー（3〜4シーン程度）'
  );
  const [playStyle, setPlayStyle] = useState<'gm_and_partner' | 'gm_only'>('gm_and_partner');
  const [includeJson, setIncludeJson] = useState(false);
  const [openSkill, setOpenSkill] = useState<'scenario' | 'gm' | null>(null);

  const handleCopyStartPrompt = async () => {
    const styleInstruction =
      playStyle === 'gm_and_partner'
        ? 'GMとして進行しつつ、探索者に同行する相棒キャラクターも兼任してロールプレイしてください。'
        : 'GM専任として情景描写とNPCのロールプレイを行ってください。';

    const charBlock = character
      ? includeJson
        ? `【参加探索者（Trismegistus JSON）】\n\`\`\`json\n${JSON.stringify(character, null, 2)}\n\`\`\``
        : `【参加探索者】\n${formatCharacterSummary(character, vitals || undefined)}`
      : '【参加探索者】未選択（あとで共有します）';

    const prompt = [
      'これからクトゥルフ神話TRPG（第7版準拠）のセッションを始めたいです。',
      '登録済みの「trismegistus-scenario」スキルと「trismegistus-gm」スキルを使って進行をお願いします。',
      '',
      `【進行スタイル】\n${styleInstruction}`,
      '',
      `【シナリオの要望】\n${scenarioWish.trim() || 'おまかせ（短編ホラー）'}`,
      '',
      charBlock,
      '',
      'まずはネタバレなしでタイトル・舞台・あらすじを提示して、準備ができたら導入から始めてください！',
    ].join('\n');

    const ok = await copyToClipboard(prompt);
    onNotify(ok ? 'セッション開始プロンプトをコピーしました！' : 'コピーに失敗しました');
  };

  const handleCopySkill = async (title: string, content: string) => {
    const ok = await copyToClipboard(content);
    onNotify(ok ? `${title} をコピーしました（Gemini公式アプリのスキル登録に貼れます）` : 'コピーに失敗しました');
  };

  const handleCopyMemo = async () => {
    const text = [
      memo.scenarioTitle ? `■ シナリオ：${memo.scenarioTitle}` : '',
      memo.currentScene ? `■ 現在シーン：${memo.currentScene}` : '',
      memo.clues ? `■ 手がかり・情報：\n${memo.clues}` : '',
      memo.freeNotes ? `■ メモ：\n${memo.freeNotes}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    if (!text) {
      onNotify('コピーするメモがありません');
      return;
    }
    const ok = await copyToClipboard(text);
    onNotify(ok ? 'セッションメモをコピーしました' : 'コピーに失敗しました');
  };

  return (
    <div className="space-y-4 pb-6">
      {/* ① セッション開始プロンプトビルダー */}
      <section className="bg-surface rounded-2xl border border-accent/30 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-accent" />
          <h2 className="font-serif font-bold text-sm text-ivory">
            セッション開始プロンプト作成
          </h2>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          選択中の探索者データと要望をまとめてコピーします。Gemini公式アプリの新しいチャットに貼るだけですぐ卓を始められます。
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setPlayStyle('gm_and_partner')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition ${playStyle === 'gm_and_partner'
              ? 'bg-accent/20 border-accent/50 text-accent'
              : 'bg-bg border-white/10 text-muted'
              }`}
          >
            GM兼相棒として遊ぶ
          </button>
          <button
            onClick={() => setPlayStyle('gm_only')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition ${playStyle === 'gm_only'
              ? 'bg-accent/20 border-accent/50 text-accent'
              : 'bg-bg border-white/10 text-muted'
              }`}
          >
            GM専任で進行
          </button>
        </div>

        <div>
          <label className="block text-[11px] text-muted mb-1">シナリオの要望</label>
          <textarea
            rows={2}
            value={scenarioWish}
            onChange={(e) => setScenarioWish(e.target.value)}
            className="w-full bg-bg border border-white/15 rounded-xl p-2.5 text-xs text-ivory focus:outline-none focus:border-accent"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={includeJson}
            onChange={(e) => setIncludeJson(e.target.checked)}
            className="accent-[#d4b886] w-4 h-4"
          />
          要約テキストではなく探索者JSON全文を埋め込む
        </label>

        <button
          onClick={handleCopyStartPrompt}
          className="w-full flex items-center justify-center gap-2 bg-accent hover:bg-accent-strong text-bg font-bold py-3 rounded-xl text-xs active:scale-[0.99] transition"
        >
          <Copy size={15} />
          セッション開始プロンプトをコピー
        </button>
      </section>

      {/* ② Trismegistus互換スキル（2種） */}
      <section className="bg-surface rounded-2xl border border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen size={16} className="text-info" />
          <h2 className="font-serif font-bold text-sm text-ivory">
            Gemini公式アプリ用スキル（2種）
          </h2>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Gemini公式アプリの「スキル」に登録しておくと、チャット内で呼び出してシナリオ生成やGM進行を任せられます。
        </p>

        {/* スキル1: シナリオ生成 */}
        <div className="bg-bg/70 rounded-xl border border-white/10 overflow-hidden">
          <div className="flex items-center justify-between p-3">
            <button
              onClick={() => setOpenSkill(openSkill === 'scenario' ? null : 'scenario')}
              className="flex items-center gap-2 text-left flex-1"
            >
              <ScrollText size={15} className="text-accent shrink-0" />
              <div>
                <div className="text-xs font-bold text-ivory">trismegistus-scenario</div>
                <div className="text-[10px] text-muted">シナリオ生成・設計用スキル</div>
              </div>
              {openSkill === 'scenario' ? (
                <ChevronUp size={15} className="text-muted ml-auto mr-2" />
              ) : (
                <ChevronDown size={15} className="text-muted ml-auto mr-2" />
              )}
            </button>
            <button
              onClick={() => handleCopySkill('trismegistus-scenario', scenarioSkillMd)}
              className="px-3 py-1.5 bg-accent/20 text-accent font-bold text-[11px] rounded-lg shrink-0"
            >
              コピー
            </button>
          </div>
          {openSkill === 'scenario' && (
            <pre className="p-3 pt-0 text-[11px] font-mono text-ivory/80 whitespace-pre-wrap max-h-60 overflow-y-auto border-t border-white/5">
              {scenarioSkillMd}
            </pre>
          )}
        </div>

        {/* スキル2: GM進行＆連携 */}
        <div className="bg-bg/70 rounded-xl border border-white/10 overflow-hidden">
          <div className="flex items-center justify-between p-3">
            <button
              onClick={() => setOpenSkill(openSkill === 'gm' ? null : 'gm')}
              className="flex items-center gap-2 text-left flex-1"
            >
              <ScrollText size={15} className="text-info shrink-0" />
              <div>
                <div className="text-xs font-bold text-ivory">trismegistus-gm</div>
                <div className="text-[10px] text-muted">GM進行・相棒RP・アプリ連携スキル</div>
              </div>
              {openSkill === 'gm' ? (
                <ChevronUp size={15} className="text-muted ml-auto mr-2" />
              ) : (
                <ChevronDown size={15} className="text-muted ml-auto mr-2" />
              )}
            </button>
            <button
              onClick={() => handleCopySkill('trismegistus-gm', gmSkillMd)}
              className="px-3 py-1.5 bg-info/20 text-info font-bold text-[11px] rounded-lg shrink-0"
            >
              コピー
            </button>
          </div>
          {openSkill === 'gm' && (
            <pre className="p-3 pt-0 text-[11px] font-mono text-ivory/80 whitespace-pre-wrap max-h-60 overflow-y-auto border-t border-white/5">
              {gmSkillMd}
            </pre>
          )}
        </div>
      </section>

      {/* ③ セッション進行メモ */}
      <section className="bg-surface rounded-2xl border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StickyNote size={16} className="text-success" />
            <h2 className="font-serif font-bold text-sm text-ivory">セッション進行メモ</h2>
          </div>
          <button
            onClick={handleCopyMemo}
            className="text-[11px] text-accent flex items-center gap-1"
          >
            <Copy size={12} /> メモをコピー
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={memo.scenarioTitle}
            onChange={(e) => onUpdateMemo({ ...memo, scenarioTitle: e.target.value })}
            placeholder="シナリオ名"
            className="bg-bg border border-white/15 rounded-xl px-3 py-2 text-xs text-ivory focus:outline-none focus:border-accent"
          />
          <input
            type="text"
            value={memo.currentScene}
            onChange={(e) => onUpdateMemo({ ...memo, currentScene: e.target.value })}
            placeholder="現在シーン（例：洋館の書斎）"
            className="bg-bg border border-white/15 rounded-xl px-3 py-2 text-xs text-ivory focus:outline-none focus:border-accent"
          />
        </div>

        <textarea
          rows={3}
          value={memo.clues}
          onChange={(e) => onUpdateMemo({ ...memo, clues: e.target.value })}
          placeholder="見つけた手がかり・NPC情報・フラグなど"
          className="w-full bg-bg border border-white/15 rounded-xl p-2.5 text-xs text-ivory focus:outline-none focus:border-accent"
        />

        <textarea
          rows={2}
          value={memo.freeNotes}
          onChange={(e) => onUpdateMemo({ ...memo, freeNotes: e.target.value })}
          placeholder="自由メモ（推理や次回の引き継ぎなど）"
          className="w-full bg-bg border border-white/15 rounded-xl p-2.5 text-xs text-ivory focus:outline-none focus:border-accent"
        />
      </section>
    </div>
  );
}
