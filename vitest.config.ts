import { defineConfig } from 'vitest/config'
import { rust } from './scripts/rust.mjs'

// One part of the finished game is written in Rust, and its tests ask the real one.
rust()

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
