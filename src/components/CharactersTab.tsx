import React, { useRef, useState } from 'react';
import {
  Plus,
  Upload,
  Download,
  Copy,
  Edit3,
  Trash2,
  CheckCircle2,
  FileJson,
  ClipboardPaste,
} from 'lucide-react';
import { ActiveVitalState, CharacterSheet } from '../types';
import { formatCharacterSummary } from '../lib/dice';
import { copyToClipboard, parseCharacterJSON } from '../lib/storage';
import CharacterEditor from './CharacterEditor';

interface CharactersTabProps {
  characters: CharacterSheet[];
  selectedIndex: number;
  vitalsMap: Record<string, ActiveVitalState>;
  onSelect: (index: number) => void;
  onAdd: (sheet: CharacterSheet) => void;
  onUpdate: (index: number, sheet: CharacterSheet) => void;
  onDelete: (index: number) => void;
  onNotify: (msg: string) => void;
}

export default function CharactersTab({
  characters,
  selectedIndex,
  vitalsMap,
  onSelect,
  onAdd,
  onUpdate,
  onDelete,
  onNotify,
}: CharactersTabProps) {
  const [editingIndex, setEditingIndex] = useState<number | 'new' | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (editingIndex !== null) {
    const initial = editingIndex === 'new' ? undefined : characters[editingIndex];
    return (
      <CharacterEditor
        initialCharacter={initial}
        onSave={(sheet) => {
          if (editingIndex === 'new') {
            onAdd(sheet);
            onNotify(`「${sheet.personal_data.name || '無名'}」を作成しました`);
          } else {
            onUpdate(editingIndex, sheet);
            onNotify(`「${sheet.personal_data.name || '無名'}」を更新しました`);
          }
          setEditingIndex(null);
        }}
        onCancel={() => setEditingIndex(null)}
      />
    );
  }

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseCharacterJSON(String(reader.result || ''));
      if (result.ok === false) {
        setImportError(result.error);
        return;
      }
      setImportError('');
      onAdd(result.data);
      onNotify(`JSONから「${result.data.personal_data.name || '無名'}」を読み込みました`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    const result = parseCharacterJSON(pasteText);
    if (result.ok === false) {
      setImportError(result.error);
      return;
    }
    setImportError('');
    setPasteText('');
    setShowPasteBox(false);
    onAdd(result.data);
    onNotify(`貼り付けJSONから「${result.data.personal_data.name || '無名'}」を読み込みました`);
  };

  const handleExportJSON = (sheet: CharacterSheet) => {
    const blob = new Blob([JSON.stringify(sheet, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sheet.personal_data.name || 'investigator'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Trismegistus互換JSONを書き出しました');
  };

  const handleCopyJSON = async (sheet: CharacterSheet) => {
    const ok = await copyToClipboard(JSON.stringify(sheet, null, 2));
    onNotify(ok ? '探索者JSONをコピーしました（Geminiにそのまま貼れます）' : 'コピーに失敗しました');
  };

  const handleCopySummary = async (sheet: CharacterSheet, idx: number) => {
    const key = `${idx}-${sheet.personal_data.name}`;
    const text = formatCharacterSummary(sheet, vitalsMap[key]);
    const ok = await copyToClipboard(text);
    onNotify(ok ? '探索者要約テキストをコピーしました' : 'コピーに失敗しました');
  };

  return (
    <div className="space-y-4 pb-6">
      {/* アクションボタン群 */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setEditingIndex('new')}
          className="flex flex-col items-center justify-center gap-1 bg-accent text-bg font-bold py-3 rounded-xl text-xs active:scale-95 transition"
        >
          <Plus size={18} />
          新規作成
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-1 bg-surface hover:bg-surface-elevated border border-white/10 text-ivory font-bold py-3 rounded-xl text-xs active:scale-95 transition"
        >
          <Upload size={18} className="text-accent" />
          JSON読込
        </button>
        <button
          onClick={() => setShowPasteBox((v) => !v)}
          className="flex flex-col items-center justify-center gap-1 bg-surface hover:bg-surface-elevated border border-white/10 text-ivory font-bold py-3 rounded-xl text-xs active:scale-95 transition"
        >
          <ClipboardPaste size={18} className="text-info" />
          JSON貼付
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileImport}
          className="hidden"
        />
      </div>

      {/* JSON貼り付けインポートパネル（スマホでの同期に便利） */}
      {showPasteBox && (
        <div className="bg-surface p-3.5 rounded-2xl border border-info/40 space-y-2.5">
          <div className="text-xs font-bold text-info">
            Trismegistus互換JSONを貼り付けて読み込み
          </div>
          <textarea
            rows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='{"personal_data": ...}'
            className="w-full bg-bg border border-white/15 rounded-xl p-2.5 text-xs font-mono text-ivory focus:outline-none focus:border-info"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setShowPasteBox(false);
                setImportError('');
              }}
              className="px-3 py-1.5 text-xs text-muted"
            >
              閉じる
            </button>
            <button
              onClick={handlePasteImport}
              className="px-4 py-1.5 bg-info text-bg font-bold rounded-lg text-xs"
            >
              読み込む
            </button>
          </div>
        </div>
      )}

      {importError && (
        <div className="bg-danger/15 border border-danger/40 text-danger text-xs p-3 rounded-xl">
          {importError}
        </div>
      )}

      {/* 探索者一覧 */}
      {characters.length === 0 ? (
        <div className="bg-surface border border-white/10 rounded-2xl p-8 text-center space-y-2">
          <p className="font-serif text-sm text-ivory">まだ探索者が登録されていません</p>
          <p className="text-xs text-muted leading-relaxed">
            「新規作成」から作るか、オリジナルの Trismegistus で書き出したJSONを読み込めます。
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {characters.map((sheet, idx) => {
            const isSelected = idx === selectedIndex;
            const topSkills = sheet.skills
              .filter((s) => s.occupationalPoints > 0 || s.interestPoints > 0 || s.total >= 50)
              .sort((a, b) => b.total - a.total)
              .slice(0, 5);

            return (
              <div
                key={`${sheet.personal_data.name}-${idx}`}
                className={`rounded-2xl p-4 border transition ${
                  isSelected
                    ? 'bg-surface-elevated border-accent/60 shadow-lg shadow-black/40'
                    : 'bg-surface border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => {
                      onSelect(idx);
                      onNotify(`卓の探索者を「${sheet.personal_data.name || '無名'}」に切り替えました`);
                    }}
                    className="text-left flex-1"
                  >
                    <div className="flex items-center gap-2">
                      {isSelected && (
                        <CheckCircle2 size={16} className="text-accent shrink-0" />
                      )}
                      <h3 className="font-serif font-bold text-base text-ivory">
                        {sheet.personal_data.name || '無名の探索者'}
                      </h3>
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      {sheet.personal_data.occupation || '職業未設定'} / {sheet.personal_data.age || '?'}歳
                    </p>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingIndex(idx)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-ivory"
                      title="編集"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`「${sheet.personal_data.name || '無名'}」を削除しますか？`)) {
                          onDelete(idx);
                        }
                      }}
                      className="p-2 rounded-lg bg-white/5 hover:bg-danger/20 text-muted hover:text-danger"
                      title="削除"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* 簡易ステータス */}
                <div className="grid grid-cols-4 gap-1.5 mt-3 text-center bg-bg/60 rounded-xl p-2 font-mono text-xs">
                  <div>
                    <span className="text-[10px] text-muted block">HP</span>
                    <span className="font-bold text-danger">{sheet.status.HP}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">MP</span>
                    <span className="font-bold text-info">{sheet.status.MP}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">SAN</span>
                    <span className="font-bold text-accent">{sheet.status.SAN}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">幸運</span>
                    <span className="font-bold text-ivory">{sheet.characteristics.LUK}</span>
                  </div>
                </div>

                {/* 主な技能タグ */}
                {topSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {topSkills.map((s) => (
                      <span
                        key={s.name}
                        className="text-[11px] bg-white/5 border border-white/10 px-2 py-0.5 rounded-full text-ivory/90"
                      >
                        {s.name} <span className="font-mono text-accent">{s.total}%</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* コピー・書き出しボタン */}
                <div className="grid grid-cols-3 gap-1.5 mt-3 pt-3 border-t border-white/10">
                  <button
                    onClick={() => handleCopySummary(sheet, idx)}
                    className="flex items-center justify-center gap-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-ivory"
                  >
                    <Copy size={13} className="text-accent" />
                    要約コピー
                  </button>
                  <button
                    onClick={() => handleCopyJSON(sheet)}
                    className="flex items-center justify-center gap-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-ivory"
                  >
                    <FileJson size={13} className="text-info" />
                    JSONコピー
                  </button>
                  <button
                    onClick={() => handleExportJSON(sheet)}
                    className="flex items-center justify-center gap-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-ivory"
                  >
                    <Download size={13} className="text-success" />
                    JSON保存
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
