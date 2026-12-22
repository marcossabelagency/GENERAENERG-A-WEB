import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  build: mode === 'unico'
    ? { target: 'es2022', outDir: '.unico', assetsInlineLimit: 1e8, cssCodeSplit: false, copyPublicDir: false, rolldownOptions: { output: { codeSplitting: false } } }
    : { target: 'es2022', assetsInlineLimit: 2048, manifest: true },
}));
