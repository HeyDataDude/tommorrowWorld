import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Track B shares the repo's content/ and packages/world-core/ with Track A.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@world-core': resolve(__dirname, '../packages/world-core/src'),
      '@content': resolve(__dirname, '../content'),
    },
  },
  server: { port: 5173 },
});
