// How fast the game runs in each input mode. (user, 2026-11-30) "I'd like to try a system where you have to type the
// words instead of keyboard mashing--slow the game progression down proportionately." Typing the words is about 9
// times slower than mashing, and mashing is about 8% of a player's real time, so type mode slows the game by the time
// the typing adds and no more: a typed day leaves the same time as a mashed one for everything else (reading, walking,
// reacting). The sim's rules and numbers stay as they are: the store steps it fewer times a second (store.ts frame).
// scripts/balance/typing-pace.ts measures the inputs.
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

/**
 * Of a mashed game's real time, the share spent mashing. Measured by the script on 20 whole standard games of the
 * average player (2026-12-01): 148.7 of 1791.7 minutes, 8.3%. The rest is reading, walking, waiting and reacting.
 */
export const MASH_TIME_SHARE = 0.083

/** How much slower typing the words is than mashing: the typist's characters a second over the masher's (about 1/9). */
export function typedOverMashed(): number {
  return typedCharsPerSec() / mashCharsPerSec()
}

/**
 * Sim seconds per real second in type mode. A mashed second of real time is MASH_TIME_SHARE mashing and the rest
 * everything else; typing the words, the mashing part takes 1 / typedOverMashed as long and the rest the same. About 0.6:
 * a typed day runs 1.7 times slower. (Slowing by the typing ratio itself, 0.111, made an average run about 13 hours
 * and gave 9 times the real time for everything but typing.)
 */
export function typeTimeScale(): number {
  return 1 / (1 - MASH_TIME_SHARE + MASH_TIME_SHARE / typedOverMashed())
}

/** Sim seconds per real second in an input mode. */
export function timeScaleOf(mode: InputMode): number {
  return mode === 'type' ? typeTimeScale() : 1
}
