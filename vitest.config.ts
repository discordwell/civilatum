import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // nickname-server/ is the game's small server, plain Node; its test asks it what the page asks.
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'nickname-server/**/*.test.mjs'],
    exclude: ['**/node_modules/**', '**/.worktrees/**', '**/.drafts/**'],
    // A busy machine is no failure: a test that loads a whole page can wait its turn for a while.
    testTimeout: 60_000,
  },
})
