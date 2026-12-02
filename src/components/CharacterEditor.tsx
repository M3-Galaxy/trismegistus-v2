import React, { useState } from 'react';
import { Dices, Plus, Trash2, Check, ArrowLeft, Sparkles } from 'lucide-react';
import { CharacterSheet, SessionRecord } from '../types';
import { OCCUPATION_CALC_METHODS, SKILL_PRESETS } from '../constants';
import {
  calculateDerivedStatus,
  createEmptyCharacter,
  rollRandomCharacteristics,
} from '../lib/dice';

interface CharacterEditorProps {
  initialCharacter?: CharacterSheet;
  onSave: (sheet: CharacterSheet) => void;
  onCancel: () => void;
}

type EditorStep = 'profile' | 'stats' | 'skills' | 'backstory';

export default function CharacterEditor({
  initialCharacter,
  onSave,
  onCancel,
}: CharacterEditorProps) {
  const [sheet, setSheet] = useState<CharacterSheet>(() =>
    initialCharacter ? structuredClone(initialCharacter) : createEmptyCharacter()
  );
  const [step, setStep] = useState<EditorStep>('profile');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillInit, setNewSkillInit] = useState(1);

  // 能力値・職業計算方法の変更時に派生値とポイントを自動再計算
  const recalculateSheet = (
    nextChars: CharacterSheet['characteristics'],
    calcMethodId: string,
    currentSkills: CharacterSheet['skills']
  ): Partial<CharacterSheet> => {
    const status = calculateDerivedStatus(nextChars);
    const method =
      OCCUPATION_CALC_METHODS.find((m) => m.id === calcMethodId) ||
      OCCUPATION_CALC_METHODS[0];
    const occupational = method.formula(nextChars);
    const interest = nextChars.INT * 2;

    const updatedSkills = currentSkills.map((sk) => {
      let init = sk.initialValue;
      if (sk.name === '回避') init = Math.floor(nextChars.DEX / 2);
      if (sk.name === '母国語') init = nextChars.EDU;
      return {
        ...sk,
        initialValue: init,
        total: init + sk.occupationalPoints + sk.interestPoints,
      };
    });

    const usedOcc = updatedSkills.reduce((sum, s) => sum + s.occupationalPoints, 0);
    const usedInt = updatedSkills.reduce((sum, s) => sum + s.interestPoints, 0);

    return {
      characteristics: nextChars,
      status,
      skills: updatedSkills,
      points: {
        occupational,
        interest,
        remainingOccupational: occupational - usedOcc,
        remainingInterest: interest - usedInt,
      },
    };
  };

  const handleCharChange = (
    key: keyof CharacterSheet['characteristics'],
    value: number
  ) => {
    // AIキャラなど STR/SIZ=0 の探索者にも対応するため下限を0に設定
    const clamped = Math.max(0, Math.min(99, Number.isNaN(value) ? 0 : value));
    const nextChars = { ...sheet.characteristics, [key]: clamped };
    const patch = recalculateSheet(
      nextChars,
      sheet.personal_data.occupationCalcMethod,
      sheet.skills
    );
    setSheet((prev) => ({ ...prev, ...patch }));
  };

  const handleRollAllStats = () => {
    const rolled = rollRandomCharacteristics();
    const patch = recalculateSheet(
      rolled,
      sheet.personal_data.occupationCalcMethod,
      sheet.skills
    );
    setSheet((prev) => ({ ...prev, ...patch }));
  };

  const handleCalcMethodChange = (methodId: string) => {
    const patch = recalculateSheet(sheet.characteristics, methodId, sheet.skills);
    setSheet((prev) => ({
      ...prev,
      ...patch,
      personal_data: { ...prev.personal_data, occupationCalcMethod: methodId },
    }));
  };

  const handleSkillPointChange = (
    index: number,
    field: 'occupationalPoints' | 'interestPoints',
    delta: number
  ) => {
    setSheet((prev) => {
      const nextSkills = [...prev.skills];
      const target = { ...nextSkills[index] };
      const nextVal = Math.max(0, Math.min(99 - target.initialValue, target[field] + delta));
      target[field] = nextVal;
      target.total = Math.min(99, target.initialValue + target.occupationalPoints + target.interestPoints);
      nextSkills[index] = target;

      const usedOcc = nextSkills.reduce((sum, s) => sum + s.occupationalPoints, 0);
      const usedInt = nextSkills.reduce((sum, s) => sum + s.interestPoints, 0);

      return {
        ...prev,
        skills: nextSkills,
        points: {
          ...prev.points,
          remainingOccupational: prev.points.occupational - usedOcc,
          remainingInterest: prev.points.interest - usedInt,
        },
      };
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = SKILL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSheet((prev) => {
      const nextSkills = prev.skills.map((s) => {
        const hit = preset.skills.find((ps) => ps.name === s.name);
        if (!hit) {
          return { ...s, occupationalPoints: 0, interestPoints: 0, total: s.initialValue };
        }
        return {
          ...s,
          occupationalPoints: hit.occ,
          interestPoints: hit.int,
          total: Math.min(99, s.initialValue + hit.occ + hit.int),
        };
      });
      const usedOcc = nextSkills.reduce((sum, s) => sum + s.occupationalPoints, 0);
      const usedInt = nextSkills.reduce((sum, s) => sum + s.interestPoints, 0);
      return {
        ...prev,
        skills: nextSkills,
        points: {
          ...prev.points,
          remainingOccupational: prev.points.occupational - usedOcc,
          remainingInterest: prev.points.interest - usedInt,
        },
      };
    });
  };

  const handleAddCustomSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (sheet.skills.some((s) => s.name === trimmed)) return;
    const init = Math.max(1, Math.min(90, newSkillInit));
    setSheet((prev) => ({
      ...prev,
      skills: [
        {
          name: trimmed,
          initialValue: init,
          occupationalPoints: 0,
          interestPoints: 0,
          total: init,
          group: 'Special',
        },
        ...prev.skills,
      ],
    }));
    setNewSkillName('');
    setNewSkillInit(1);
  };

  const handleAddSessionRecord = () => {
    const today = new Date().toISOString().slice(0, 10);
    const empty: SessionRecord = {
      date: today,
      scenarioName: '',
      result: '生還',
      growth: '',
      notes: '',
    };
    setSheet((prev) => ({
      ...prev,
      session_history: [empty, ...prev.session_history],
    }));
  };

  const updateSessionRecord = (idx: number, field: keyof SessionRecord, value: string) => {
    setSheet((prev) => {
      const next = [...prev.session_history];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, session_history: next };
    });
  };

  const removeSessionRecord = (idx: number) => {
    setSheet((prev) => ({
      ...prev,
      session_history: prev.session_history.filter((_, i) => i !== idx),
    }));
  };

  const stepItems: { id: EditorStep; label: string }[] = [
    { id: 'profile', label: '基本' },
    { id: 'stats', label: '能力値' },
    { id: 'skills', label: '技能' },
    { id: 'backstory', label: '背景・履歴' },
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-sm text-muted hover:text-ivory py-1.5 px-2 rounded-lg active:bg-white/5"
        >
          <ArrowLeft size={18} />
          戻る
        </button>
        <h2 className="font-serif text-base font-bold text-accent">
          {initialCharacter ? '探索者を編集' : '新しい探索者を作成'}
        </h2>
        <button
          onClick={() => onSave(sheet)}
          className="flex items-center gap-1.5 bg-accent text-bg font-bold text-sm px-3.5 py-1.5 rounded-lg active:scale-95 transition-transform"
        >
          <Check size={16} />
          保存
        </button>
      </div>

      {/* ステップ切替タブ */}
      <div className="grid grid-cols-4 gap-1 bg-surface p-1 rounded-xl border border-white/10">
        {stepItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setStep(item.id)}
            className={`py-2 text-xs font-bold rounded-lg transition-colors ${
              step === item.id
                ? 'bg-accent/20 text-accent border border-accent/40'
                : 'text-muted hover:text-ivory'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ① 基本プロフィール */}
      {step === 'profile' && (
        <div className="space-y-3 bg-surface p-4 rounded-2xl border border-white/10">
          <div>
            <label className="block text-xs text-muted mb-1">探索者名 *</label>
            <input
              type="text"
              value={sheet.personal_data.name}
              onChange={(e) =>
                setSheet((p) => ({
                  ...p,
                  personal_data: { ...p.personal_data, name: e.target.value },
                }))
              }
              placeholder="例：神代 蓮"
              className="w-full bg-bg border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted mb-1">職業</label>
              <input
                type="text"
                value={sheet.personal_data.occupation}
                onChange={(e) =>
                  setSheet((p) => ({
                    ...p,
                    personal_data: { ...p.personal_data, occupation: e.target.value },
                  }))
                }
                placeholder="例：古書店員"
                className="w-full bg-bg border border-white/15 rounded-xl px-3 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-muted mb-1">年齢</label>
                <input
                  type="text"
                  value={sheet.personal_data.age}
                  onChange={(e) =>
                    setSheet((p) => ({
                      ...p,
                      personal_data: { ...p.personal_data, age: e.target.value },
                    }))
                  }
                  className="w-full bg-bg border border-white/15 rounded-xl px-2.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">性別</label>
                <input
                  type="text"
                  value={sheet.personal_data.sex}
                  onChange={(e) =>
                    setSheet((p) => ({
                      ...p,
                      personal_data: { ...p.personal_data, sex: e.target.value },
                    }))
                  }
                  className="w-full bg-bg border border-white/15 rounded-xl px-2.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">外見的特徴</label>
            <input
              type="text"
              value={sheet.personal_data.appearance}
              onChange={(e) =>
                setSheet((p) => ({
                  ...p,
                  personal_data: { ...p.personal_data, appearance: e.target.value },
                }))
              }
              placeholder="例：丸眼鏡、長いコート"
              className="w-full bg-bg border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">信念・イデオロギー</label>
            <input
              type="text"
              value={sheet.personal_data.ideology}
              onChange={(e) =>
                setSheet((p) => ({
                  ...p,
                  personal_data: { ...p.personal_data, ideology: e.target.value },
                }))
              }
              placeholder="例：どんな謎にも必ず理由がある"
              className="w-full bg-bg border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">居住地</label>
            <input
              type="text"
              value={sheet.personal_data.residence}
              onChange={(e) =>
                setSheet((p) => ({
                  ...p,
                  personal_data: { ...p.personal_data, residence: e.target.value },
                }))
              }
              placeholder="例：東京・神保町"
              className="w-full bg-bg border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
            />
          </div>
        </div>
      )}

      {/* ② 能力値 */}
      {step === 'stats' && (
        <div className="space-y-4">
          <button
            onClick={handleRollAllStats}
            className="w-full flex items-center justify-center gap-2 bg-accent/15 hover:bg-accent/25 border border-accent/40 text-accent font-bold py-3 rounded-xl text-sm active:scale-[0.99] transition"
          >
            <Dices size={18} />
            能力値を一括ダイスロール（CoC7版）
          </button>

          <div className="grid grid-cols-3 gap-2.5 bg-surface p-3.5 rounded-2xl border border-white/10">
            {(
              ['STR', 'CON', 'POW', 'DEX', 'APP', 'SIZ', 'INT', 'EDU', 'LUK'] as const
            ).map((key) => (
              <div key={key} className="bg-bg/80 p-2.5 rounded-xl border border-white/5">
                <label className="block text-[11px] font-mono text-muted mb-1">
                  {key === 'LUK' ? '幸運 (LUK)' : key}
                </label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={sheet.characteristics[key]}
                  onChange={(e) => handleCharChange(key, parseInt(e.target.value, 10))}
                  className="w-full bg-transparent text-lg font-mono font-bold text-ivory focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* 派生ステータス表示 */}
          <div className="grid grid-cols-4 gap-2 bg-surface p-3 rounded-2xl border border-white/10 text-center">
            <div>
              <div className="text-[10px] text-muted">最大HP</div>
              <div className="font-mono font-bold text-base text-danger">{sheet.status.HP}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted">最大MP</div>
              <div className="font-mono font-bold text-base text-info">{sheet.status.MP}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted">初期SAN</div>
              <div className="font-mono font-bold text-base text-accent">{sheet.status.SAN}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted">DB / MOV</div>
              <div className="font-mono font-bold text-sm text-ivory">
                {sheet.status.DB} / {sheet.status.MOV}
              </div>
            </div>
          </div>

          <div className="bg-surface p-3.5 rounded-2xl border border-white/10">
            <label className="block text-xs text-muted mb-1.5">職業技能ポイントの計算式</label>
            <select
              value={sheet.personal_data.occupationCalcMethod}
              onChange={(e) => handleCalcMethodChange(e.target.value)}
              className="w-full bg-bg border border-white/15 rounded-xl px-3 py-2.5 text-sm text-ivory focus:outline-none focus:border-accent"
            >
              {OCCUPATION_CALC_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* ③ 技能ポイント割り振り */}
      {step === 'skills' && (
        <div className="space-y-3">
          {/* 残りポイント表示 */}
          <div className="sticky top-0 z-10 grid grid-cols-2 gap-2 bg-surface-elevated/95 backdrop-blur p-3 rounded-xl border border-accent/30 shadow-lg">
            <div className="text-center">
              <div className="text-[11px] text-muted">職業P 残り</div>
              <div
                className={`font-mono text-base font-bold ${
                  sheet.points.remainingOccupational < 0 ? 'text-danger' : 'text-accent'
                }`}
              >
                {sheet.points.remainingOccupational} / {sheet.points.occupational}
              </div>
            </div>
            <div className="text-center border-l border-white/10">
              <div className="text-[11px] text-muted">興味P 残り</div>
              <div
                className={`font-mono text-base font-bold ${
                  sheet.points.remainingInterest < 0 ? 'text-danger' : 'text-info'
                }`}
              >
                {sheet.points.remainingInterest} / {sheet.points.interest}
              </div>
            </div>
          </div>

          {/* プリセット */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-xs text-muted shrink-0 flex items-center gap-1">
              <Sparkles size={13} /> プリセット:
            </span>
            {SKILL_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.id)}
                className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-surface border border-white/15 text-ivory hover:border-accent/50"
              >
                {p.name}
              </button>
            ))}
          </div>

          {/* カスタム技能追加 */}
          <div className="flex gap-2 bg-surface p-2.5 rounded-xl border border-white/10">
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="カスタム技能名（例：クトゥルフ神話）"
              className="flex-1 bg-bg border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-ivory focus:outline-none focus:border-accent"
            />
            <input
              type="number"
              min={0}
              max={90}
              value={newSkillInit}
              onChange={(e) => setNewSkillInit(parseInt(e.target.value, 10) || 0)}
              className="w-14 bg-bg border border-white/10 rounded-lg px-2 py-1.5 text-xs font-mono text-center text-ivory"
              title="初期値"
            />
            <button
              onClick={handleAddCustomSkill}
              className="px-2.5 py-1.5 bg-accent/20 text-accent rounded-lg text-xs font-bold flex items-center gap-1 shrink-0"
            >
              <Plus size={14} /> 追加
            </button>
          </div>

          {/* 技能リスト */}
          <div className="space-y-2">
            {sheet.skills.map((skill, idx) => (
              <div
                key={skill.name}
                className="bg-surface p-3 rounded-xl border border-white/10 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-ivory">{skill.name}</span>
                    <span className="ml-2 text-xs text-muted font-mono">
                      初期 {skill.initialValue}%
                    </span>
                  </div>
                  <div className="font-mono text-base font-bold text-accent">
                    {skill.total}%
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between bg-bg/70 px-2.5 py-1.5 rounded-lg">
                    <span className="text-muted">職業</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSkillPointChange(idx, 'occupationalPoints', -5)}
                        className="w-6 h-6 rounded bg-white/10 text-ivory font-bold"
                      >
                        -
                      </button>
                      <span className="w-7 text-center font-mono">{skill.occupationalPoints}</span>
                      <button
                        onClick={() => handleSkillPointChange(idx, 'occupationalPoints', 5)}
                        className="w-6 h-6 rounded bg-accent/20 text-accent font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-bg/70 px-2.5 py-1.5 rounded-lg">
                    <span className="text-muted">興味</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSkillPointChange(idx, 'interestPoints', -5)}
                        className="w-6 h-6 rounded bg-white/10 text-ivory font-bold"
                      >
                        -
                      </button>
                      <span className="w-7 text-center font-mono">{skill.interestPoints}</span>
                      <button
                        onClick={() => handleSkillPointChange(idx, 'interestPoints', 5)}
                        className="w-6 h-6 rounded bg-info/20 text-info font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ④ バックストーリー＆セッション履歴 */}
      {step === 'backstory' && (
        <div className="space-y-4">
          <div className="space-y-3 bg-surface p-4 rounded-2xl border border-white/10">
            <h3 className="text-xs font-bold text-accent tracking-wider">バックストーリー</h3>
            <div>
              <label className="block text-xs text-muted mb-1">大切な人</label>
              <input
                type="text"
                value={sheet.backstory.key_connection}
                onChange={(e) =>
                  setSheet((p) => ({
                    ...p,
                    backstory: { ...p.backstory, key_connection: e.target.value },
                  }))
                }
                className="w-full bg-bg border border-white/15 rounded-xl px-3 py-2 text-sm text-ivory focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs text-muted mb-1">重要な場所</label>
              <input
                type="text"
                value={sheet.backstory.meaningful_location}
                onChange={(e) =>
                  setSheet((p) => ({
                    ...p,
                    backstory: { ...p.backstory, meaningful_location: e.target.value },
                  }))
                }
                className="w-full bg-bg border border-white/15 rounded-xl px-3 py-2 text-sm text-ivory focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs text-muted mb-1">秘蔵の品</label>
              <input
                type="text"
                value={sheet.backstory.treasured_possession}
                onChange={(e) =>
                  setSheet((p) => ({
                    ...p,
                    backstory: { ...p.backstory, treasured_possession: e.target.value },
                  }))
                }
                className="w-full bg-bg border border-white/15 rounded-xl px-3 py-2 text-sm text-ivory focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* セッション履歴 */}
          <div className="space-y-3 bg-surface p-4 rounded-2xl border border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-accent tracking-wider">セッション履歴</h3>
              <button
                onClick={handleAddSessionRecord}
                className="text-xs flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/20 text-accent font-bold"
              >
                <Plus size={14} /> 記録を追加
              </button>
            </div>
            {sheet.session_history.length === 0 ? (
              <p className="text-xs text-muted">まだセッション記録はありません。</p>
            ) : (
              sheet.session_history.map((rec, idx) => (
                <div
                  key={idx}
                  className="bg-bg/70 p-3 rounded-xl border border-white/10 space-y-2"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rec.date}
                      onChange={(e) => updateSessionRecord(idx, 'date', e.target.value)}
                      placeholder="日付"
                      className="w-28 bg-surface border border-white/10 rounded-lg px-2 py-1 text-xs font-mono text-ivory"
                    />
                    <input
                      type="text"
                      value={rec.scenarioName}
                      onChange={(e) => updateSessionRecord(idx, 'scenarioName', e.target.value)}
                      placeholder="シナリオ名"
                      className="flex-1 bg-surface border border-white/10 rounded-lg px-2 py-1 text-xs text-ivory"
                    />
                    <button
                      onClick={() => removeSessionRecord(idx)}
                      className="p-1 text-muted hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rec.result}
                      onChange={(e) => updateSessionRecord(idx, 'result', e.target.value)}
                      placeholder="結果（生還など）"
                      className="w-28 bg-surface border border-white/10 rounded-lg px-2 py-1 text-xs text-ivory"
                    />
                    <input
                      type="text"
                      value={rec.growth}
                      onChange={(e) => updateSessionRecord(idx, 'growth', e.target.value)}
                      placeholder="成長・報酬"
                      className="flex-1 bg-surface border border-white/10 rounded-lg px-2 py-1 text-xs text-ivory"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={rec.notes}
                    onChange={(e) => updateSessionRecord(idx, 'notes', e.target.value)}
                    placeholder="メモ・後日談"
                    className="w-full bg-surface border border-white/10 rounded-lg px-2 py-1 text-xs text-ivory"
                  />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
