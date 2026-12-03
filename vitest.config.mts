import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Tests run server code outside a React Server build, where `server-only` would throw.
    alias: {
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    // Live tests call the real APIs; run them on purpose with `npm run test:live`.
    exclude: process.env.LIVE ? ['node_modules/**'] : ['test/live/**', 'node_modules/**'],
  },
});
