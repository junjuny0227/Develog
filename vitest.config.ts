import { defineConfig, type ViteUserConfig } from 'vitest/config';

const config: ViteUserConfig = defineConfig({
  test: {
    // scripts/*.test.mjs는 node:test로 돈다 (`node --test scripts/`).
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});

export default config;
