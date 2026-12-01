import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Trismegistus v2 - 完全フロントエンド構成（Vercel / GitHub Pages対応）
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
