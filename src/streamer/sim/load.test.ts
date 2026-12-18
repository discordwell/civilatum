// Every sim module loads first. The systems import one another in cycles (audience and senses read each other), which
// is fine while no module's top-level code calls into one still loading. Regression (land-economy-w3e): two units met
// and made senses -> gacha -> upgrades -> guests -> chat -> senses; chat's matcher builds its cue words with senses'
// soundKey as it loads, so every test file whose first import reached senses died with "undefined is not a function".
import { expect, it, vi } from 'vitest'

const MODULES = import.meta.glob(['./**/*.ts', '!./**/*.test.ts'])

it.each(Object.keys(MODULES))('loads %s before any other sim module', async (path) => {
  vi.resetModules()
  await expect(MODULES[path]!()).resolves.toBeTypeOf('object')
})
