// The days after his game is out (sim/afterwards.ts), played by script: what interest, fans, money and the shop do on each, and every word that was written on
// them which speaks of making something. A run is played from its first day until it is published, and then so many days on.
//   npx tsx scripts/balance/streamer-after.ts [seed] [profile] [days] [how]
// how: day (a day as people have one: the finished game, the machine, Deadwatch, the reviews), play (nothing but the finished game), watch (it drives itself, and he
// says nothing), slots (nothing but the machine), chair (he talks to Claude all day). `words` behind that prints every line of chat, mail and the shop.
import { MAIL_BY_ID } from '../../src/streamer/content/mail'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import type { Leisure } from '../../src/streamer/sim/leisure'
import { dayAverages } from '../../src/streamer/sim/systems/audience'
import type { GameState } from '../../src/streamer/sim/types'

const [seedArg = '1', profile = 'average', daysArg = '5', how = 'day', words] = process.argv.slice(2)
const NOBODY: Partial<BotProfile> = { talk: 0, answers: 0, react: 0, shouts: 0, grin: false, spin: 0, deadwatch: null, mail: undefined, leisure: [] }
const all = (on: Leisure[number][0]): Partial<BotProfile> => ({ leisure: [[on, 1e4]] })
const HOW: Record<string, Partial<BotProfile>> = { day: {}, play: all('roblox'), slots: all('gacha'), chair: all('term:1'), watch: NOBODY }
/** What nobody says any more. Wider than the rule itself (sim/systems/chat/needs.ts ofMaking): what it finds is to be read. */
const MAKING = /\b(claude|cod(e|ing)|prompt\w*|bugs?|terminals?|tokens?|vibe\w*|build(s|ing)?|built|playtest\w*|publish\w*|ship(s|ped|ping)?|test(s|ed|ing)?|roblox|agents?|release\w*|beta|fix(ed|es)?|features?|update\w*|dev|slop|sonnet|opus|fable|codex)\b/i

const own: BotProfile = PROFILES[profile as keyof typeof PROFILES]
const bot = makeBot(own, Number(seedArg))
const s = createGame(Number(seedArg))
const began = Date.now()
while (s.clock.phase !== 'won' && s.clock.day < 60) playDay(s, bot)
if (s.clock.phase !== 'won') throw new Error('it never published')
const score = JSON.stringify(s.clock.score)
console.log(`seed ${seedArg}, ${profile}, ${how}: published on day ${s.clock.score!.day}, ${Math.round(s.audience.fans).toLocaleString()} fans, $${Math.round(s.money.balance).toLocaleString()} (${((Date.now() - began) / 1000).toFixed(0)} s)`)

const said: [day: number, where: string, text: string][] = []
let seen = 0
const last: Record<string, string> = {}
function listen(s: GameState): void {
  for (const l of s.chat.log) {
    if (l.id <= seen) continue
    seen = l.id
    said.push([s.clock.day, 'chat', l.kind === 'msg' ? (l.re ? `[${l.re}] ${l.text}` : l.text) : l.kind === 'alert' ? `${l.text} ${l.message}` : l.text])
  }
  for (const [where, text] of [['guest', s.guests.visit?.open?.line], ['happening', s.happening.on?.says?.text]] as const) if (text && last[where] !== text) {
    last[where] = text
    said.push([s.clock.day, where, text])
  }
}
dispatch(s, { type: 'clock/goOn' })
const after = makeBot({ ...own, ...HOW[how]! }, Number(seedArg) + 1)
console.log('day  ended interest viewers   fans      earned   of it sold    copies  reviews wrote  playing  money')
for (let i = 0; i < Number(daysArg); i++) {
  const before = s.money.earned
  playDay(s, after, listen)
  const { interest, viewers } = dayAverages(s.audience.today)
  const n = (x: number, w: number): string => Math.round(x).toLocaleString().padStart(w)
  console.log(`${String(s.clock.day).padStart(3)}  ${s.clock.endedBy!.padEnd(5)} ${interest.toFixed(0).padStart(5)} ${n(viewers, 11)} ${n(s.audience.fans, 9)} ${n(s.money.earned - before, 10)} ${n(s.shop.today.earned, 11)} ${n(s.shop.today.copies, 9)} ${n(s.shop.today.reviews, 7)} ${n(s.shop.today.wrote, 5)} ${n(s.shop.playing, 9)} ${n(s.money.balance, 11)}`)
  for (const m of s.inbox.mail) if (m.day === s.clock.day) said.push([s.clock.day, 'mail', `${MAIL_BY_ID[m.def]!.id}: ${MAIL_BY_ID[m.def]!.subject} | ${MAIL_BY_ID[m.def]!.body}`])
}
if (JSON.stringify(s.clock.score) !== score) console.log('THE SCORE HAS CHANGED')
if (words) for (const [day, where, text] of said) console.log(`${day}\t${where}\t${text}`)
const found = said.filter((x) => MAKING.test(x[2]))
console.log(`\n${said.length} lines, ${new Set(said.map((x) => x[2])).size} different; of making something: ${found.length}`)
for (const [day, where, text] of found.slice(0, 60)) console.log(`  ${day} ${where}: ${text}`)
