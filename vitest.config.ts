import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // nickname-server/ is the game's small server, plain Node at the repository's root, with its own tests.
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'nickname-server/**/*.test.mjs'],
    exclude: ['**/node_modules/**', '**/.worktrees/**', '**/.drafts/**'],
  },
})
