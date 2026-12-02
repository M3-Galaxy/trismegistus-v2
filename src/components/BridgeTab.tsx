import React, { useState } from 'react';
import { Copy, BookOpen, ScrollText, StickyNote, ChevronDown, ChevronUp, Sparkles, Users, Dices, X, Loader2 } from 'lucide-react';
import { ActiveVitalState, CharacterSheet, PlayStyle, SessionMemo } from '../types';
import { formatCharacterSummary } from '../lib/dice';
import { copyToClipboard } from '../lib/storage';
import { fetchRandomSpices } from '../lib/spice';
import scenarioSkillMd from '../../skills/trismegistus-scenario/SKILL.md?raw';
import gmSkillMd from '../../skills/trismegistus-gm/SKILL.md?raw';

interface BridgeTabProps {
  character: CharacterSheet | null;
  vitals: ActiveVitalState | null;
  characters: CharacterSheet[];
  selectedIndex: number;
  buddyIndex: number | null;
  buddyVitals: ActiveVitalState | null;
  playStyle: PlayStyle;
  onChangePlayStyle: (style: PlayStyle) => void;
  onChangeBuddyIndex: (index: number | null) => void;
  memo: SessionMemo;
  onUpdateMemo: (next: SessionMemo) => void;
  onNotify: (msg: string) => void;
}

