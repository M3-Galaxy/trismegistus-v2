import React, { useEffect } from 'react';
import { X, HelpCircle, ExternalLink, Sparkles, Dices, ShieldCheck } from 'lucide-react';

// note記事（詳しいプレイマニュアル）のURL
export const MANUAL_NOTE_URL = 'https://note.com/lunatic00pig/n/n92a80db0b8d0';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HelpModal({ isOpen, onClose }: HelpModalProps) {
  // Escキーでモーダルを閉じる
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div
        className="w-full max-w-[500px] max-h-[85dvh] bg-surface border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle size={16} className="text-accent" />
            <h2 id="help-modal-title" className="font-serif font-bold text-sm text-ivory">
              遊び方ガイド
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-ivory hover:bg-white/5 transition"
            aria-label="閉じる"
          >
            <X size={16} />
          </button>
        </div>

        {/* 本文（スクロール可能） */}
        <div className="p-4 space-y-4 overflow-y-auto text-xs text-ivory/90 leading-relaxed">
          <p className="text-muted">
            Trismegistus v2 は、Gemini公式アプリと組み合わせてクトゥルフ神話TRPG（第7版準拠）を楽しむためのコンパニオンアプリです。
          </p>

          {/* 1. 最短3ステップ */}
          <section className="bg-bg/70 border border-white/10 rounded-xl p-3.5 space-y-2.5">
            <h3 className="font-bold text-accent flex items-center gap-1.5 text-xs">
              <Sparkles size={14} />
              最短3ステップで始める
            </h3>
            <ol className="space-y-2 text-[11px] text-ivory/85 list-decimal list-inside">
              <li>
                <span className="font-bold text-ivory">探索者を用意する</span>
                <p className="text-muted pl-4 mt-0.5">
                  「探索者」タブから新規作成、またはJSONを読み込みます。バディ2人プレイをしたい場合は相棒キャラも追加します。
                </p>
              </li>
              <li>
                <span className="font-bold text-ivory">Geminiにスキルを登録する（初回のみ）</span>
                <p className="text-muted pl-4 mt-0.5">
                  「連携・メモ」タブにある <code className="text-accent">trismegistus-scenario</code> と{' '}
                  <code className="text-info">trismegistus-gm</code> をコピーして、Gemini公式アプリの「スキル」に登録します。
                </p>
              </li>
              <li>
                <span className="font-bold text-ivory">開始プロンプトを貼って卓スタート</span>
                <p className="text-muted pl-4 mt-0.5">
                  「連携・メモ」タブで進行スタイルと要望を選び、「セッション開始プロンプトをコピー」してGeminiの新しいチャットに貼り付けます。
                </p>
              </li>
            </ol>
          </section>

          {/* 2. セッション中のコツ */}
          <section className="bg-bg/70 border border-white/10 rounded-xl p-3.5 space-y-2">
            <h3 className="font-bold text-info flex items-center gap-1.5 text-xs">
              <Dices size={14} />
              セッション中の操作とコツ
            </h3>
            <ul className="space-y-1.5 text-[11px] text-muted list-disc list-inside">
              <li>
                Geminiから判定を求められたら、「卓（プレイ）」タブで技能をタップしてロールし、行動とまとめてコピーして返信します。
              </li>
              <li>
                <span className="text-ivory font-bold">GM兼バディ</span>モードでは、主探索者と相棒を1タップで切り替えながら2人分の判定を振れます。
              </li>
              <li>
                毎回違う舞台や切り口で遊びたいときは、「連携・メモ」の
                <span className="text-ivory font-bold">ランダムスパイス</span>
                （Wikipediaから3語取得）を添えるのがおすすめです。
              </li>
            </ul>
          </section>

          {/* 3. データ保存について */}
          <section className="flex items-start gap-2 text-[11px] text-muted px-1">
            <ShieldCheck size={14} className="text-success shrink-0 mt-0.5" />
            <p>
              探索者データやメモはこのブラウザ内（localStorage）にのみ保存されます。バックアップや別端末への引き継ぎには「探索者」タブのJSON書き出しをご利用ください。
            </p>
          </section>

          {/* 4. 詳細マニュアル（noteリンク：URL設定時のみ表示） */}
          {MANUAL_NOTE_URL && (
            <a
              href={MANUAL_NOTE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-accent/15 hover:bg-accent/25 border border-accent/40 text-accent font-bold text-xs transition"
            >
              <ExternalLink size={14} />
              詳しいプレイマニュアルを読む（note）
            </a>
          )}
        </div>

        {/* フッター */}
        <div className="px-4 py-3 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-ivory font-bold text-xs transition"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
