import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const srcPath = (relative: string): string =>
  fileURLToPath(new URL(`src/${relative}`, import.meta.url));

export default defineConfig({
  root: 'src',
  publicDir: fileURLToPath(new URL('public', import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    // Inline module preloading injects an inline script, which the extension CSP forbids.
    modulePreload: false,
    rolldownOptions: {
      input: {
        'popup/index': srcPath('popup/index.html'),
        'options/index': srcPath('options/index.html'),
        'capture/index': srcPath('capture/index.html'),
        'background/service-worker': srcPath('background/service-worker.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
});
