import React, { useMemo, useState } from 'react';
import {
  Dices,
  Copy,
  RotateCcw,
  Skull,
  Sparkles,
  Plus,
  X,
  Search,
  ChevronDown,
  ChevronUp,
  Trash2,
  Users,
} from 'lucide-react';
import { ActiveVitalState, CharacterSheet, DiceRollEntry } from '../types';
import { DEFAULT_RP_CHIPS } from '../constants';
import { rollCoC7Skill, rollDie, rollExpression } from '../lib/dice';
import { copyToClipboard } from '../lib/storage';

interface PlayTabProps {
  character: CharacterSheet | null;
  vitals: ActiveVitalState | null;
  buddy: CharacterSheet | null;
  buddyVitals: ActiveVitalState | null;
  customChips: { label: string; text: string }[];
  onUpdateVitals: (next: ActiveVitalState) => void;
  onResetVitals: () => void;
  onUpdateBuddyVitals: (next: ActiveVitalState) => void;
  onResetBuddyVitals: () => void;
  onUpdateCustomChips: (chips: { label: string; text: string }[]) => void;
  onGoToCharacters: () => void;
  onNotify: (msg: string) => void;
}

const SAN_PRESETS = [
  { label: '0 / 1d3', success: '0', fail: '1d3' },
  { label: '0 / 1d6', success: '0', fail: '1d6' },
  { label: '1 / 1d6', success: '1', fail: '1d6' },
  { label: '1 / 1d10', success: '1', fail: '1d10' },
  { label: '1d3 / 1d10', success: '1d3', fail: '1d10' },
];

