# Trismegistus v2 — TRPG Companion for Gemini

Gemini公式アプリ上のGeminiをGM兼相棒として、クトゥルフ神話TRPG（第7版準拠）を快適に遊ぶための専用コンパニオンWebアプリと、2つのTrismegistus互換スキル（`SKILL.md`）のセットです。

## 特徴
- **完全フロントエンド構成（APIキー・サーバー不要）**
- **スマホ＆PC画面分割ファースト**の縦長UI（最大幅560px）
- **オリジナル Trismegistus の探索者JSONと100%互換**
- **ロールプレイ＆判定送信ビルダー**：セリフ入力・口癖チップ・ワンタップ技能ダイス・現在HP/MP/SANをまとめてワンクリックコピー
- **2つのTrismegistus互換スキルを同梱**：
  - `skills/trismegistus-scenario/SKILL.md`（シナリオ生成用）
  - `skills/trismegistus-gm/SKILL.md`（GM進行・相棒RP・アプリ連携用）

## ローカル起動方法
```bash
npm install
npm run dev
```

## ビルド
```bash
npm run build
```
生成された `dist/` フォルダは Vercel / GitHub Pages / Cloudflare Pages などの静的ホスティングへそのままデプロイできます（スマホでクリップボードコピー機能を使う場合はHTTPS環境での公開を推奨します）。
