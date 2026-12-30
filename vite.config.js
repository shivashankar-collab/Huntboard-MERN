import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const demo = mode === 'demo';
  return {
    root: 'client',
    plugins: [react(), demo && viteSingleFile()],
    resolve: {
      alias: demo
        ? { './jobApi.js': fileURLToPath(new URL('./client/src/demo.js', import.meta.url)) }
        : {},
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: { '/api': 'http://127.0.0.1:' + (env.PORT || 4000) },
    },
    build: { outDir: demo ? '../demo' : '../dist', emptyOutDir: true },
  };
});
