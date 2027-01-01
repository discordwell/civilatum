import type { Sown } from '../../world/alp/flora/sown'

/** What the places say about what grows on them, by their names: in the build vite.config.ts (`groundOnly`) asks each of them and puts the numbers here, and nobody has to come along for them. Everywhere else they say it themselves. */
export const FLORA: Readonly<Record<string, readonly Sown[] | undefined>> = {}
