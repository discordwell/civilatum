// The looks there are, and which one draws: ?look=codex or ?look=opus on any page of the game.
import type { MakeLook } from '../look'
import { makeCodex } from './codex'
import { makeOpus } from './opus'

export const LOOKS = { codex: makeCodex, opus: makeOpus } satisfies Record<string, MakeLook>
export type LookId = keyof typeof LOOKS
/** The one players get: the better models of the dead and the guns, and the clearer picture at a glance. */
export const DEFAULT_LOOK: LookId = 'codex'

export function lookFromUrl(search: string): LookId {
  const named = new URLSearchParams(search).get('look')
  return named !== null && Object.hasOwn(LOOKS, named) ? (named as LookId) : DEFAULT_LOOK
}
