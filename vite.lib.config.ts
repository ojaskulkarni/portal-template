import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Library build: bundles src/components/index.ts into dist/ for publishing
// as @ojaskulkarni/portal-ui. React / ReactDOM / Recharts stay external —
// the consuming portal supplies them.
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/components/index.ts'),
      formats: ['es'],
      fileName: () => 'portal-ui.js',
      cssFileName: 'portal-ui',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'recharts'],
    },
    outDir: 'dist',
    emptyOutDir: true,
  },
});
