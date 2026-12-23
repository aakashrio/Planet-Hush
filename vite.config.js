import { defineConfig } from 'vite';

export default defineConfig({
  root: 'www',
  base: './',
  build: { outDir: '../dist', emptyOutDir: true, target: 'chrome87' },
  // 127.0.0.1 so a phone can reach it through `adb reverse`.
  server: { host: '127.0.0.1', port: 5178, strictPort: true, fs: { allow: ['..'] } },
});
