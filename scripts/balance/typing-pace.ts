// How much slower typing the words is than mashing, and so how much slower type mode runs the game
// (user, 2026-11-30: "I'd like to try a system where you have to type the words instead of keyboard mashing--slow the
// game progression down proportionately").
//   npx tsx scripts/balance/typing-pace.ts [seeds] [days]
// Plays the balance bot's average player and counts the keys it mashes into prompts and into replies, at the game's
// base typing speed (what each key types before research or hunger: type mode scales a typist the same way, see
// src/ui/typing/hands.ts). Then it compares the characters a second that mashing gives with what a typist at
// TYPIST_WPM gets in type mode, where only letters and one space between words take a key.
import { BASE_MODS } from '../../src/sim/systems/upgrades'
import { PROMPTS } from '../../src/content/chatter'
import { EMAILS } from '../../src/content/work'
import { DECOY_REPLIES } from '../../src/content/work-decoys'
import { PROFILES } from '../../src/bot/policies'
import { runGame } from '../../src/bot/run'
import { TICK_SEC } from '../../src/sim/types'
import { keyedChars } from '../../src/ui/typing/model'
import { MASH_KEYS_PER_SEC, MASH_TIME_SHARE, TYPIST_WPM, typeTimeScale, typedOverMashed } from '../../src/ui/typing/pace'

const seeds = Number(process.argv[2] ?? 20)
const days = Number(process.argv[3] ?? 30) // whole games: the average player ships before day 30

let promptKeys = 0
let replyKeys = 0
let playSec = 0
const profile = PROFILES.average
for (let seed = 1; seed <= seeds; seed++) {
  const r = runGame({
    seed,
    profile,
    realism: 'standard',
    maxDays: days,
    instrument: (p) => {
      p.onAction = ({ action }) => {
        if (action.type === 'agents/type') promptKeys += action.keys
        else if (action.type === 'work/typeReply') replyKeys += action.keys
      }
    },
  })
  playSec += r.ticks * TICK_SEC
}
const mashSec = (promptKeys + replyKeys) / profile.limits.keysPerSec

/** Keys a typist presses for each character of a text, in type mode. */
function keysPerChar(texts: readonly string[]): number {
  let keys = 0
  let chars = 0
  for (const t of texts) {
    keys += keyedChars(t).filter(Boolean).length
    chars += t.length
  }
  return keys / chars
}
const replies = [...EMAILS.map((e) => e.replyText ?? ''), ...Object.values(DECOY_REPLIES)].filter(Boolean)
const promptK = keysPerChar([PROMPTS.join(' ')])
const replyK = keysPerChar(replies)

const share = promptKeys / (promptKeys + replyKeys)
const mashChars = (k: number) => k * (share * BASE_MODS.charsPerKey + (1 - share) * BASE_MODS.replyCharsPerKey)
const typedKeysPerSec = (TYPIST_WPM * 5) / 60
const typedChars = typedKeysPerSec / (share * promptK + (1 - share) * replyK)

console.log(`average player, ${seeds} seeds x ${days} days: ${promptKeys} keys mashed into prompts, ${replyKeys} into replies (${(share * 100).toFixed(0)}% prompts)`)
console.log(`mashing took ${(mashSec / 60).toFixed(1)} of ${(playSec / 60).toFixed(1)} minutes played (${((mashSec / playSec) * 100).toFixed(1)}%)`)
console.log(`base characters per mashed key: ${(mashChars(1)).toFixed(2)}; at ${MASH_KEYS_PER_SEC} keys a second, ${mashChars(MASH_KEYS_PER_SEC).toFixed(1)} characters a second`)
console.log(`type mode keys per character: prompts ${promptK.toFixed(3)}, replies ${replyK.toFixed(3)}, weighted ${(share * promptK + (1 - share) * replyK).toFixed(3)}`)
console.log(`a typist at ${TYPIST_WPM} wpm: ${typedKeysPerSec.toFixed(2)} keys, ${typedChars.toFixed(2)} characters a second`)
const ratio = typedChars / mashChars(MASH_KEYS_PER_SEC)
const mashShare = mashSec / playSec
console.log(`typing ratio: ${ratio.toFixed(4)} (pace.ts says ${typedOverMashed().toFixed(4)}); a mashed second of typing takes ${(1 / ratio).toFixed(2)} typed seconds`)
console.log(`time scale: ${(1 / (1 - mashShare + mashShare / ratio)).toFixed(4)} (pace.ts says ${typeTimeScale().toFixed(4)}, from MASH_TIME_SHARE ${MASH_TIME_SHARE}); a typed day runs ${(1 - mashShare + mashShare / ratio).toFixed(2)} times as long`)
