import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Component tests + coverage for the portal-ui library itself.
 * Run: npm test            (single run)
 *      npm run test:coverage   (with v8 coverage report in coverage/)
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/components/**'],
      exclude: ['src/components/__tests__/**'],
      reporter: ['text', 'html'],
    },
  },
});
