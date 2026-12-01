// How fast the game runs in each input mode. (user, 2026-11-30) "I'd like to try a system where you have to type the
// words instead of keyboard mashing--slow the game progression down proportionately." Type mode steps the sim slower
// by the ratio of the characters a second a typist gets to what a masher gets, so a typed day asks the same of a
// player as a mashed one, only longer in real time. The sim's rules and numbers stay as they are: the store steps it
// fewer times a second (store.ts frame). scripts/balance/typing-pace.ts measures the inputs.
import { BASE_MODS } from '../../sim/systems/upgrades'
import type { InputMode } from './model'

/** Keys a second a player mashes: the balance bot's average player (src/bot/policies.ts AVERAGE.limits). */
export const MASH_KEYS_PER_SEC = 9
/** A typical typist copying text, in words a minute; a word is five keystrokes. */
export const TYPIST_WPM = 40
/**
 * Of the keys mashed in a whole game, the share that go into prompts (the rest into replies). Measured by the script
 * on 20 whole standard games of the average player (2026-12-01): 48%. Early days lean on prompts, late ones on mail.
 */
export const PROMPT_KEY_SHARE = 0.48
/**
 * Keys a typist presses for each character of text in type mode: punctuation and digits fill themselves in. Measured
 * on the corpus (prompts 0.951, replies 0.943, weighted by the share above).
 */
export const TYPED_KEYS_PER_CHAR = 0.947

/** Characters a second of prompts and replies that mashing gives, at the game's base typing speed. */
export function mashCharsPerSec(): number {
  return MASH_KEYS_PER_SEC * (PROMPT_KEY_SHARE * BASE_MODS.charsPerKey + (1 - PROMPT_KEY_SHARE) * BASE_MODS.replyCharsPerKey)
}

/** Characters a second a typist gets in type mode. */
export function typedCharsPerSec(): number {
  return (TYPIST_WPM * 5) / 60 / TYPED_KEYS_PER_CHAR
}

/** Sim seconds per real second in type mode: the typist's characters a second over the masher's. */
export function typeTimeScale(): number {
  return typedCharsPerSec() / mashCharsPerSec()
}

/** Sim seconds per real second in an input mode. */
export function timeScaleOf(mode: InputMode): number {
  return mode === 'type' ? typeTimeScale() : 1
}
