import React, { useEffect, useState } from 'react';
import { Dices, Users, BookOpen, HelpCircle } from 'lucide-react';
import { ActiveVitalState, AppTab, CharacterSheet, PlayStyle, SessionMemo } from './types';
import { createInitialVitals } from './lib/dice';
import {
  loadBuddyIndex,
  loadCharacters,
  loadCustomChips,
  loadMemo,
  loadPlayStyle,
  loadSelectedIndex,
  loadVitalsMap,
  saveBuddyIndex,
  saveCharacters,
  saveCustomChips,
  saveMemo,
  savePlayStyle,
  saveSelectedIndex,
  saveVitalsMap,
} from './lib/storage';
import PlayTab from './components/PlayTab';
import CharactersTab from './components/CharactersTab';
import BridgeTab from './components/BridgeTab';
import HelpModal from './components/HelpModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [characters, setCharacters] = useState<CharacterSheet[]>(() => loadCharacters());
  const [selectedIndex, setSelectedIndex] = useState<number>(() => loadSelectedIndex());
  const [buddyIndex, setBuddyIndex] = useState<number | null>(() => loadBuddyIndex());
  const [playStyle, setPlayStyle] = useState<PlayStyle>(() => loadPlayStyle());
  const [vitalsMap, setVitalsMap] = useState<Record<string, ActiveVitalState>>(() =>
    loadVitalsMap()
  );
  const [memo, setMemo] = useState<SessionMemo>(() => loadMemo());
  const [customChips, setCustomChips] = useState<{ label: string; text: string }[]>(() =>
    loadCustomChips()
  );
  const [toast, setToast] = useState<string | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // ローカルストレージへ自動保存
  useEffect(() => saveCharacters(characters), [characters]);
  useEffect(() => saveSelectedIndex(selectedIndex), [selectedIndex]);
  useEffect(() => saveBuddyIndex(buddyIndex), [buddyIndex]);
  useEffect(() => savePlayStyle(playStyle), [playStyle]);
  useEffect(() => saveVitalsMap(vitalsMap), [vitalsMap]);
  useEffect(() => saveMemo(memo), [memo]);
  useEffect(() => saveCustomChips(customChips), [customChips]);

  // 探索者数が減った場合にインデックスを安全に補正
  const safeIndex =
    characters.length === 0 ? 0 : Math.min(selectedIndex, characters.length - 1);
  const activeCharacter = characters[safeIndex] || null;
  const activeVitalKey = activeCharacter
    ? `${safeIndex}-${activeCharacter.personal_data.name}`
    : '';
  const activeVitals = activeCharacter
    ? vitalsMap[activeVitalKey] || createInitialVitals(activeCharacter)
    : null;

  // 相棒（バディ）探索者の安全な解決（主探索者と重複・範囲外は null）
  const safeBuddyIndex =
    buddyIndex !== null &&
    buddyIndex >= 0 &&
    buddyIndex < characters.length &&
    buddyIndex !== safeIndex
      ? buddyIndex
      : null;
  const isBuddyMode = playStyle === 'gm_and_buddy' && safeBuddyIndex !== null;
  const activeBuddy = isBuddyMode && safeBuddyIndex !== null ? characters[safeBuddyIndex] : null;
  const buddyVitalKey =
    activeBuddy && safeBuddyIndex !== null
      ? `${safeBuddyIndex}-${activeBuddy.personal_data.name}`
      : '';
  const activeBuddyVitals = activeBuddy
    ? vitalsMap[buddyVitalKey] || createInitialVitals(activeBuddy)
    : null;

  const notify = (msg: string) => {
    setToast(msg);
    window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer);
    (window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  };

  const handleAddCharacter = (sheet: CharacterSheet) => {
    setCharacters((prev) => {
      const next = [...prev, sheet];
      setSelectedIndex(next.length - 1);
      return next;
    });
  };

  const handleUpdateCharacter = (index: number, sheet: CharacterSheet) => {
    setCharacters((prev) => prev.map((c, i) => (i === index ? sheet : c)));
  };

  const handleDeleteCharacter = (index: number) => {
    setCharacters((prev) => prev.filter((_, i) => i !== index));
    if (selectedIndex >= index && selectedIndex > 0) {
      setSelectedIndex((i) => i - 1);
    }
    setBuddyIndex((prev) => {
      if (prev === null) return null;
      if (prev === index) return null;
      if (prev > index) return prev - 1;
      return prev;
    });
  };

  const handleUpdateVitals = (next: ActiveVitalState) => {
    if (!activeVitalKey) return;
    setVitalsMap((prev) => ({ ...prev, [activeVitalKey]: next }));
  };

  const handleResetVitals = () => {
    if (!activeCharacter || !activeVitalKey) return;
    setVitalsMap((prev) => ({
      ...prev,
      [activeVitalKey]: createInitialVitals(activeCharacter),
    }));
  };

  const handleUpdateBuddyVitals = (next: ActiveVitalState) => {
    if (!buddyVitalKey) return;
    setVitalsMap((prev) => ({ ...prev, [buddyVitalKey]: next }));
  };

  const handleResetBuddyVitals = () => {
    if (!activeBuddy || !buddyVitalKey) return;
    setVitalsMap((prev) => ({
      ...prev,
      [buddyVitalKey]: createInitialVitals(activeBuddy),
    }));
  };

  return (
    <div className="min-h-dvh bg-bg text-ivory flex flex-col items-center">
      {/* PC半画面でもスマホでも快適な最大幅560pxコンテナ */}
      <div className="w-full max-w-[560px] min-h-dvh flex flex-col relative">
        {/* トップヘッダー */}
        <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-display text-sm tracking-[0.2em] text-accent font-bold">
              TRISMEGISTUS <span className="text-[10px] font-mono text-muted">v2</span>
            </h1>
            <p className="text-[10px] text-muted">TRPG Companion for Gemini</p>
          </div>

          <div className="flex items-center gap-2">
            {characters.length > 1 && (
              <select
                value={safeIndex}
                onChange={(e) => setSelectedIndex(parseInt(e.target.value, 10))}
                className="bg-surface border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-ivory max-w-[140px] truncate"
              >
                {characters.map((c, idx) => (
                  <option key={idx} value={idx}>
                    {c.personal_data.name || `探索者 ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              className="p-2 rounded-lg bg-surface border border-white/15 text-muted hover:text-accent hover:border-accent/40 transition"
              title="遊び方ガイド"
              aria-label="遊び方ガイドを開く"
            >
              <HelpCircle size={16} />
            </button>
          </div>
        </header>

        {/* メインコンテンツ */}
        <main className="flex-1 px-3.5 pt-3.5 pb-24">
          {activeTab === 'play' && (
            <PlayTab
              character={activeCharacter}
              vitals={activeVitals}
              buddy={activeBuddy}
              buddyVitals={activeBuddyVitals}
              customChips={customChips}
              onUpdateVitals={handleUpdateVitals}
              onResetVitals={handleResetVitals}
              onUpdateBuddyVitals={handleUpdateBuddyVitals}
              onResetBuddyVitals={handleResetBuddyVitals}
              onUpdateCustomChips={setCustomChips}
              onGoToCharacters={() => setActiveTab('characters')}
              onNotify={notify}
            />
          )}
          {activeTab === 'characters' && (
            <CharactersTab
              characters={characters}
              selectedIndex={safeIndex}
              vitalsMap={vitalsMap}
              onSelect={setSelectedIndex}
              onAdd={handleAddCharacter}
              onUpdate={handleUpdateCharacter}
              onDelete={handleDeleteCharacter}
              onNotify={notify}
            />
          )}
          {activeTab === 'bridge' && (
            <BridgeTab
              character={activeCharacter}
              vitals={activeVitals}
              characters={characters}
              selectedIndex={safeIndex}
              buddyIndex={safeBuddyIndex}
              buddyVitals={activeBuddyVitals}
              playStyle={playStyle}
              onChangePlayStyle={setPlayStyle}
              onChangeBuddyIndex={setBuddyIndex}
              memo={memo}
              onUpdateMemo={setMemo}
              onNotify={notify}
            />
          )}
        </main>

        {/* 遊び方ガイドモーダル */}
        <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

        {/* トースト通知 */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-[520px] pointer-events-none">
            <div className="bg-surface-elevated/95 border border-accent/50 text-ivory text-xs px-4 py-2.5 rounded-xl shadow-xl text-center leading-relaxed">
              {toast}
            </div>
          </div>
        )}

        {/* 下部固定ナビゲーション */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-[560px] bg-surface/95 backdrop-blur-md border-t border-white/10 pb-safe">
          <div className="grid grid-cols-3">
            <button
              onClick={() => setActiveTab('play')}
              className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] font-bold transition ${
                activeTab === 'play' ? 'text-accent' : 'text-muted hover:text-ivory'
              }`}
            >
              <Dices size={20} />
              卓（プレイ）
            </button>
            <button
              onClick={() => setActiveTab('characters')}
              className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] font-bold transition ${
                activeTab === 'characters' ? 'text-accent' : 'text-muted hover:text-ivory'
              }`}
            >
              <Users size={20} />
              探索者
            </button>
            <button
              onClick={() => setActiveTab('bridge')}
              className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] font-bold transition ${
                activeTab === 'bridge' ? 'text-accent' : 'text-muted hover:text-ivory'
              }`}
            >
              <BookOpen size={20} />
              連携・メモ
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