export default function PlayTab({
  character,
  vitals,
  buddy,
  buddyVitals,
  customChips,
  onUpdateVitals,
  onResetVitals,
  onUpdateBuddyVitals,
  onResetBuddyVitals,
  onUpdateCustomChips,
  onGoToCharacters,
  onNotify,
}: PlayTabProps) {
  const [operatingActor, setOperatingActor] = useState<'main' | 'buddy'>('main');
  const [rpText, setRpText] = useState('');
  const [attachedRolls, setAttachedRolls] = useState<DiceRollEntry[]>([]);
  const [includeVitals, setIncludeVitals] = useState(true);
  const [rollHistory, setRollHistory] = useState<DiceRollEntry[]>([]);

  // SANチェックパネル
  const [showSanPanel, setShowSanPanel] = useState(false);
  const [sanSuccessExpr, setSanSuccessExpr] = useState('0');
  const [sanFailExpr, setSanFailExpr] = useState('1d6');

  // 技能フィルタ・表示切替
  const [skillQuery, setSkillQuery] = useState('');
  const [showAllSkills, setShowAllSkills] = useState(false);

  // カスタム口癖チップ追加
  const [showAddChip, setShowAddChip] = useState(false);
  const [chipLabel, setChipLabel] = useState('');
  const [chipText, setChipText] = useState('');

  // 自由ダイス式
  const [freeDiceExpr, setFreeDiceExpr] = useState('1d6');

  // バディ2人プレイが有効かどうか & 現在操作中のキャラクター解決
  const hasBuddy = Boolean(buddy && buddyVitals);
  const effectiveActor: 'main' | 'buddy' = hasBuddy && operatingActor === 'buddy' ? 'buddy' : 'main';
  const currentChar = effectiveActor === 'buddy' ? buddy : character;
  const currentVitals = effectiveActor === 'buddy' ? buddyVitals : vitals;
  const updateCurrentVitals =
    effectiveActor === 'buddy' ? onUpdateBuddyVitals : onUpdateVitals;
  const resetCurrentVitals =
    effectiveActor === 'buddy' ? onResetBuddyVitals : onResetVitals;

  const sortedSkills = useMemo(() => {
    if (!currentChar) return [];
    const list = [...currentChar.skills].sort((a, b) => b.total - a.total);
    if (skillQuery.trim()) {
      return list.filter((s) => s.name.includes(skillQuery.trim()));
    }
    if (showAllSkills) return list;
    const trained = list.filter(
      (s) => s.occupationalPoints > 0 || s.interestPoints > 0 || s.total >= 40
    );
    return trained.length > 0 ? trained : list.slice(0, 10);
  }, [currentChar, skillQuery, showAllSkills]);

  if (!character || !vitals || !currentChar || !currentVitals) {
    return (
      <div className="bg-surface border border-white/10 rounded-2xl p-8 text-center space-y-4 mt-4">
        <p className="font-serif text-base text-ivory">卓に出す探索者がまだいません</p>
        <p className="text-xs text-muted leading-relaxed">
          「探索者」タブから新規作成するか、既存のTrismegistus用JSONを読み込んでください。
        </p>
        <button
          onClick={onGoToCharacters}
          className="bg-accent text-bg font-bold text-sm px-5 py-2.5 rounded-xl active:scale-95 transition"
        >
          探索者タブへ移動
        </button>
      </div>
    );
  }

  // 不定の狂気ライン（1日のSAN減少が現在SANベースで20%以上）
  const indefiniteThreshold = Math.max(
    1,
    Math.floor((currentVitals.currentSAN + currentVitals.dailySanLoss) / 5)
  );
  const isIndefiniteDanger = currentVitals.dailySanLoss >= indefiniteThreshold;
  const currentActorName = currentChar.personal_data.name || (effectiveActor === 'buddy' ? '相棒' : '探索者');

  const adjustVital = (field: keyof ActiveVitalState, delta: number) => {
    const next = { ...currentVitals };
    if (field === 'currentHP') {
      next.currentHP = Math.max(0, Math.min(currentChar.status.HP + 5, currentVitals.currentHP + delta));
    } else if (field === 'currentMP') {
      next.currentMP = Math.max(0, Math.min(currentChar.status.MP + 5, currentVitals.currentMP + delta));
    } else if (field === 'currentSAN') {
      const nextSan = Math.max(0, Math.min(99, currentVitals.currentSAN + delta));
      const actualDiff = currentVitals.currentSAN - nextSan;
      next.currentSAN = nextSan;
      if (actualDiff > 0) {
        next.dailySanLoss = currentVitals.dailySanLoss + actualDiff;
      }
    } else if (field === 'currentLUK') {
      next.currentLUK = Math.max(0, Math.min(99, currentVitals.currentLUK + delta));
    }
    updateCurrentVitals(next);
  };

  const pushRoll = (entry: DiceRollEntry) => {
    setAttachedRolls((prev) => [...prev, entry]);
    setRollHistory((prev) => [entry, ...prev].slice(0, 15));
    onNotify(entry.formattedText);
  };

  const handleSkillRoll = (label: string, target: number) => {
    const entry = rollCoC7Skill(label, target, hasBuddy ? currentActorName : undefined);
    pushRoll(entry);
  };

  const handleSanCheck = () => {
    const rolled = rollDie(100);
    const isSuccess = rolled <= currentVitals.currentSAN;
    const expr = isSuccess ? sanSuccessExpr : sanFailExpr;
    const loss = rollExpression(expr);
    const nextSan = Math.max(0, currentVitals.currentSAN - loss.total);
    const nextDaily = currentVitals.dailySanLoss + loss.total;

    updateCurrentVitals({
      ...currentVitals,
      currentSAN: nextSan,
      dailySanLoss: nextDaily,
    });

    const now = new Date();
    const timestamp = now.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const statusLabel = isSuccess ? '成功' : '失敗';
    const madnessNote =
      loss.total >= 5
        ? ' ※一時的狂気ライン(5以上)'
        : nextDaily >= indefiniteThreshold
        ? ' ※不定の狂気ライン到達'
        : '';
    const prefix = hasBuddy ? `【SANチェック（${currentActorName}）】` : '【SANチェック】';
    const formattedText = `${prefix}目標${currentVitals.currentSAN} → 1d100=${rolled} 【${statusLabel}】 SAN-${loss.total} (${expr}: ${loss.detail}) → SAN ${nextSan}/${currentChar.status.SAN}${madnessNote}`;

    pushRoll({
      id: `${now.getTime()}-san`,
      timestamp,
      actorName: hasBuddy ? currentActorName : undefined,
      label: 'SANチェック',
      expression: `1d100 / ${expr}`,
      rolled,
      target: currentVitals.currentSAN,
      formattedText,
    });
  };

  const handleFreeRoll = () => {
    const res = rollExpression(freeDiceExpr);
    const now = new Date();
    const timestamp = now.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const prefix = hasBuddy ? `【ダイス（${currentActorName}）】` : '【ダイス】';
    pushRoll({
      id: `${now.getTime()}-free`,
      timestamp,
      actorName: hasBuddy ? currentActorName : undefined,
      label: `ダイス(${freeDiceExpr})`,
      expression: freeDiceExpr,
      rolled: res.total,
      formattedText: `${prefix}${freeDiceExpr} → ${res.detail}`,
    });
  };

  // Gemini貼り付け用の1ターン分テキストを組み立て
  const buildTurnMessage = () => {
    const lines: string[] = [];
    const mainName = character.personal_data.name || '探索者';

    if (rpText.trim()) {
      lines.push(`【行動・セリフ（${mainName}）】`);
      lines.push(rpText.trim());
    }
    if (attachedRolls.length > 0) {
      attachedRolls.forEach((r) => lines.push(r.formattedText));
    }
    if (includeVitals) {
      if (hasBuddy && buddy && buddyVitals) {
        const buddyName = buddy.personal_data.name || '相棒';
        lines.push(
          `【現在値（${mainName}）】HP: ${vitals.currentHP}/${character.status.HP} / MP: ${vitals.currentMP}/${character.status.MP} / SAN: ${vitals.currentSAN}/${character.status.SAN} / 幸運: ${vitals.currentLUK}`
        );
        lines.push(
          `【現在値（${buddyName}）】HP: ${buddyVitals.currentHP}/${buddy.status.HP} / MP: ${buddyVitals.currentMP}/${buddy.status.MP} / SAN: ${buddyVitals.currentSAN}/${buddy.status.SAN} / 幸運: ${buddyVitals.currentLUK}`
        );
      } else {
        lines.push(
          `【現在値】HP: ${vitals.currentHP}/${character.status.HP} / MP: ${vitals.currentMP}/${character.status.MP} / SAN: ${vitals.currentSAN}/${character.status.SAN} / 幸運: ${vitals.currentLUK}`
        );
      }
    }
    return lines.join('\n');
  };

  const handleCopyTurn = async () => {
    const text = buildTurnMessage();
    if (!text.trim()) {
      onNotify('コピーする内容がありません');
      return;
    }
    const ok = await copyToClipboard(text);
    onNotify(ok ? 'Gemini用に1ターン分をコピーしました！' : 'コピーに失敗しました');
  };

  const handleClearTurn = () => {
    setRpText('');
    setAttachedRolls([]);
  };

  const handleAddCustomChip = () => {
    if (!chipLabel.trim() || !chipText.trim()) return;
    onUpdateCustomChips([...customChips, { label: chipLabel.trim(), text: chipText.trim() }]);
    setChipLabel('');
    setChipText('');
    setShowAddChip(false);
    onNotify('定型チップを追加しました');
  };

  const allChips = [
    ...customChips.map((c, idx) => ({ ...c, customIndex: idx })),
    ...DEFAULT_RP_CHIPS.map((c) => ({ ...c, customIndex: -1 })),
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* ⓪ バディ2人プレイ時のみ表示：主探索者 ⇔ 相棒 ワンタップ切替バー */}
      {hasBuddy && buddy && buddyVitals && (
        <div className="bg-surface rounded-2xl border border-info/30 p-2 space-y-1.5">
          <div className="flex items-center justify-between px-1.5">
            <span className="text-[10px] font-bold text-info flex items-center gap-1">
              <Users size={12} />
              バディ2人プレイ中（タップでダイス・バイタル対象を切替）
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setOperatingActor('main')}
              className={`rounded-xl px-3 py-2 text-left border transition ${
                effectiveActor === 'main'
                  ? 'bg-accent/20 border-accent/60 text-ivory'
                  : 'bg-bg/70 border-white/10 text-muted hover:text-ivory'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold truncate">
                  {character.personal_data.name || '主探索者'}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-accent/20 text-accent shrink-0">
                  主
                </span>
              </div>
              <div className="text-[10px] font-mono text-muted mt-0.5">
                HP {vitals.currentHP}/{character.status.HP} ・ SAN {vitals.currentSAN}
              </div>
            </button>
            <button
              onClick={() => setOperatingActor('buddy')}
              className={`rounded-xl px-3 py-2 text-left border transition ${
                effectiveActor === 'buddy'
                  ? 'bg-info/20 border-info/60 text-ivory'
                  : 'bg-bg/70 border-white/10 text-muted hover:text-ivory'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold truncate">
                  {buddy.personal_data.name || '相棒'}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-info/20 text-info shrink-0">
                  相棒
                </span>
              </div>
              <div className="text-[10px] font-mono text-muted mt-0.5">
                HP {buddyVitals.currentHP}/{buddy.status.HP} ・ SAN {buddyVitals.currentSAN}
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ① 常時ステータスバー（HP / MP / SAN / 幸運） */}
      <section
        className={`bg-surface rounded-2xl border p-3.5 space-y-3 ${
          effectiveActor === 'buddy' ? 'border-info/40' : 'border-white/10'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="font-serif font-bold text-base text-ivory leading-tight flex items-center gap-1.5">
              {currentChar.personal_data.name || '無名の探索者'}
              {effectiveActor === 'buddy' && (
                <span className="text-[10px] font-sans font-bold px-1.5 py-0.5 rounded bg-info/20 text-info">
                  相棒
                </span>
              )}
            </div>
            <div className="text-[11px] text-muted">
              {currentChar.personal_data.occupation || '職業未設定'} / DB {currentChar.status.DB}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowSanPanel((v) => !v)}
              className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg border transition ${
                showSanPanel
                  ? 'bg-danger/20 border-danger/50 text-danger'
                  : 'bg-white/5 border-white/10 text-accent hover:bg-white/10'
              }`}
            >
              <Skull size={14} />
              SANチェック
            </button>
            <button
              onClick={() => {
                if (window.confirm(`${currentActorName} のHP・MP・SAN・幸運を初期値に戻しますか？`)) {
                  resetCurrentVitals();
                  onNotify(`${currentActorName} のステータスを初期値に戻しました`);
                }
              }}
              className="p-1.5 rounded-lg bg-white/5 text-muted hover:text-ivory"
              title="初期値にリセット"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* 4バイタルグリッド */}
        <div className="grid grid-cols-2 gap-2">
          {/* HP */}
          <div className="bg-bg/75 rounded-xl p-2.5 border border-white/5 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-muted font-bold">HP</div>
              <div className="font-mono font-bold text-base text-danger">
                {currentVitals.currentHP}
                <span className="text-xs text-muted font-normal">/{currentChar.status.HP}</span>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => adjustVital('currentHP', -1)}
                className="w-8 h-8 rounded-lg bg-white/10 active:bg-white/20 text-ivory font-bold"
              >
                -
              </button>
              <button
                onClick={() => adjustVital('currentHP', 1)}
                className="w-8 h-8 rounded-lg bg-white/10 active:bg-white/20 text-ivory font-bold"
              >
                +
              </button>
            </div>
          </div>

          {/* MP */}
          <div className="bg-bg/75 rounded-xl p-2.5 border border-white/5 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-muted font-bold">MP</div>
              <div className="font-mono font-bold text-base text-info">
                {currentVitals.currentMP}
                <span className="text-xs text-muted font-normal">/{currentChar.status.MP}</span>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => adjustVital('currentMP', -1)}
                className="w-8 h-8 rounded-lg bg-white/10 active:bg-white/20 text-ivory font-bold"
              >
                -
              </button>
              <button
                onClick={() => adjustVital('currentMP', 1)}
                className="w-8 h-8 rounded-lg bg-white/10 active:bg-white/20 text-ivory font-bold"
              >
                +
              </button>
            </div>
          </div>

          {/* SAN */}
          <div className="bg-bg/75 rounded-xl p-2.5 border border-accent/25 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-accent font-bold">SAN</div>
              <div className="font-mono font-bold text-base text-accent">
                {currentVitals.currentSAN}
                <span className="text-xs text-muted font-normal">/{currentChar.status.SAN}</span>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => adjustVital('currentSAN', -1)}
                className="w-8 h-8 rounded-lg bg-accent/15 active:bg-accent/30 text-accent font-bold"
              >
                -
              </button>
              <button
                onClick={() => adjustVital('currentSAN', 1)}
                className="w-8 h-8 rounded-lg bg-accent/15 active:bg-accent/30 text-accent font-bold"
              >
                +
              </button>
            </div>
          </div>

          {/* 幸運 */}
          <div className="bg-bg/75 rounded-xl p-2.5 border border-white/5 flex items-center justify-between">
            <button
              onClick={() => handleSkillRoll('幸運', currentVitals.currentLUK)}
              className="text-left"
              title="タップで幸運ロール"
            >
              <div className="text-[10px] text-muted font-bold flex items-center gap-1">
                幸運 <Dices size={10} className="text-accent" />
              </div>
              <div className="font-mono font-bold text-base text-ivory">{currentVitals.currentLUK}</div>
            </button>
            <div className="flex gap-1">
              <button
                onClick={() => adjustVital('currentLUK', -1)}
                className="w-8 h-8 rounded-lg bg-white/10 active:bg-white/20 text-ivory font-bold"
              >
                -
              </button>
              <button
                onClick={() => adjustVital('currentLUK', 1)}
                className="w-8 h-8 rounded-lg bg-white/10 active:bg-white/20 text-ivory font-bold"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* 不定の狂気ライン表示 */}
        <div
          className={`flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg ${
            isIndefiniteDanger
              ? 'bg-danger/20 border border-danger/40 text-danger font-bold'
              : 'bg-bg/50 text-muted'
          }`}
        >
          <span>
            本日のSAN減少: <strong className="font-mono">{currentVitals.dailySanLoss}</strong> / 不定ライン{' '}
            <strong className="font-mono">{indefiniteThreshold}</strong>
            {isIndefiniteDanger && ' 【不定の狂気！】'}
          </span>
          {currentVitals.dailySanLoss > 0 && (
            <button
              onClick={() => updateCurrentVitals({ ...currentVitals, dailySanLoss: 0 })}
              className="underline text-[10px] ml-2 shrink-0"
            >
              累計リセット
            </button>
          )}
        </div>

        {/* クイックSANチェックパネル */}
        {showSanPanel && (
          <div className="bg-bg/90 border border-danger/30 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {SAN_PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setSanSuccessExpr(p.success);
                    setSanFailExpr(p.fail);
                  }}
                  className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                    sanSuccessExpr === p.success && sanFailExpr === p.fail
                      ? 'bg-danger/20 border-danger/50 text-danger font-bold'
                      : 'bg-surface border-white/10 text-ivory'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] text-muted block mb-0.5">成功時減少</label>
                <input
                  type="text"
                  value={sanSuccessExpr}
                  onChange={(e) => setSanSuccessExpr(e.target.value)}
                  className="w-full bg-surface border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-ivory"
                />
              </div>
              <div>
                <label className="text-[10px] text-muted block mb-0.5">失敗時減少</label>
                <input
                  type="text"
                  value={sanFailExpr}
                  onChange={(e) => setSanFailExpr(e.target.value)}
                  className="w-full bg-surface border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-ivory"
                />
              </div>
            </div>
            <button
              onClick={handleSanCheck}
              className="w-full bg-danger text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
            >
              <Skull size={15} />
              {hasBuddy ? `${currentActorName} の` : ''}SANチェックを実行（現在SAN {currentVitals.currentSAN}）
            </button>
          </div>
        )}
      </section>

      {/* ② 行動・セリフビルダー（Gemini貼り付け用） */}
      <section className="bg-surface rounded-2xl border border-accent/30 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-accent flex items-center gap-1.5">
            <Sparkles size={14} />
            ロールプレイ＆判定 送信ビルダー
          </h2>
          {(rpText || attachedRolls.length > 0) && (
            <button
              onClick={handleClearTurn}
              className="text-[11px] text-muted hover:text-ivory flex items-center gap-1"
            >
              <Trash2 size={12} /> クリア
            </button>
          )}
        </div>

        {/* 定型アクション・口癖チップ */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setShowAddChip((v) => !v)}
            className="shrink-0 flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-full bg-accent/15 border border-accent/40 text-accent font-bold"
          >
            <Plus size={12} /> 口癖登録
          </button>
          {allChips.map((chip, i) => (
            <div key={`${chip.label}-${i}`} className="shrink-0 flex items-center">
              <button
                onClick={() =>
                  setRpText((prev) => (prev ? `${prev}\n${chip.text}` : chip.text))
                }
                className="text-[11px] px-2.5 py-1.5 rounded-full bg-bg border border-white/15 text-ivory hover:border-accent/50 active:scale-95 transition"
              >
                {chip.label}
              </button>
              {chip.customIndex >= 0 && (
                <button
                  onClick={() =>
                    onUpdateCustomChips(
                      customChips.filter((_, idx) => idx !== chip.customIndex)
                    )
                  }
                  className="-ml-1.5 p-1 text-muted hover:text-danger"
                  title="カスタムチップを削除"
                >
                  <X size={11} />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* カスタムチップ登録フォーム */}
        {showAddChip && (
          <div className="bg-bg/90 border border-accent/30 rounded-xl p-2.5 space-y-2">
            <input
              type="text"
              value={chipLabel}
              onChange={(e) => setChipLabel(e.target.value)}
              placeholder="ボタン名（例：口癖・相槌）"
              className="w-full bg-surface border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-ivory"
            />
            <input
              type="text"
              value={chipText}
              onChange={(e) => setChipText(e.target.value)}
              placeholder="差し込むセリフ（例：「やれやれ、仕方ないな」）"
              className="w-full bg-surface border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-ivory"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAddChip(false)}
                className="text-xs text-muted px-2 py-1"
              >
                閉じる
              </button>
              <button
                onClick={handleAddCustomChip}
                className="text-xs bg-accent text-bg font-bold px-3 py-1 rounded-lg"
              >
                追加
              </button>
            </div>
          </div>
        )}

        {/* セリフ・行動入力欄 */}
        <textarea
          rows={3}
          value={rpText}
          onChange={(e) => setRpText(e.target.value)}
          placeholder="セリフや行動を入力…（下の技能ボタンでダイスを振ると結果が自動で添えられます）"
          className="w-full bg-bg border border-white/15 rounded-xl p-3 text-sm text-ivory placeholder:text-muted/60 focus:outline-none focus:border-accent leading-relaxed"
        />

        {/* 添付されたダイス結果 */}
        {attachedRolls.length > 0 && (
          <div className="space-y-1.5">
            {attachedRolls.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-2 bg-bg/80 border border-accent/25 rounded-xl px-3 py-2 text-xs font-mono text-ivory"
              >
                <span className="leading-relaxed">{r.formattedText}</span>
                <button
                  onClick={() =>
                    setAttachedRolls((prev) => prev.filter((item) => item.id !== r.id))
                  }
                  className="text-muted hover:text-danger shrink-0 mt-0.5"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* フッター：現在値添付トグル＋コピーボタン */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeVitals}
              onChange={(e) => setIncludeVitals(e.target.checked)}
              className="accent-[#d4b886] w-4 h-4"
            />
            {hasBuddy ? '2人分の現在HP/MP/SANを添える' : '現在HP/MP/SANを添える'}
          </label>
          <button
            onClick={handleCopyTurn}
            className="flex items-center gap-1.5 bg-accent hover:bg-accent-strong text-bg font-bold text-xs px-4 py-2.5 rounded-xl shadow-md active:scale-95 transition"
          >
            <Copy size={15} />
            まとめてコピー
          </button>
        </div>
      </section>

      {/* ③ ワンタップ技能＆能力値ダイス */}
      <section className="bg-surface rounded-2xl border border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-ivory flex items-center gap-1.5">
            <Dices size={15} className={effectiveActor === 'buddy' ? 'text-info' : 'text-accent'} />
            ワンタップ判定（1d100）
            {hasBuddy && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  effectiveActor === 'buddy'
                    ? 'bg-info/20 text-info'
                    : 'bg-accent/20 text-accent'
                }`}
              >
                {currentActorName}
              </span>
            )}
          </h2>
          <button
            onClick={() => setShowAllSkills((v) => !v)}
            className="text-[11px] text-accent flex items-center gap-0.5"
          >
            {showAllSkills ? '主要のみ' : '全技能を表示'}
            {showAllSkills ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {/* 技能検索 */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
            placeholder="技能名で絞り込み（例：目星、図書館）"
            className="w-full bg-bg border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-ivory focus:outline-none focus:border-accent"
          />
        </div>

        {/* 能力値クイックロール */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { label: 'アイデア', val: currentChar.status.IDA },
            { label: '知識', val: currentChar.status.KNOW },
            { label: 'STR', val: currentChar.characteristics.STR },
            { label: 'CON', val: currentChar.characteristics.CON },
            { label: 'POW', val: currentChar.characteristics.POW },
            { label: 'DEX', val: currentChar.characteristics.DEX },
            { label: 'APP', val: currentChar.characteristics.APP },
          ].map((st) => (
            <button
              key={st.label}
              onClick={() => handleSkillRoll(st.label, st.val)}
              className="shrink-0 bg-bg/80 hover:bg-surface-elevated border border-white/10 px-2.5 py-1.5 rounded-lg text-[11px] active:scale-95 transition"
            >
              <span className="text-muted">{st.label}</span>{' '}
              <span className="font-mono font-bold text-ivory">{st.val}</span>
            </button>
          ))}
        </div>

        {/* 技能ボタングリッド */}
        <div className="grid grid-cols-2 gap-2">
          {sortedSkills.map((skill) => (
            <button
              key={skill.name}
              onClick={() => handleSkillRoll(skill.name, skill.total)}
              className="flex items-center justify-between bg-bg/75 hover:bg-surface-elevated border border-white/10 hover:border-accent/40 rounded-xl px-3 py-2.5 text-left active:scale-[0.98] transition"
            >
              <span className="text-xs font-medium text-ivory truncate pr-2">
                {skill.name}
              </span>
              <span className="font-mono text-sm font-bold text-accent shrink-0">
                {skill.total}%
              </span>
            </button>
          ))}
        </div>

        {/* 自由ダイス */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/10">
          <span className="text-[11px] text-muted shrink-0">自由ダイス:</span>
          <input
            type="text"
            value={freeDiceExpr}
            onChange={(e) => setFreeDiceExpr(e.target.value)}
            placeholder="1d6, 1d10+1"
            className="flex-1 bg-bg border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-ivory"
          />
          <button
            onClick={handleFreeRoll}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/15 text-ivory font-bold text-xs rounded-lg shrink-0 active:scale-95"
          >
            振る
          </button>
        </div>
      </section>

      {/* ④ 直近のダイス履歴 */}
      {rollHistory.length > 0 && (
        <section className="bg-surface rounded-2xl border border-white/10 p-3.5 space-y-2">
          <h3 className="text-[11px] font-bold text-muted">直近のダイス履歴</h3>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {rollHistory.map((item) => (
              <div
                key={item.id}
                className="text-[11px] font-mono text-ivory/80 bg-bg/60 px-2.5 py-1.5 rounded-lg flex justify-between gap-2"
              >
                <span className="leading-relaxed">{item.formattedText}</span>
                <span className="text-[10px] text-muted shrink-0">{item.timestamp}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