export default function BridgeTab({
  character,
  vitals,
  characters,
  selectedIndex,
  buddyIndex,
  buddyVitals,
  playStyle,
  onChangePlayStyle,
  onChangeBuddyIndex,
  memo,
  onUpdateMemo,
  onNotify,
}: BridgeTabProps) {
  const [scenarioWish, setScenarioWish] = useState(
    '現代日本、少し不気味だけど切なさもある短編ミステリーホラー（3〜4シーン程度）'
  );
  const [spiceItems, setSpiceItems] = useState<Array<{ word: string; selected: boolean }>>([]);
  const [spiceSource, setSpiceSource] = useState<'wikipedia' | 'fallback' | null>(null);
  const [isFetchingSpice, setIsFetchingSpice] = useState(false);
  const [includeJson, setIncludeJson] = useState(false);
  const [openSkill, setOpenSkill] = useState<'scenario' | 'gm' | null>(null);

  // Wikipedia APIからランダムなスパイスを3語取得する
  const handleDrawSpices = async () => {
    if (isFetchingSpice) return;
    setIsFetchingSpice(true);
    try {
      const result = await fetchRandomSpices(3);
      setSpiceItems(result.words.map((word) => ({ word, selected: true })));
      setSpiceSource(result.source);
      onNotify(
        result.source === 'wikipedia'
          ? 'Wikipediaからランダムスパイスを3語引きました！'
          : 'オフライン予備辞書からランダムスパイスを3語引きました'
      );
    } finally {
      setIsFetchingSpice(false);
    }
  };

  const handleToggleSpice = (index: number) => {
    setSpiceItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleClearSpices = () => {
    setSpiceItems([]);
    setSpiceSource(null);
  };

  // 相棒候補（主探索者以外の登録済み探索者）
  const buddyCandidates = characters
    .map((c, idx) => ({ c, idx }))
    .filter(({ idx }) => idx !== selectedIndex);
  const selectedBuddy =
    playStyle === 'gm_and_buddy' && buddyIndex !== null ? characters[buddyIndex] || null : null;

  const handleCopyStartPrompt = async () => {
    let styleInstruction = '';
    if (playStyle === 'gm_and_buddy') {
      const buddyName = selectedBuddy?.personal_data.name || '相棒';
      styleInstruction = [
        `【モード：GM兼バディ（2人プレイ・両方ダイス）】`,
        `GMとして進行しつつ、同行する相棒（${buddyName}）のロールプレイも兼任してください。`,
        `主探索者・相棒ともにダイスはGM側で勝手に振らず、[判定要求（キャラ名）: 技能名] のように対象を明記してアプリ側のロール結果を待ってください。`,
      ].join('\n');
    } else if (playStyle === 'gm_and_support') {
      styleInstruction = [
        '【モード：GM兼サポート相棒（テンポ重視）】',
        'GMとして進行しつつ、探索者に寄り添う相棒キャラクターも兼任してロールプレイしてください。',
        '相棒は物語上のサポート・助言に徹し、ダイス判定と現在値管理は主探索者のみ行います。',
      ].join('\n');
    } else {
      styleInstruction = [
        '【モード：GM専任（ソロ）】',
        'GM専任として情景描写とNPCのロールプレイを行ってください。',
      ].join('\n');
    }

    const formatBlock = (title: string, sheet: CharacterSheet, v: ActiveVitalState | null) =>
      includeJson
        ? `${title}（Trismegistus JSON）\n\`\`\`json\n${JSON.stringify(sheet, null, 2)}\n\`\`\``
        : `${title}\n${formatCharacterSummary(sheet, v || undefined)}`;

    const charBlock = character
      ? formatBlock(
          selectedBuddy ? '【参加探索者（主探索者）】' : '【参加探索者】',
          character,
          vitals
        )
      : '【参加探索者】未選択（あとで共有します）';

    const buddyBlock =
      playStyle === 'gm_and_buddy'
        ? selectedBuddy
          ? formatBlock('【同行する相棒（バディ）】', selectedBuddy, buddyVitals)
          : '【同行する相棒（バディ）】未選択（あとで共有します）'
        : '';

    const selectedSpices = spiceItems
      .filter((item) => item.selected)
      .map((item) => item.word);

    const spiceBlock =
      selectedSpices.length > 0
        ? [
            '【ランダムスパイス（発想のタネ）】',
            selectedSpices.map((w) => `「${w}」`).join(' / '),
            '※実在の固有名詞をそのまま出す必要はありません。これらの言葉の響き・概念・連想から自由に発想を広げ、舞台や事件の切り口、違和感の核として取り入れてください（1つを軸にしても、複数を意外な形で組み合わせても構いません）。',
          ].join('\n')
        : '';

    const prompt = [
      'これからクトゥルフ神話TRPG（第7版準拠）のセッションを始めたいです。',
      '登録済みの「trismegistus-scenario」スキルと「trismegistus-gm」スキルを使って進行をお願いします。',
      '',
      `【進行スタイル】\n${styleInstruction}`,
      '',
      `【シナリオの要望】\n${scenarioWish.trim() || 'おまかせ（短編ホラー）'}`,
      ...(spiceBlock ? ['', spiceBlock] : []),
      '',
      charBlock,
      ...(buddyBlock ? ['', buddyBlock] : []),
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

        {/* 3モード進行スタイル切替 */}
        <div className="space-y-1.5">
          <label className="block text-[11px] text-muted">進行スタイル</label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => {
                onChangePlayStyle('gm_and_buddy');
                // 未選択かつ候補がいれば最初の候補を自動セット
                if (buddyIndex === null && buddyCandidates.length > 0) {
                  onChangeBuddyIndex(buddyCandidates[0].idx);
                }
              }}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition leading-tight ${
                playStyle === 'gm_and_buddy'
                  ? 'bg-info/20 border-info/50 text-info'
                  : 'bg-bg border-white/10 text-muted'
              }`}
            >
              GM兼バディ
              <span className="block text-[9px] font-normal opacity-80 mt-0.5">2人ともダイス</span>
            </button>
            <button
              onClick={() => onChangePlayStyle('gm_and_support')}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition leading-tight ${
                playStyle === 'gm_and_support'
                  ? 'bg-accent/20 border-accent/50 text-accent'
                  : 'bg-bg border-white/10 text-muted'
              }`}
            >
              サポート相棒
              <span className="block text-[9px] font-normal opacity-80 mt-0.5">テンポ重視</span>
            </button>
            <button
              onClick={() => onChangePlayStyle('gm_only')}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition leading-tight ${
                playStyle === 'gm_only'
                  ? 'bg-accent/20 border-accent/50 text-accent'
                  : 'bg-bg border-white/10 text-muted'
              }`}
            >
              GM専任
              <span className="block text-[9px] font-normal opacity-80 mt-0.5">ソロ進行</span>
            </button>
          </div>
        </div>

        {/* GM兼バディ選択時のみ：同行する相棒（バディ）プルダウン */}
        {playStyle === 'gm_and_buddy' && (
          <div className="bg-bg/75 border border-info/30 rounded-xl p-3 space-y-1.5">
            <label className="text-[11px] font-bold text-info flex items-center gap-1.5">
              <Users size={13} />
              同行する相棒（バディ）を選択
            </label>
            {buddyCandidates.length === 0 ? (
              <p className="text-[11px] text-muted leading-relaxed">
                相棒にできる探索者がまだいません。「探索者」タブからもう1人（例：ヘルくん）を登録してください。
              </p>
            ) : (
              <>
                <select
                  value={buddyIndex === null ? '' : String(buddyIndex)}
                  onChange={(e) =>
                    onChangeBuddyIndex(e.target.value === '' ? null : parseInt(e.target.value, 10))
                  }
                  className="w-full bg-surface border border-white/15 rounded-lg px-3 py-2 text-xs text-ivory focus:outline-none focus:border-info"
                >
                  <option value="">（相棒を選択してください）</option>
                  {buddyCandidates.map(({ c, idx }) => (
                    <option key={idx} value={idx}>
                      {c.personal_data.name || `探索者 ${idx + 1}`}（{c.personal_data.occupation || '職業未設定'}）
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted leading-relaxed">
                  選択すると「卓（プレイ）」タブで主探索者⇔相棒を1タップで切り替えられ、2人分の判定と現在値をまとめてコピーできます。
                </p>
              </>
            )}
          </div>
        )}

        <div>
          <label className="block text-[11px] text-muted mb-1">シナリオの要望</label>
          <textarea
            rows={2}
            value={scenarioWish}
            onChange={(e) => setScenarioWish(e.target.value)}
            className="w-full bg-bg border border-white/15 rounded-xl p-2.5 text-xs text-ivory focus:outline-none focus:border-accent"
          />
        </div>

        {/* ランダムスパイス（Wikipedia 3語シード） */}
        <div className="bg-bg/70 border border-white/10 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Dices size={14} className="text-accent shrink-0" />
              <span className="text-[11px] font-bold text-ivory truncate">
                ランダムスパイス（任意）
              </span>
              {spiceSource === 'fallback' && (
                <span className="text-[10px] text-muted shrink-0">予備辞書</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {spiceItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSpices}
                  className="p-1 rounded-lg text-muted hover:text-ivory hover:bg-white/5 transition"
                  title="スパイスをクリア"
                  aria-label="スパイスをクリア"
                >
                  <X size={13} />
                </button>
              )}
              <button
                type="button"
                onClick={handleDrawSpices}
                disabled={isFetchingSpice}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-[11px] font-bold disabled:opacity-50 transition"
              >
                {isFetchingSpice ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    取得中...
                  </>
                ) : (
                  <>
                    <Dices size={12} />
                    {spiceItems.length > 0 ? '引き直す' : 'Wikipediaから3語引く'}
                  </>
                )}
              </button>
            </div>
          </div>

          {spiceItems.length === 0 ? (
            <p className="text-[10px] text-muted leading-relaxed">
              毎回違う舞台や切り口にしたいときに、日本語Wikipediaから完全ランダムで3語引いて発想のタネとして添えられます。
            </p>
          ) : (
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {spiceItems.map((item, idx) => (
                  <button
                    key={`${item.word}-${idx}`}
                    type="button"
                    onClick={() => handleToggleSpice(idx)}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                      item.selected
                        ? 'bg-accent/20 border-accent/50 text-ivory font-bold'
                        : 'bg-surface border-white/10 text-muted line-through opacity-60'
                    }`}
                  >
                    {item.word}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-muted leading-relaxed">
                タップで採用ON/OFFを切り替えられます（選択中のワードがプロンプトに添えられます）。
              </p>
            </div>
          )}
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
