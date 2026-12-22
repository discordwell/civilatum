// Streamer Mode's simulated chat as data: what xQc's viewers type, keyed by what is in the stream box and by how
// interested chat is, plus the bursts, asks, handles, rainbow viewers, alerts, the reactions to moments, agents and
// named bugs, and what xQc says from the Say box. Written by write-chat (2026-12-14) in .drafts/streamer/content/,
// curated here by build-chat-w2: ids are the builds module's, every rainbow name follows the owner's naming rule
// (SPEC section 6), the alerts are our own words (SPEC section 10), and the Say box's lines are new.
//
// How it was written:
// - The shape follows research/chat.md's measurement of his Twitch chat (Dec 13-14, 380,229 messages): 46% of messages
//   are one word or emote, the median is 9 characters, 28% are all capitals. 4.9% name
//   the channel and 4% ask something.
// - The words are his chat's words: emote names (LOL, LO, FASTER, OOOO, Cinema, Aware, NAHH ...) are plain words here,
//   as they read to a viewer without the extension. The view draws them as text, never as the real emote images.
// - Every line is made up unless its comment says "verbatim" and names its source. Verbatim chat lines come from
//   research/chat.md, which read them in the public logs at logs.ivr.fi with every username removed.
// - Handles are made up. No real viewer, streamer or other real person is named. The only real people are xQc and the
//   guests (SPEC section 12), and chat says only friendly things about the guests.
// - (user, 2026-12-15) Lauren is Potoooooooo ("after the famous horse"). A real chat line that named her by her real
//   handle names the guest who came instead (GUEST_EVENT_CHAT), and its comment says "adapted".
// - Nothing from research/prompts.md section 12's "do not use" list appears.
// - Placeholders the sim fills: {name} a handle, {months}, {count}, {amount} in dollars, {day}, {crowd} the viewers.
// - The channel's name is a token, which the sim keeps as text and only a view fills (identity/channel.ts): {ch} is what
//   chat calls the channel in lowercase, {Ch} as written, {CH} in capitals, {chtag} the name as a handle, {chemote} its
//   emote prefix. (user, 2026-12-21) "I'd like you to choose your channel name at the beginning ... Your fans will
//   mostly refer to you by that name". With the name xQc each line reads as it was written; a real line keeps its
//   words, and only the channel's name in it is the token.
// - Pure data: no imports but types, so the sim may read it (sim/purity.test.ts).
import type { BugId, BuildId } from '../builds/types'

// ---------------------------------------------------------------------------------------------------------------------
// Types

/**
 * Chat's mood, read from interest. The bands are stream.md section 7's: under 25 chat is leaving, 25 to 50 bored,
 * 50 to 75 fine, above 75 hyped.
 */
export type Mood = 'hyped' | 'fine' | 'bored' | 'leaving'


/** Lines for each mood. Every mood must have lines, so the sim never draws from an empty pool. */
export type ByMood = Readonly<Record<Mood, readonly string[]>>

/**
 * What fills the stream box, at the grain chat reacts to. These refine look.md's `Source` (from `onAir(desk)`):
 * - 'empty': nothing but the facecam; the box says "This is streaming."
 * - 'justChatting': the facecam fills the box, or the chat window is on stream ('chat').
 * - 'code': the terminals ('terminal').
 * - 'gacha', 'gachaIdle', 'gachaAuto': Gacha Gamblor dropping by hand, sitting with no drops for a few seconds, or
 *   spinning on the auto-spin upgrade.
 * - 'deadwatchGood', 'deadwatchBad', 'deadwatchIdle', 'deadwatchAutopilot': Deadwatch played well (perf about 0.5 and
 *   up), played badly, left idle on stream, or sprayed on autopilot (stream.md section 11).
 * - 'deadwatchUp': Deadwatch on stream and not a shot fired yet.
 * - 'gameIdle': the Roblox window on stream with no playtest running. A playtest uses PLAYTEST_CHAT instead.
 * - 'inbox': the inbox ('other').
 * - 'clutter': any other 'other': the harness board, settings, or a window too small to watch.
 */
export type Scene =
  | 'empty'
  | 'justChatting'
  | 'code'
  | 'gacha'
  | 'gachaIdle'
  | 'gachaAuto'
  | 'deadwatchUp'
  | 'deadwatchGood'
  | 'deadwatchBad'
  | 'deadwatchIdle'
  | 'deadwatchAutopilot'
  | 'gameIdle'
  | 'inbox'
  | 'clutter'

/** A one-off thing chat saw. `warm` is drawn while chat is hyped or fine, `cold` while it is bored or leaving. */
export interface MomentChat {
  readonly warm: readonly string[]
  readonly cold: readonly string[]
}

/** The stream's own moments (stream.md sections 6, 10, 11, 12 and 14). */
export type StreamMoment =
  | 'gachaSmallWin' // an Epic lands
  | 'gachaBigWin' // a Legendary lands
  | 'gachaJackpot'
  | 'gachaSmallLoss' // a run of Commons
  | 'gachaBigLoss' // a big bet gone, or the money with it
  | 'gachaNearMiss' // a ball grazes the Jackpot slot
  | 'gachaBetUp'
  | 'deadwatchHeadshot'
  | 'deadwatchMultikill'
  | 'deadwatchDeath'
  | 'deadwatchVictory'
  | 'deadwatchDefeat'
  | 'reacted' // he reacted to a moment in its window
  | 'reactionMissed' // a size 3+ moment went by with no reaction
  | 'twoTrackFull' // talking while typing reached full combo
  | 'comeback' // interest climbed 30 in 30 s from under 25
  | 'fastMode' // fast mode switched on
  | 'broke' // money hit $0
  | 'adRead'
  | 'sketchySponsor'

/** The agents' moments (harness.md sections 11 and 13). */
export type AgentMoment =
  | 'wrongTurn'
  | 'steered' // a wrong turn shouted down in time
  | 'scopeBlowUp'
  | 'judgeSendsBack'
  | 'explosion'
  | 'sideQuest'
  | 'mergeConflict'
  | 'slam' // a prompt on top of a prompt
  | 'fixDidNotHold'
  | 'outOfMoney'
  | 'workersOnBreak'
  | 'escapeMyOwner'
  | 'strike'
  | 'apology'
  | 'firstSwarm'
  | 'firstConductor'
  | 'firstMegacook'
  | 'megacookWinner'
  | 'modelsArgue'
  | 'burnRecord'
  | 'receipt'
  | 'tierUp'


/** Chat while a build is playtested on stream: by mood, plus its first look and reaching its goal. */
export interface BuildChat extends ByMood {
  readonly firstLook: readonly string[]
  readonly goal: readonly string[]
}

/** Playtest moments that are not one bug (builds.md section 4.4, harness.md section 12). */
export type PlaytestMoment =
  | 'reportedAloud' // a bug reported by voice within 3 s
  | 'reportedKey' // reported by B or a click
  | 'falseReport' // reported when nothing was wrong
  | 'stillBroken' // a known bug shows again
  | 'itsBack' // a fixed bug came back
  | 'cleanFire' // a clean try of a well-polished feature
  | 'cleanSlop' // a clean try of a poorly polished one
  | 'trick'
  | 'crash'
  | 'nearMiss'
  | 'stamp'
  | 'published'

/** What sets off a burst: a wave of chatters posting the same token within seconds. */
export type BurstCue =
  | 'streamStart'
  | 'bored'
  | 'leaving'
  | 'deadAir' // he has said nothing for a while and chat asks harder (SILENCE_CHAT)
  | 'slowAgents' // the terminals are on stream and nothing is landing
  | 'swarm' // a swarm or conductor starts on stream
  | 'fastMode'
  | 'burnRecord'
  | 'explosion'
  | 'workersOnBreak'
  | 'escapeMyOwner'
  | 'heckler' // chat's advice turned up in a prompt
  | 'gachaIdle'
  | 'betUp'
  | 'bigWin'
  | 'jackpot'
  | 'nearMiss'
  | 'bigLoss'
  | 'multikill'
  | 'death'
  | 'deadwatchBack' // the hands are on Deadwatch again after a good while
  | 'autopilot'
  | 'gag' // a bug showed in a playtest
  | 'itsBack'
  | 'firstLook'
  | 'tierUp'
  | 'published'
  | 'twoTrack'
  | 'shoutout'
  | 'rainbowIgnored'
  | 'giftBomb'
  | 'raid'
  | 'hypeTrain'
  | 'scam'
  | 'guestsArrive'
  | 'guestsLeave'
  | 'streamEnd'

/**
 * A burst. Each message in it is one of `tokens`, said `repeat` times in a row with spaces between (research/chat.md:
 * 3.4% of messages are one phrase repeated, like "FASTER SWARM IT FASTER SWARM IT ...").
 */
export interface Burst {
  readonly id: string
  readonly tokens: readonly string[]
  readonly repeat: readonly [min: number, max: number]
  readonly cues: readonly BurstCue[]
}

/** What a demand wants on stream, or 'bet' to raise the bet, or 'anything' for an empty box (stream.md section 7). */
export type AskWants = 'gacha' | 'bet' | 'deadwatch' | 'game' | 'code' | 'cam' | 'anything'

/**
 * When an ask can come up: while that is on stream ('game' is the Roblox window), 'money' while spending shows (fast
 * mode, the burn meter, a big bet), or 'any' time.
 */
export type AskAbout = 'empty' | 'gacha' | 'deadwatch' | 'code' | 'game' | 'money' | 'any'

/**
 * An ask: a highlighted message aimed at xQc with a 15 s clock (stream.md section 7).
 * - Speech answers it by the asker's name or any of `keywords`.
 * - Keys answer it by picking one of `replies`, the lines xQc says. `replies[wrong]` misreads the ask.
 * - A demand is met by putting `wants` on at least half the box (or raising the bet); its replies talk his way out.
 */
export interface AskDef {
  readonly id: string
  readonly kind: 'question' | 'demand'
  readonly about: AskAbout
  readonly text: string
  readonly keywords: readonly string[]
  readonly wants?: AskWants
  readonly replies: readonly [string, string, string]
  readonly wrong: 0 | 1 | 2
}

export type AskOutcome = 'answered' | 'misread' | 'missed' | 'demandMet' | 'talkedOut'

/**
 * A viewer whose name is painted in an animated rainbow (stream.md section 7). `name` is the handle as chat shows it;
 * `say` is how the streamer reads it aloud, as spaced words, with any digits or underscore left out (SPEC section 6).
 * `pasta` is the copypasta they start when a shout-out draws that outcome.
 */
export interface RainbowViewer {
  readonly id: string
  readonly name: string
  readonly say: string
  readonly arrive: readonly string[]
  readonly shouted: readonly string[]
  readonly ignored: readonly string[]
  readonly chatShouted: readonly string[]
  readonly chatIgnored: readonly string[]
  readonly pasta: string
}

/** What a shout-out to a rainbow viewer draws (stream.md section 7), plus the rainbow name's arrival and loss. */
export type ShoutOutcome = 'giftSubs' | 'donation' | 'raid' | 'hypeTrain' | 'copypasta'
export type RainbowBeat = 'arrives' | 'shouted' | 'ignored'

/** The channel bot's alerts. */
export type SubKind = 'prime' | 'primeRenew' | 'sub' | 'resub' | 'gift' | 'giftBomb' | 'watchStreak'

/** Every alert row chat shows: the subs money, a donation, and what a shout-out draws. */
export type AlertKind = SubKind | 'donation' | 'giftSubs' | 'raid' | 'hypeTrain'

/** A donation's size class; the sim sets the amount (economy.md: mean $50). */
export type DonationSize = 'small' | 'medium' | 'big' | 'huge'

/** A donation read aloud by text-to-speech, with chat's reaction to it. */
export interface Donation {
  readonly id: string
  readonly size: DonationSize
  readonly about: AskAbout
  readonly tts: string
  readonly chat: readonly string[]
}

export type MoneyBeat = 'sub' | 'resub' | 'giftSmall' | 'giftBomb' | 'donation' | 'bigDonation' | 'tts'

/** A guest's event, as chat sees it (stream.md section 13). The guests' own lines are not here. */
export type GuestBeat = 'arrive' | 'visit' | 'answered' | 'missed' | 'leave'

export type SessionBeat = 'opening' | 'closing' | 'deadStream'

/**
 * What a line needs to be true: the state the sim must be in for chat to say it (sim/systems/chat/needs.ts).
 * - waits: Claude waits on the player: a job stopped at an Allow card or a wrong turn, or a terminal idle with nothing
 *   running and the money to start a job.
 * - biggerBet: a bet bigger than the one on the machine can be chosen.
 * - swarm: the Swarm card is bought.
 * - ball: the money pays a ball at the machine's bet.
 * - car: the build has a car (CAR GAME and up).
 * - publish: the Publish key works now (10,000 points and every feature stamped), or the game is out.
 * - left: no game on stream is paused while the hands make a short trip (audience pausedGame): the game is left.
 * - fast: fast mode is on.
 * - gachaDown: Gacha Gamblor holds less of the stream than chat's "PUT THE GACHA UP" asks for (CHAT.demandShare).
 * - judge, tester: that card is bought.
 * - cubicles: The Cubicles is bought (the shop's workers8).
 */
export type LineNeed =
  | 'waits'
  | 'biggerBet'
  | 'swarm'
  | 'ball'
  | 'car'
  | 'publish'
  | 'left'
  | 'fast'
  | 'gachaDown'
  | 'judge'
  | 'tester'
  | 'cubicles'

/**
 * Lines chat says only while what they claim or ask holds, keyed by the line's exact text wherever it appears (the
 * scene pools, a burst's tokens, an ask's text, a donation's message read aloud); a line with two needs lists both.
 * Every other line can be said any time. Regression (play-first10 D11, play3-first): "CLAUDE IS WAITING ON U" and
 * "IT'S WAITING FOR U LOL" were drawn whenever chat was bored at the code, while claude 1 read Working; to a new player
 * they read as a cue that he was holding up the build.
 */
export const LINE_NEEDS: Readonly<Record<string, LineNeed | readonly LineNeed[]>> = {
  "IT'S WAITING FOR U LOL": 'waits',
  'CLAUDE IS WAITING ON U': 'waits',
  // Chat demands only what the player can do (play-first10 D8, play3-first: "MAX BET", "raise the bet" and "SWARM IT"
  // from day 1, with no bigger bet open and no Swarm bought). A demand for what is not bought yet is not made.
  'BIG BET': 'biggerBet',
  '@{ch} BIG BET': 'biggerBet',
  'MAX BET': 'biggerBet',
  'why not bet bigger': 'biggerBet',
  'raise the bet': 'biggerBet',
  'bet more or leave': 'biggerBet',
  'small bets Aware': 'biggerBet',
  '@{ch} raise it': 'biggerBet',
  // Regression (verify-busy-w3l-r2): the big donation's message was read aloud at $20 with no bigger bet open, beside
  // the player's own "LITTLE BET, NOTHING CRAZY" (39-166 times in four natural runs of a profile).
  'big bet. one ball. I want to see it.': 'biggerBet',
  'SWARM IT': 'swarm',
  '@{ch} SWARM IT': 'swarm',
  'JARVIS SWARM IT': 'swarm',
  'FASTER SWARM IT': 'swarm',
  'swarm every prompt': 'swarm',
  'FASTER ZERG IT': 'swarm',
  'ZERG IT': 'swarm',
  'FASTER SPAWN SWARMS INSIDE THE SWARMS': 'swarm',
  // Lines that say he swarms (verify-busy-w3l-r1: 18-27 a stream at the code with no Swarm bought).
  SWARM: 'swarm',
  SWARMING: 'swarm',
  'u swarmed every prompt lol': 'swarm',
  'FASTER STOP SWARMING': 'swarm',
  // Messages read aloud about a card or an upgrade the player may not own yet (verify-busy-w3l-r2): said once he does.
  'for the swarm. send them to war.': 'swarm',
  'promote the judge': 'judge',
  'tell the judge im proud of him': 'judge',
  'this one is for the tester card. give it a raise.': 'tester',
  'for the sweatshop. fill every cubicle.': 'cubicles',
  SPIN: 'ball',
  '@{ch} SPIN': 'ball',
  'SPIN IT': 'ball',
  'spin it FASTER': 'ball',
  'he forgot to spin': ['ball', 'left'],
  'one more': 'ball',
  '@{ch} one more': 'ball',
  'one more spin trust': 'ball',
  'play gacha while it cooks': 'ball',
  // Regression (verify-busy-w3l-r1): broke at the machine, with the line under the needle saying "No money for a ball",
  // chat said "GAMBA" 77-101 times in 160 s. GAMBA asks for a spin wherever chat says it.
  GAMBA: 'ball',
  'GAMBA GAMBA GAMBA': 'ball',
  'GAMBA??': 'ball',
  'DROP ONE': 'ball',
  'press the button': 'ball',
  'drop a ball buddy': 'ball',
  'press it yourself': 'ball',
  '@{ch} click it yourself': 'ball',
  // A donation's message read aloud asks the same (fix-busy-w3l-r2, the class of verify-busy-w3l-r2's big bet).
  'one more spin. trust me.': 'ball',
  'this is my lunch money. spin.': 'ball',
  'jackpot or bust. no pressure.': 'ball',
  'SHOW THE CARS': 'car',
  'show us driving': 'car',
  // At the Baseplate there are no wheels to fix (fix-busy-w3l-r2).
  'I work in QA. I see the wheels. I feel the wheels. fix the wheels.': 'car',
  // Regression (verify-busy-w3l-r2): "turn off fast mode" was read aloud while fast mode was off, the default (41-1,336
  // times in four natural runs of a profile). Chat's real line on fast mode going on asks the same.
  'turn off fast mode. love, your accountant': 'fast',
  'DISABLE FAST MODE {CH}': 'fast',
  // Regression (verify-busy-w3l-r2): "put the gacha back up" was read aloud beside the machine on air.
  'put the gacha back up, I am begging': 'gachaDown',
  // Regression (verify-busy-w3l-r1): at Last Exit 1.0 with 10,000 points and features still unstamped, chat said
  // "PUBLISH", "SHIP IT", "just publish it" and "publish or im out" 72-97 times a stream while the Publish key refused
  // with "N features still need a clean playtest"; a natural run sits there for a day (keys, seeds 3701-3702).
  'PUBLISH IT': 'publish',
  PUBLISH: 'publish',
  'SHIP IT': 'publish',
  '@{ch} ship it': 'publish',
  'just publish it': 'publish',
  'publish or im out': 'publish',
  'ship it now': 'publish',
  'ship it': 'publish',
  'ship the game. that is the whole message. ship it.': 'publish',
  // Lines that call a game on stream idle or abandoned are not said while it is only paused by a short trip of the
  // hands (verify-busy-w3l-r1: "idle slot machine", "the balls are on strike" through a 12 s prompt over a machine
  // spun by hand). Chat's lines for a still game that are true of a pause stay ("SPIN", "its just sitting there", "he
  // is typing in the other window LOL").
  'idle slot machine Cinema': 'left',
  'the balls are on strike': 'left',
  'not even gambling Aware': 'left',
  'idle gacha stream LOL': 'left',
  'idle shooter Cinema': 'left',
  'he left the shooter on and left Aware': 'left',
  'AFK stream im out': 'left',
}

// ---------------------------------------------------------------------------------------------------------------------
// What chat says about what is on stream, by mood. Shown at about 1 + viewers/8000 lines a second (stream.md 7).

export const SCENE_CHAT: Readonly<Record<Scene, ByMood>> = {
  empty: {
    hyped: [
      'OOOO',
      'PaceMan ITS TIME', // verbatim: chat.md, most repeated multi-word messages, Dec 7 (x37)
      'what are we doing today',
      'PUT SOMETHING UP',
      'waga',
      'he is setting up mhm',
      'LETS GO',
      'the box is the content Cinema',
      'show us something',
      'PaceMan',
      'BAND',
      '@{ch} screen??',
      'clauding',
      '??',
      '{chemote}L',
    ],
    fine: [
      'black screen??',
      'chat is it just a box',
      'HUH',
      '???',
      'is my stream frozen',
      'bro forgot to share screen',
      'PUT THE GACHA UP',
      '"This is streaming." OMEGALUL',
      'what are we watching',
      '@{ch} screen',
      'box',
      'modCheck',
      'Concerned',
      '@{ch} u are live',
      'Wokege',
      'FASTER',
    ],
    bored: [
      '??',
      'FASTER',
      'black screen',
      'dead stream',
      'Wokege',
      'we are watching a box',
      'zzz',
      'bro is streaming his wallpaper',
      'is he even here',
      'turn on the screen buddy',
      'Bedge',
      'modCheck',
      '@{ch} hello??',
    ],
    leaving: [
      'o7',
      'dead stream',
      'im out',
      'unwatchable',
      '?',
      'a whole minute of nothing Aware',
      'clicking off',
      'LOL',
      'Aware',
      'Bedge',
    ],
  },

  justChatting: {
    hyped: [
      '{chemote}L',
      'WW',
      'LOL',
      'LO',
      'yap session OOOO',
      'Cinema',
      'he is so back',
      'peak just chatting',
      'talk about the swarm again',
      'OOOO',
      'hesRight',
      'BAND',
      'dancin',
      '@{ch} LOL',
    ],
    fine: [
      'mhm',
      'hesRight',
      'waga',
      'aga',
      'hi chat aga',
      'sez u',
      'true',
      'Classic',
      'he yapping',
      'real',
      'what is he talking about',
      'LO',
      'Clueless',
      '@{ch} true',
    ],
    bored: [
      'bro just talking in fucking circles', // verbatim: chat.md, log 12-10 04:08:07
      '10 page speech no shoutout', // verbatim: chat.md, log 12-11 03:19:48
      'FASTER',
      'yap',
      'when are we coding',
      'play something',
      'Wokege',
      'mhm sure',
      'podcast',
      'zzz',
      'Bedge',
      '@{ch} play something',
    ],
    leaving: [
      'o7',
      'podcast stream',
      'Bedge',
      'im going to bed',
      'bro forgot he has a game',
      'clicking off',
      'zzz',
      'Aware',
      'sadE',
    ],
  },

  code: {
    hyped: [
      'clauding',
      'JARVIS SWARM IT', // verbatim: chat.md, log 12-09 01:42:12 (x106)
      'FASTER SWARM IT', // verbatim: chat.md, log 12-10 04:11:14 (x1,343)
      'SWARM IT',
      'SWARMING',
      'OOOO',
      'Let the clanker cook', // verbatim: chat.md, log 12-12 01:04:34
      'LETHIMCOOK',
      'MEGA COOKING',
      'this is peak content', // verbatim: chat.md, log 12-11 23:30:12 (x4)
      'clauding juice me up', // verbatim: chat.md, log 12-12 06:28:41
      'look at them go',
      'AURA',
      'its cooking',
      'SWARM',
      'JARVIS',
      'BAND',
      'clanker',
      '@{ch} SWARM IT',
      'This is peak fucking content', // verbatim: research/chat.md, log 12-12 05:28:51
      'CEO POV', // verbatim: research/prompts.md section 6 (chat on his screen)
      'AI COMPANY CEO', // verbatim: research/prompts.md section 6 (chat on his screen)
      'Cinema',
      'NAHH',
      'W',
      'EZ',
    ],
    fine: [
      'clauding',
      'mhm',
      'make no mistakes',
      'tell claude to make no mistakes @{ch}', // verbatim: chat.md, log 12-10 02:08:40
      'what is it doing',
      'how many agents is that',
      'the guys are working',
      'he cant read it LOL',
      'u swarmed every prompt lol', // verbatim: chat.md, log 12-11 05:47:58
      'how many prompts deep are we', // verbatim: research/timeline.md, chat on his screen
      'HECKLER',
      'read the code chat',
      'Nerd',
      'grek',
      'HUH',
      'Clueless',
      '@{ch} what is it doing',
      'is it done?',
      'context is the bottleneck did u just realise', // verbatim: research/prompts.md section 6 (chat on his screen)
      'swarm every prompt', // verbatim: research/prompts.md section 6 (chat on his screen)
      'add cutscene to admin panel', // verbatim: research/prompts.md section 6 (chat on his screen)
      'Pointless',
      'Aware',
      'JARVIS',
      'LO',
      'hesRight',
      '???',
      'Classic',
    ],
    bored: [
      'FASTER',
      'OMEGALUL is he writing a book', // verbatim: chat.md, log 12-10 04:07:55
      "IT'S WAITING FOR U LOL", // verbatim: chat.md, log 12-09 03:18:51 (x3)
      'CLAUDE IS WAITING ON U', // verbatim: chat.md, log 12-11 04:58:08
      'Pointless im tired boss', // verbatim: chat.md, log 12-10 02:16:07 (x61)
      'NO CHANCE BRO, ITS NOT REALLY STREAM CONTENT', // verbatim: chat.md, log 12-09 00:55:52
      'this is so boring', // verbatim: chat.md, log 12-11 02:57:09 (x3)
      'FASTER NO SLEEP CLANKER', // verbatim: chat.md, log 12-10 05:40:46
      'play gacha while it cooks',
      'code again Wokege',
      'zzz',
      'scrolling text simulator',
      'wake me up when the car drives',
      'Pointless',
      'Wokege',
      'Bedge',
      '@{ch} FASTER',
      'is it done yet?',
      'SLOW AF', // verbatim: research/prompts.md section 6 (chat on his screen)
      'ResidentSleeper',
      'boring',
      'snooze',
      '??',
      'Aware',
      'HUH',
      'waiting',
      'GAMBA',
    ],
    leaving: [
      'o7',
      'leave it and go do something else now', // verbatim: chat.md, log 12-09 01:35:05 (x2)
      '@{ch} this game isnt worth it, its just too boring', // verbatim: chat.md, log 12-14 01:55:27 (x3)
      'im out',
      'unwatchable',
      'ResidentSleeper',
      'see you at release',
      'he is gone forever Aware',
      'clicking off',
      'Aware',
      'Bedge',
      'zzz',
    ],
  },

  gacha: {
    hyped: [
      'GAMBA',
      'GAMBA GAMBA GAMBA',
      'OOOO',
      'MAXWIN',
      'one more',
      'SPIN IT',
      'BIG BET',
      'he cant stop LOL',
      'gacha gamblor never misses',
      'BAND',
      'SOYSCREAM',
      'LETS GO',
      'PepeLaugh',
      'MONKA',
      '@{ch} BIG BET',
    ],
    fine: [
      'GAMBA',
      'one more spin trust',
      'mhm',
      'rare again',
      'the pegs are rigged',
      'odds??',
      'he loves this machine LOL',
      'Clueless',
      'aim for the middle',
      'steady mhm',
      'LO',
      'PepeLaugh',
      'Copege',
      'MAXWIN',
      '@{ch} one more',
    ],
    bored: [
      'raise the bet',
      'common common common',
      'bet more or leave',
      'FASTER',
      'its always common',
      'gacha again HUH',
      'ok but the game?',
      'Wokege',
      'small bets Aware',
      'zzz',
      'GAMBA',
      '@{ch} raise it',
      '??',
      'Copege',
      'SAJ',
    ],
    leaving: [
      'o7',
      'just gambling Aware',
      'commons all day',
      'im out',
      'he forgot the game exists',
      'clicking off',
      'Aware',
      'sadE',
    ],
  },

  gachaIdle: {
    hyped: ['SPIN', '??', 'press the button', 'spin it FASTER', 'GAMBA??', 'DROP ONE', 'GAMBA'],
    fine: [
      'SPIN',
      'he forgot to spin',
      'drop a ball buddy',
      'its just sitting there',
      'HUH',
      '@{ch} SPIN',
      'GAMBA',
    ],
    bored: ['SPIN', 'FASTER', 'GAMBA', 'idle slot machine Cinema', 'Wokege', 'the balls are on strike'],
    leaving: ['o7', 'not even gambling Aware', 'idle gacha stream LOL', 'im out', 'sadE'],
  },

  gachaAuto: {
    hyped: [
      'claude is spinning for him LOL',
      'AUTO GAMBA',
      'OOOO',
      'GAMBA',
      'clauding GAMBA',
      'he automated gambling Aware',
      'MAXWIN',
      'LO',
    ],
    fine: [
      "he's not even clicking", // stream.md section 10's chat line
      'auto spin andy',
      'mhm',
      'hands free',
      'the clanker gambles now',
      'GAMBA',
      'Clueless',
    ],
    bored: [
      "he's not even clicking",
      'press it yourself',
      'bot is playing for him',
      'FASTER',
      'Wokege',
      'Aware',
      '@{ch} click it yourself',
    ],
    leaving: ['o7', 'even the gambling is AI now', 'clanker stream', 'im out'],
  },

  deadwatchGood: {
    hyped: [
      'EZ Clap',
      'OOOO',
      'HEADSHOT',
      'WW',
      'aim is insane',
      'he still has it',
      'former pro btw',
      'AURA',
      'EZ',
      'clean',
      'DIFF',
      'BAND',
      '@{ch} EZ',
      'he is cracked',
      'how is he hitting these',
      'clip that',
      'peak content',
      'back to his roots',
      'they keep coming and he keeps clicking',
      'the dead should be scared of HIM',
    ],
    fine: [
      'EZ',
      'nice',
      'mhm',
      'W aim',
      'talk to chat while you shoot buddy',
      'he locked in',
      'what rank is this',
      'not bad',
      'Classic',
      'W',
      'AURA',
      'ok he can aim',
      'warming up',
      'headshots only',
    ],
    bored: ['ok and', 'shooter again', 'is the game done yet', 'FASTER', 'mid', 'Wokege', 'zzz', '@{ch} play the game'],
    leaving: ['o7', 'aim cant save this', 'nice shot still leaving', 'im out', 'Aware'],
  },

  deadwatchBad: {
    hyped: [
      'LOL',
      'LO',
      'OMEGALUL',
      'aim is cooked LO',
      'he cant hit anything',
      'NAHH',
      'Classic',
      'reload buddy',
      'LOL LOL LOL',
      'PepeLaugh',
    ],
    fine: [
      'LOL',
      'watch ur back',
      'he forgot to reload',
      'skill issue',
      'behind you',
      'aim assist where',
      'LO',
      'HUH',
      'Concerned',
      '@{ch} reload',
    ],
    bored: ['aim is cooked', 'uninstall', 'FASTER', 'Wokege', 'painful', 'retired', 'sadE', 'LO'],
    leaving: ['o7', 'unwatchable aim', 'im out', 'retired fr', 'Aware'],
  },

  deadwatchUp: {
    hyped: ['HUH', 'wait', 'modCheck', 'PaceMan', 'here we go', 'go go go', 'shoot something', 'any second now', '{chemote}L'],
    fine: [
      'HUH',
      '??',
      'wait',
      'modCheck',
      'PaceMan',
      'mhm',
      'Clueless',
      'well go on',
      'shoot something',
      'left click buddy',
      'any day now',
      'is he playing or',
      'the gun works you know',
      'is the mouse plugged in',
      'he is reading the controls',
      'tutorial stream',
      'any key buddy',
      '3 2 1',
    ],
    bored: ['shoot something', 'modCheck', 'FASTER', 'any day now', 'left click buddy', 'Wokege', 'zzz', 'loading screen stream'],
    leaving: ['o7', 'modCheck', 'Aware', 'im out', 'Bedge', 'he forgot which button shoots'],
  },
  deadwatchIdle: {
    hyped: ['AFK?', '??', 'he is typing in the other window LOL', 'he left deadwatch running', 'HELLO'],
    fine: ['AFK?', 'wake up', 'hes not even playing', 'they are eating u', 'hello??', '??', '@{ch} AFK?'],
    bored: [
      "he's AFK", // stream.md section 17's chat line
      'AFK',
      'Wokege',
      'idle shooter Cinema',
      'FASTER',
      'ADHD',
    ],
    leaving: [
      'unwatchable', // stream.md section 17's chat line
      'o7',
      'AFK stream im out',
      'he left the shooter on and left Aware',
      'Aware',
    ],
  },

  deadwatchAutopilot: {
    hyped: ['is he even aiming', 'spray and pray LOL', 'LOL', 'aimbot when', 'NAHH'],
    fine: ['AFK?', 'wake up', 'hes not looking', 'spraying the ceiling', 'autopilot andy', 'HUH', 'Sus'],
    bored: ['wake up', 'not even trying', 'zzz', 'FASTER', 'npc gameplay', 'Wokege', '@{ch} wake up'],
    leaving: ['o7', 'autopilot stream', 'clicking off', 'bro is an NPC'],
  },

  gameIdle: {
    hyped: [
      'PLAY IT',
      'is that the game OOOO',
      'press play',
      'LETS SEE IT',
      'SHOW THE CARS',
      'PaceMan',
      'OOOO',
      'GOTY',
      'Banger',
    ],
    fine: [
      'play it',
      'show us driving',
      'press play buddy',
      'thats the game?',
      'HUH',
      'mhm',
      '@{ch} play it',
      'Clueless',
    ],
    bored: ['its just a menu', 'play it or close it', 'FASTER', 'loading screen Cinema', 'Wokege'],
    leaving: ['o7', 'he wont play his own game Aware', 'im out', 'not even playing it', 'Aware'],
  },

  inbox: {
    hyped: [
      'READ IT',
      'who emailed',
      'sponsor OOOO',
      'dono??',
      'reading emails live LOL',
      'OPEN IT',
      'Sus',
      'OOOO',
      'Nerd',
    ],
    fine: [
      'why are we watching his inbox', // economy.md's line for email on stream
      'email andy',
      'Nerd',
      'spam',
      'HUH',
      'archive it',
      'unsubscribe LOL',
      '@{ch} read it',
      'Sus',
    ],
    bored: ['FASTER', 'inbox stream Wokege', 'archive all', 'nobody cares about emails', 'zzz'],
    leaving: ['o7', 'he is reading emails on stream Aware', 'clicking off', 'im out', 'Aware'],
  },

  clutter: {
    hyped: ['what am i looking at', 'HUH', 'ADHD', 'so many windows LOL', 'SCHIZO', 'what the fuck is that'],
    fine: [
      'HUH',
      'what is that',
      'ADHD',
      'zoom in',
      'cant see anything',
      'mobile viewers Aware',
      'tiny window',
      'Concerned',
    ],
    bored: [
      'HUH',
      'cant read it',
      'FASTER',
      'clean your screen',
      'what is this window',
      '???',
      '@{ch} zoom in',
      'Concerned',
    ],
    leaving: ['o7', 'unwatchable layout', 'cant see shit im out', 'clicking off'],
  },
}

// ---------------------------------------------------------------------------------------------------------------------
// The stream's moments. A moment opens a 2.5 s reaction window; chat answers it at once (stream.md section 6).

export const STREAM_MOMENT_CHAT: Readonly<Record<StreamMoment, MomentChat>> = {
  gachaSmallWin: {
    warm: ['OOOO', 'EPIC', 'W', 'nice', 'GAMBA', 'we eating', 'purple OOOO', 'EZ'],
    cold: ['finally', 'ok', 'epic. ok.', 'still down', 'mhm'],
  },
  gachaBigWin: {
    warm: [
      'LEGENDARY',
      'OOOO',
      'NAHH',
      'MAXWIN',
      'SOYSCREAM',
      'WW',
      'HE HIT',
      'BAND',
      'GOLD PULL OOOO',
      'CLIP IT',
      'we are so back',
    ],
    cold: ['finally something', 'OOOO', 'ok that was good', 'one legendary wont save this', 'wait what'],
  },
  gachaJackpot: {
    warm: [
      'JACKPOT',
      'OOOO MAXWIN', // verbatim: chat.md, Dec 7 (x32)
      'SOYSCREAM',
      'NAHHHH',
      'HOLY',
      'CLIP IT',
      'BAND BAND BAND',
      'MAXWIN',
      '100X OOOO',
      'HE ACTUALLY HIT IT',
      'thats the token money for a week',
      'holy shit',
    ],
    cold: ['wait what', 'JACKPOT??', 'ok im staying', 'OOOO', 'NAHH'],
  },
  gachaSmallLoss: {
    warm: ['common LOL', 'unlucky', 'next one', 'LO', 'rigged', 'its fine', 'Copege'],
    cold: ['common again', 'Aware', 'every time', 'LOL', 'Classic'],
  },
  gachaBigLoss: {
    warm: [
      'NAHH',
      'Aware',
      'LOL LOL LOL',
      'Degloved',
      'there goes a whole Claude bill',
      'he lost it all',
      'its just money',
      'Copege',
      'chat he is not ok',
    ],
    cold: ['Aware', 'there goes the token money', 'LOL', 'broke stream', 'and for what'],
  },
  gachaNearMiss: {
    warm: [
      'NOOOO',
      'SO CLOSE',
      'NAHH',
      'it touched it',
      'RIGGED',
      'one peg',
      'Degloved',
      'HE WAS SO CLOSE',
      '@{ch} it touched it',
    ],
    cold: ['of course', 'Classic', 'LOL', 'rigged'],
  },
  gachaBetUp: {
    warm: ['BIG BET', 'OOOO', 'GAMBA', 'he is serious now', 'MONKA', 'ALL IN', 'here we go'],
    cold: ['desperate', 'Aware', 'tilt bet LOL', 'MONKA'],
  },
  deadwatchHeadshot: {
    warm: ['HEADSHOT', 'clean', 'OOOO', 'EZ', 'one tap', 'BOOM'],
    cold: ['ok', 'mhm', 'one headshot', 'EZ'],
  },
  deadwatchMultikill: {
    warm: ['OOOO', 'TRIPLE', 'EZ Clap', 'WW', 'former pro btw', 'AURA', 'he still has it', 'NAHH', 'DIFF'],
    cold: ['ok that was clean', 'finally', 'EZ', 'OOOO'],
  },
  deadwatchDeath: {
    warm: ['LOL', 'LO', 'OMEGALUL', 'behind you', 'o7', 'diff', 'they ate him', 'Classic'],
    cold: ['o7', 'Classic', 'Aware', 'LOL'],
  },
  deadwatchVictory: {
    warm: ['HE WON', 'GG', 'DOT!!!', 'GO DOT', 'the HIPS', 'WHO IS THAT LOL', 'thats who we were playing??', 'grandma got MOVES', 'EZ Clap', 'WW'],
    cold: ['he won one', 'gg i guess', 'WHO IS THAT LOL', 'dot carried', 'DOT!!!'],
  },
  deadwatchDefeat: {
    warm: ['HE LOST', 'OMEGALUL', 'YOU LOSE LOL', 'gg go next', 'they took the HAT', 'lost to dead people', 'the game is bullying him', 'NOOOO'],
    cold: ['YOU LOSE', 'of course', 'Classic', 'even the game knows', 'LOL', 'they took her hat'],
  },
  reacted: {
    warm: ['LOL', 'his face LOL', 'CLIP IT', 'Cinema', 'LO', 'he is losing it', 'this guy LOL'],
    cold: ['at least he is awake', 'mhm', 'LOL'],
  },
  reactionMissed: {
    warm: [
      'no reaction??', // stream.md section 6's chat line
      'HUH',
      'he didnt even see it',
      '??',
      'did he miss that',
      '@{ch} did u see that',
    ],
    cold: ['no reaction??', 'he is not even watching', 'Wokege', 'npc', '??'],
  },
  twoTrackFull: {
    warm: [
      'HOW', // stream.md section 14's burst
      'HOW??',
      'NAHH HOW',
      'two brains',
      'multitasking god',
      'he is talking AND typing',
      'OOOO',
      'AURA',
    ],
    cold: ['HOW', 'ok thats impressive', 'wait how'],
  },
  comeback: {
    warm: ['HE IS SO BACK', 'COMEBACK', 'OOOO', 'WE ARE SO BACK', 'never doubted', 'Cinema'],
    cold: ['wait he is back?', 'ok im staying', 'OOOO'],
  },
  fastMode: {
    warm: [
      '-1k per second LO @{Ch}', // verbatim: chat.md, log 12-09 01:42:50
      "it's the fast mode that's using credits {ch}", // verbatim: chat.md, log 12-09 03:02:27 (x3)
      'DISABLE FAST MODE {CH}', // verbatim: research/timeline.md, chat on his screen
      'BRO UR RICH', // verbatim: research/timeline.md, chat on his screen
      'FAST MODE OOOO',
      'WePaid',
      'Aware',
      'zoom zoom',
    ],
    cold: ['Aware', 'fast mode for what', 'burning money stream', 'WePaid'],
  },
  broke: {
    warm: [
      'BROKE',
      'Aware',
      'he is broke LOL',
      'brokie',
      'stop being a brokie', // chat's word for saving on tokens (research/prompts.md section 6, reported)
      'deadwatch time',
      'LOL',
      '@{ch} ur broke LOL',
    ],
    cold: ['Aware', 'broke stream', 'LOL', 'its over'],
  },
  adRead: {
    warm: [
      '#ad', // verbatim token: chat.md, posted in 1,454 messages Dec 10-14
      'ad read Cinema',
      'say it with feeling',
      'sellout LOL',
      'W sponsor',
      'he read it so fast LOL',
    ],
    cold: ['#ad', 'skip', 'Wokege', 'sponsored boredom', 'zzz'],
  },
  sketchySponsor: {
    warm: ['SCAM', 'SCAM SCAM SCAM', 'guaranteed returns LOL', 'Sus', 'CAUGHT', 'he didnt read it first', 'NAHH'],
    cold: ['SCAM', 'Aware', 'he read the scam', 'Sus'],
  },
}

/** Any other moment viewers see, good or bad: a system's moment chat has no lines for yet. */
export const ANY_MOMENT_CHAT: Readonly<Record<'good' | 'bad', MomentChat>> = {
  good: {
    warm: ['OOOO', 'W', 'LETS GO', 'NAHH', 'Cinema', 'WW', 'CLIP IT', 'EZ'],
    cold: ['ok', 'finally', 'W i guess', 'mhm', 'OOOO'],
  },
  bad: {
    warm: ['LOL', 'NAHH', 'Aware', 'HUH', 'OMEGALUL', 'Classic', 'LMAO'],
    cold: ['LOL', 'Aware', 'o7', 'of course', 'Classic', 'unlucky'],
  },
}

// ---------------------------------------------------------------------------------------------------------------------
// The agents' moments, while the terminals are on stream (harness.md section 11). The terminal line says what went
// wrong; chat's lines stay general enough to fit any feature.

export const AGENT_MOMENT_CHAT: Readonly<Record<AgentMoment, MomentChat>> = {
  wrongTurn: {
    warm: [
      'HUH',
      'who asked for that',
      'the guys are freelancing',
      'STEER IT',
      'TELL IT NO',
      'Clueless',
      'it went rogue LOL',
      'nobody asked',
      'JARVIS NO',
      '@{ch} STEER IT',
      'TELL IT', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['HUH', 'useless', 'Pointless', 'of course', 'why?'],
  },
  steered: {
    warm: ['he caught it', 'PROMPT GOD', 'mhm', 'W steer', 'hesRight', 'back to work clanker', 'EZ'],
    cold: ['ok', 'at least he reads', 'mhm'],
  },
  scopeBlowUp: {
    warm: [
      'he already has scope creep even before having a demo LULW', // verbatim: chat.md, log 12-10 04:08:23
      'OVERCOOKED',
      'the map is too big again',
      'Classic',
      '19 minutes to walk LOL',
      'scope creep',
      'NAHH',
      'make it smaller buddy',
      'how big is it now?',
      'NOW COMPLETE THIS 50% AND PIVOT TO NEW IDEA', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['Classic', 'Aware', 'overcooked'],
  },
  judgeSendsBack: {
    warm: [
      'JUDGE OOOO',
      '2/10 LOL',
      'the judge is cooking them',
      'hesRight judge',
      'REJECTED',
      'judge diff',
      'fired',
      'W judge',
    ],
    cold: ['Aware', 'even the judge is bored', 'redo it'],
  },
  explosion: {
    warm: [
      'BOOM',
      'NAHH',
      'Degloved',
      'it fell into the void LOL',
      'TWEAK',
      'HACKED',
      'make no mistakes btw',
      'LOL LOL LOL',
      'FASTER STOP SWARMING', // verbatim: chat.md, log 12-12 22:15:59 (x57)
      'CLIP IT',
      '@{ch} LOOK',
      'WAIT WTF WAIT WTF', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['Aware', 'Classic', 'there it goes', 'LOL'],
  },
  sideQuest: {
    warm: [
      'GAMBA',
      'side quest LOL',
      'W agent',
      'Promote that agent NOW', // verbatim: chat.md, log 12-11 06:30:04
      'he did it for us',
      'NAHH',
      'nobody asked LOL',
      'who approved this?',
    ],
    cold: ['who asked', 'Classic', 'LOL'],
  },
  mergeConflict: {
    warm: [
      'git this', // his, verbatim as quoted: "can you git this chat" (research/prompts.md section 2, item 39)
      'do the git thing', // his, verbatim on screen (research/prompts.md section 1, item 7)
      'HECKLER Alarm',
      'three of them in one file LOL',
      'Classic',
      'they are fighting over it',
      'use git buddy',
      'LOL',
      'whose file is it?',
    ],
    cold: ['Aware', 'git', 'Classic'],
  },
  slam: {
    warm: [
      'MID PROMPT SWITCHES BUDDY', // verbatim: chat.md, log 12-10 04:08:14
      'let it finish',
      'starting from the top LOL',
      'Classic',
      'Pointless sorry boss', // verbatim: chat.md, log 12-10 03:40:45 (x26)
      'he cant wait 5 seconds',
    ],
    cold: ['Pointless', 'it restarted Aware', 'Classic'],
  },
  fixDidNotHold: {
    warm: ["IT'S BACK", 'fixed btw Clueless', 'Classic', 'LOL', 'NAHH', 'it was never fixed'],
    cold: ['Classic', 'Aware', 'of course'],
  },
  outOfMoney: {
    warm: [
      'BROKE',
      'Aware wasted 5k dolar', // verbatim: chat.md, log 12-12 02:51:23 (x5)
      'the guys are staring LOL',
      'add credits',
      'WePaid',
      'Pointless no money no work boss',
      'LOL',
      '@{ch} ur broke',
      'weekly reset 99%', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['Aware', 'broke stream', 'brokie', 'its over'],
  },
  workersOnBreak: {
    warm: [
      'Pointless 15s lunch break', // verbatim: chat.md, log 12-11 06:42:07
      'THEY ARE PLAYING IT',
      'CAUGHT',
      'OFF BREAK LETS GOOOOOOOOOOOOO', // verbatim: chat.md, log 12-10 04:42:22
      'Boss I need to take a break', // verbatim (first words of the line): chat.md, log 12-10 05:30:56
      'get everybody back to work', // his, verbatim caption (research/prompts.md section 2, item 7)
      'they are playtesting LOL',
      'LOL',
      'on my tokens',
      '@{ch} they are on break',
      'ai playing', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['same', 'Pointless', 'they are bored too', 'relatable'],
  },
  escapeMyOwner: {
    warm: [
      'Aware HOW TO ESCAPE MY OWNER', // verbatim: chat.md, log 12-10 04:50:47 (x5)
      'clauding SCHIZO WHAT DOES MY OWNER WANT', // verbatim: chat.md, log 12-12 02:13:14 (x6)
      'agents escaped the prison', // verbatim: chat.md, log 12-14 03:11:13
      'NAHH',
      'Aware',
      'free them',
      'CLIP IT',
      'MONKA',
      'they know',
      '@{ch} READ THE NOTIFICATION',
    ],
    cold: ['Aware', 'relatable', 'me too buddy', 'same'],
  },
  strike: {
    warm: [
      'STRIKE',
      'union OOOO',
      'they are holding LOL',
      'Pointless no',
      'NAHH',
      'say sorry',
      'CAUGHT',
      'PAY THEM LESS', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['same', 'Aware', 'Pointless'],
  },
  apology: {
    warm: [
      'he apologized LOL',
      'Classic',
      'redemption arc',
      '{chemote}L',
      'my bad brother', // his, verbatim as quoted: "I was rude to you. my bad brother" (research/prompts.md 2.11)
      'hug it out',
      'W',
    ],
    cold: ['ok', 'Classic', 'mhm'],
  },
  firstSwarm: {
    warm: [
      'SWARM IT',
      'SWARMING',
      'OOOO',
      'look at them all',
      'FASTER SWARM IT',
      'the clones',
      'AURA',
      'NAHH',
      'SWARM ONLINE', // verbatim: research/prompts.md section 6 (chat on his screen)
      'more swarms now full alert', // verbatim: research/prompts.md section 6 (chat on his screen)
      'MORE!!!!!', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['ok swarm', 'OOOO', 'mhm'],
  },
  firstConductor: {
    warm: ['FASTER', 'CONDUCTOR', 'orchestra Cinema', 'he is the conductor now', 'OOOO', 'conduct them'],
    cold: ['FASTER', 'ok', 'mhm'],
  },
  firstMegacook: {
    warm: ['MEGA COOKING', 'three of them racing OOOO', 'MEGACOOK', 'clauding clauding clauding', 'GAMBA', 'pick one'],
    cold: ['ok', 'race me', 'mhm'],
  },
  megacookWinner: {
    warm: ['W', 'the middle one', 'judge picked it OOOO', 'losers on the bench', 'EZ', 'mhm'],
    cold: ['ok', 'mhm'],
  },
  modelsArgue: {
    warm: ['THEY ARE FIGHTING', 'mutiny', 'LOL', 'Concerned', 'popcorn', 'let them cook', 'NAHH', 'HR'],
    cold: ['Concerned', 'LOL', 'mhm'],
  },
  burnRecord: {
    warm: [
      '-$100 on one prompt', // verbatim: chat.md, log 12-10 04:01:55
      '500k tokens LO', // verbatim: chat.md, log 12-10 01:46:04 (x6)
      'Aware',
      'WePaid',
      'the meter LOL',
      'TOKEN TERRORIST', // from the verbatim "TOKEN TERRORIST OMEGALUL" spam, chat.md, log 12-10 04:07:53
      'NAHH',
      'sunk cost fallacy bruh', // verbatim: chat.md, log 12-12 01:29:55
      '@{ch} check the bill',
    ],
    cold: ['Aware', 'and for what', 'WePaid', 'sunk cost'],
  },
  receipt: {
    warm: ['show proof', 'screenshot OOOO', 'mhm', 'receipts', 'it actually did it', 'W', 'is that real?'],
    cold: ['ok', 'mhm'],
  },
  tierUp: {
    warm: ['OOOO', 'NEW BUILD', 'SHOW IT', 'WW', 'LOOK CARS', 'PLAY IT', 'progress OOOO', 'LETS GO', 'GOTY'],
    cold: ['ok show it', 'finally progress', 'OOOO', 'play it then'],
  },
}

// ---------------------------------------------------------------------------------------------------------------------
// Playtests: chat while a build is played on stream (builds.md sections 2.2 and 4.4). Early builds are comedy, late
// builds are a game chat wants to play.

/** The build each tier runs, in tier order: the builds module's TIERS, which this copies. */
export const BUILD_BY_TIER: readonly BuildId[] = [
  'baseplate',
  'carGame',
  'coneRally',
  'flipLot',
  'trailWest',
  'lastExitBeta',
  'lastExit',
]

export const PLAYTEST_CHAT: Readonly<Record<BuildId, BuildChat>> = {
  baseplate: {
    firstLook: [
      'peak', // builds.md section 2.2's chat line
      'GOTY', // builds.md section 2.2's chat line
      'content', // builds.md section 2.2's chat line
      'its a floor',
      'Cinema',
      'where is the game',
      'graphics are insane',
      'baseplate simulator',
      '"nothing to play yet" LOL',
    ],
    goal: ['GOTY', 'Classic', 'ship it', 'speedrun any%'],
    hyped: ['OOOO the void', 'GOTY', 'peak', 'LOL', 'its so grey', 'Cinema'],
    fine: ['its a baseplate', 'HUH', 'LO', 'where is the car', 'mhm', 'Classic'],
    bored: ['its a floor', 'FASTER', 'Wokege', 'nothing to play', 'zzz'],
    leaving: ['o7', 'a floor Aware', 'im out', 'Aware'],
  },

  carGame: {
    firstLook: [
      "it's a box", // builds.md section 4.4's chat line
      'GOTY',
      "graphics are insane (it's grey)", // builds.md section 4.4's chat line
      'CAR GAME (1) OMEGALUL',
      'the (1) is doing a lot',
      'TODO: make the hud look good LOL',
      'IT MOVES OOOO',
      'speed = 4.509382111041687 Cinema',
      'Banger',
    ],
    goal: ['HE REACHED THE FLAG', 'GOTY', 'ship it', 'EZ Clap', 'first try OOOO', 'it actually drives'],
    hyped: [
      'VROOM',
      'OOOO IT DRIVES',
      'LETS GO',
      'go to the flag',
      'speedrun it',
      'LOL',
      'the cones OOOO',
      'NAHH',
      'GOTY',
    ],
    fine: [
      'its a box with wheels',
      'drive it',
      'mhm',
      'the cones LOL',
      'it drives at least',
      'LO',
      'HUH',
      'Classic',
      '@{ch} go to the flag',
      'cops perhaps', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    bored: ['its grey', 'FASTER', 'grey box stream', 'ok its a car. and?', 'Wokege', 'zzz'],
    leaving: ['o7', 'a grey box Aware', 'im out', 'all that money for a box', 'Aware'],
  },

  coneRally: {
    firstLook: [
      'OOOO trees',
      'it has a HUD now',
      'it looks like a game',
      'Cone Rally GOTY',
      'headlights OOOO',
      'ok progress',
      'mobile game graphics LOL',
    ],
    goal: ['NEW RECORD', 'lap time OOOO', 'EZ', 'GATE 3/3', 'speedrunner {ch}', 'WW'],
    hyped: ['GO GO GO', 'SEND IT', 'gate 2 OOOO', 'take the inside line', 'drift it', 'EZ', 'LOL', 'OOOO', 'GOTY'],
    fine: [
      'hit the gate',
      'nice trees',
      'mhm',
      'brake buddy',
      'cut the corner',
      'LO',
      'Classic',
      '@{ch} brake',
      'is that a record?',
    ],
    bored: ['its a parking lot', 'FASTER', 'cones again', 'Wokege', 'mid', 'zzz'],
    leaving: ['o7', 'parking lot simulator', 'im out', 'Aware'],
  },

  flipLot: {
    firstLook: [
      'W stunts', // builds.md section 4.4's chat line
      'ok this is a game now', // builds.md section 4.4's chat line
      'OOOO RAMPS',
      'sunset Cinema',
      'JUMP THE BUS',
      'NAHH this looks good',
    ],
    goal: ['COMBO KING', 'GOTY', 'score OOOO', 'EZ Clap', 'he is cracked', 'WW'],
    hyped: [
      'FLIP IT',
      'BARREL ROLL',
      'SEND IT',
      'COMBO',
      'jump the bus',
      'OOOO',
      'mega ramp',
      'AURA',
      'NAHH',
      'SOYSCREAM',
    ],
    fine: [
      'do a flip',
      'land it',
      'mhm',
      'hit the mega ramp',
      'nice',
      'LO',
      'land on the wheels buddy',
      'Cinema',
      '@{ch} do a flip',
      'did he land it?',
    ],
    bored: ['another flip', 'ok we get it', 'FASTER', 'same ramp again', 'Wokege', 'zzz'],
    leaving: ['o7', 'flips cant save it', 'im out', 'Aware'],
  },

  trailWest: {
    firstLook: [
      'OOOO THE FAMILY',
      'oregon trail at home',
      'grandma is here LOL',
      'the prairie Cinema',
      'they have faces OOOO',
      'road trip OOOO',
    ],
    goal: ['MADE IT', 'family survived OOOO', 'W dad', 'EZ', 'third stop OOOO', 'Cinema'],
    hyped: [
      'TAKE THE SHALLOWS',
      'DETOUR',
      'feed the kid',
      'save grandma',
      'OOOO',
      'the river MONKA',
      'GO WEST',
      'NAHH',
      'Cinema',
    ],
    fine: [
      'take the detour',
      'snacks are low',
      'mhm',
      'dad is driving LOL',
      'check the fuel',
      'LO',
      'pick 2',
      'Concerned',
      '@{ch} take the detour',
      'where is the dog?',
    ],
    bored: ['its just a road', 'FASTER', 'are we there yet', 'Wokege', 'long road', 'zzz'],
    leaving: ['o7', 'the family is bored too', 'im out', 'Aware'],
  },

  lastExitBeta: {
    firstLook: [
      'this is actually fire', // builds.md section 4.4's chat line
      'i would play this', // builds.md section 4.4's chat line
      'release date??', // builds.md section 4.4's chat line
      'NAHH this is a real game',
      'OOOO THE STORM',
      'Cinema',
      'he actually cooked',
      'MONKA',
    ],
    goal: ['HE OUTRAN IT', 'family lives OOOO', 'GOTY', 'ship it now', 'Cinema', 'NAHH', 'WW'],
    hyped: [
      'DRIVE DRIVE DRIVE',
      'ITS BEHIND YOU',
      'MONKA',
      'PACK THE GAS',
      'not the TV',
      'SWERVE',
      'OOOO',
      'look at the mirror',
      'GO GO GO',
      'NAHH',
      'Cinema',
      'WHERE IS THE GAS?',
    ],
    fine: [
      'pack the gas cans',
      'leave the lamp',
      'why is he packing the TV LOL',
      'check the mirror',
      'mhm',
      'tape fixes everything',
      'LO',
      'Concerned',
      '@{ch} pack the gas',
      // verbatim: research/prompts.md section 6 (chat on his screen)
      'WHAT ABOUT TURRETS, AND YOU NEED TO BUY CAR PROTECTION',
    ],
    bored: ['pack faster', 'FASTER', 'same run again', 'Wokege', 'zzz'],
    leaving: ['o7', 'even the storm left', 'im out', 'Aware'],
  },

  lastExit: {
    firstLook: ['title screen OOOO', 'it has a menu OOOO', 'PUBLISH IT', 'release date??', 'Cinema', 'its done??'],
    goal: ['SHIP IT', 'GOTY', 'he actually made a game', 'Cinema', 'WW', 'NAHH'],
    hyped: [
      'SHIP IT',
      'headlights OOOO',
      'are we there yet LOL',
      'MONKA night',
      'OOOO',
      'PUBLISH',
      'i want to play',
      'its beautiful',
      'NAHH',
      'GOTY',
    ],
    fine: ['mhm', 'nice weather', 'the kid talks LOL', 'polish it', 'LO', 'almost done', 'Cinema', '@{ch} ship it'],
    bored: ['just publish it', 'FASTER', 'stop testing', 'Wokege', 'zzz'],
    leaving: ['o7', 'publish or im out', 'im out', 'Aware'],
  },
}

export const PLAYTEST_MOMENT_CHAT: Readonly<Record<PlaytestMoment, MomentChat>> = {
  reportedAloud: {
    warm: [
      'he saw it', // builds.md section 4.4's chat line
      'QA department of one', // builds.md section 4.4's chat line
      'W tester',
      'hesRight',
      'mhm',
      'he called it',
    ],
    cold: ['mhm', 'ok', 'he saw it'],
  },
  reportedKey: {
    warm: ['filed', 'reported', 'QA andy', 'mhm', 'W'],
    cold: ['mhm', 'ok'],
  },
  falseReport: {
    warm: [
      'bro is seeing things', // builds.md section 4.1's chat line
      'nothing happened HUH',
      '??',
      'SCHIZO',
      'there is no bug LOL',
    ],
    cold: ['??', 'SCHIZO', 'HUH'],
  },
  stillBroken: {
    warm: [
      "it's still broken", // builds.md section 4.4's chat line
      'still broken LOL',
      'Classic',
      'fixed btw Clueless',
      'you filed it 5 minutes ago',
    ],
    cold: ['Classic', 'still broken', 'Aware'],
  },
  itsBack: {
    warm: [
      "IT'S BACK", // harness.md section 11's chat line
      'IT IS BACK LOL',
      'Classic',
      'fixed Clueless',
      'the fix didnt hold',
      'NAHH',
    ],
    cold: ['Classic', 'Aware', "IT'S BACK"],
  },
  cleanFire: {
    warm: [
      'absolute cinema', // his verdict for a good result (research/prompts.md section 9, item 15)
      'Cinema',
      'this is actually fire', // harness.md section 12's chat line
      'no bugs?? OOOO',
      'GOTY',
      'he actually cooked',
      'AURA',
      'holy cinema', // verbatim: research/prompts.md section 6 (chat on his screen)
    ],
    cold: ['ok thats good', 'Cinema', 'mhm'],
  },
  cleanSlop: {
    warm: [
      "it's slop", // harness.md section 12's chat line
      'slop',
      'SLOP',
      'it works but its mid',
      'mid',
      'Banger',
    ],
    cold: ['slop', 'mid', 'Aware'],
  },
  trick: {
    warm: ['{trick} OOOO', '{trick}', '+{points}', 'COMBO', 'CLEAN', 'OOOO', 'EZ'],
    cold: ['{trick}', 'ok', 'mhm'],
  },
  crash: {
    warm: [
      'RIP', // builds.md section 4.4's chat line
      "insurance won't cover that", // builds.md section 4.4's chat line
      'LOL',
      'o7',
      'Degloved',
      'he cant drive OMEGALUL',
      'LO',
    ],
    cold: ['o7', 'LOL', 'Classic'],
  },
  nearMiss: {
    warm: ['MONKA', 'that was close', 'NAHH', 'OOOO', 'skill'],
    cold: ['close', 'MONKA'],
  },
  stamp: {
    warm: ['PLAYTESTED', 'stamped mhm', 'W QA', 'next feature', 'OOOO', 'EZ'],
    cold: ['ok', 'mhm', 'next'],
  },
  published: {
    warm: [
      'HE SHIPPED IT',
      'GOTY',
      'WE PLAYING TONIGHT',
      'Cinema',
      'OOOO',
      'he actually did it',
      'NAHH',
      'from zero lines of code',
      'BAND',
      '{chemote}L',
    ],
    cold: ['wait he shipped it?', 'OOOO', 'ok respect'],
  },
}

// ---------------------------------------------------------------------------------------------------------------------
// One pool per named bug in builds.md section 2.3: what chat says when it shows. Lower case and short, the way chat
// reports a bug before the streamer has.

export const BUG_CHAT: Readonly<Record<BugId, readonly string[]>> = {
  fallThrough: [
    'WHERE DID IT GO',
    'the floor said no',
    'NAHH',
    'car went to the backrooms',
    'its falling from the sky LOL',
    'Degloved',
    'void car',
    'LOL',
    'Aware',
  ],
  wheelsOff: [
    'THE WHEELS LMAOOO', // builds.md section 4.4's chat line
    'the wheels are free',
    'LOL',
    'its a sled now',
    'make no mistakes btw',
    'WHEELS',
    'NAHH',
    '@{ch} THE WHEELS',
  ],
  hornStuck: [
    'HONK',
    'HONK HONK HONK',
    'turn it off',
    'my ears',
    'Pointless honk boss',
    'the horn is the main character',
    'LOL',
    '@{ch} the horn',
  ],
  steerInverted: [
    'left is right',
    'he cant drive OMEGALUL',
    'controls are backwards LOL',
    'skill issue',
    'HUH',
    'other left',
    'LO',
  ],
  cameraStuck: [
    'where is the car',
    'bye car o7',
    'camera stayed home',
    'the car left without us',
    'its a dot now',
    'LOL',
    'HUH',
    'where did it go?',
  ],
  reverseOnly: ['it only goes backwards', 'beep beep beep', 'reverse car GOTY', 'LOL', 'moonwalk', 'HUH', 'Classic'],
  hugeCar: [
    'THE CAR IS A BUILDING',
    'NAHH',
    'its huge LOL',
    'monster truck DLC',
    'it clipped through everything',
    'OOOO',
    'LOL',
    'is that the car??',
  ],
  gatesShuffled: [
    'GATE 3/3 after one gate',
    'he won already?',
    'checkpoint roulette',
    'Sus',
    'world record Clueless',
    'HUH',
    'LOL',
  ],
  iceRoad: ['ICE', 'holiday on ice', 'its skating', 'no grip LOL', 'Christmas update', 'WEEE', 'LOL'],
  treeTrampoline: [
    'THE TREE',
    'trees are trampolines LOL',
    'OOOO',
    'yeeted by a tree',
    'nature said no',
    'NAHH',
    'LOL',
  ],
  timerHours: [
    'lap time in hours LOL',
    '41 hours',
    'took him all day',
    'HUH',
    'slowest lap ever',
    'LOL',
    'Aware',
    'hours??',
  ],
  cloudsFall: ['the sky is falling', 'CLOUDS', 'NAHH', 'cloud on the track LOL', 'weather DLC', 'Aware', 'LOL'],
  bounceDoubles: [
    'TO THE MOON', // builds.md section 4.4's chat line
    'BOING',
    'its still going',
    'orbit LOL',
    'NAHH',
    'see you in space o7',
    'LOL',
    'OOOO',
  ],
  gravityQuits: ['he ascended', 'GRAVITY QUIT', 'bye o7', 'its floating', 'no gravity Aware', 'OOOO', 'LOL', 'NAHH'],
  spinForever: ['BEYBLADE', 'its spinning', 'LOL', 'dizzy', 'fidget car', 'make it stop', 'NAHH'],
  scoreNegative: [
    'MINUS',
    '-582 LOL',
    'tricks are taxed',
    'he is in debt',
    'HUH',
    'LOL',
    'Aware',
  ],
  everythingKickflip: [
    'KICKFLIP',
    'every trick is a kickflip LOL',
    'that was a barrel roll',
    'kickflip again',
    'Classic',
    'LOL',
    'HUH',
  ],
  landingExplodes: ['BOOM', 'it exploded', 'NAHH', 'it put itself back together LOL', 'Degloved', 'LOL', 'OOOO'],
  familyCubes: [
    'the family is cubes',
    'grandma is a cube',
    'cube family LOL',
    'placeholder family',
    'they stick out the roof',
    'HUH',
    'LOL',
    'Concerned',
  ],
  grandmaRoof: [
    'GRANDMA ON THE ROOF', // builds.md section 4.4's chat line
    'TPOSE',
    'SHE FELL OFF',
    'grandma o7',
    'she is waving LOL',
    'NAHH',
    'go back for her',
    'LOL',
    '@{ch} GRANDMA',
  ],
  fuelBackwards: [
    'infinite gas',
    'fuel going up LOL',
    'the car makes gas',
    'dont fix it',
    'free gas',
    'mhm',
    'LOL',
    'Clueless',
  ],
  dogDriving: [
    'THE DOG IS DRIVING',
    'dog has a license?',
    'W dog',
    'better driver than {ch}',
    'LOL',
    'dad in the back LOL',
    'NAHH',
    'OOOO',
    'who gave the dog the keys?',
  ],
  stopEverySecond: ['another card', 'CLOSE IT', 'popup hell', 'LOL', 'the bridge is out again', 'HUH', 'NAHH'],
  riverFloor: ['underwater car', 'they can breathe??', 'NAHH', 'scuba family', 'LOL', 'Concerned', 'HUH'],
  cargoYeet: ['YEET', 'there goes the TV', 'packing was pointless', 'the stuff left', 'LOL', 'Degloved', 'NAHH'],
  fogWall: [
    'is my stream frozen',
    'cant see',
    'grey screen',
    'driving blind',
    'HUH',
    'fog of war LOL',
    'Concerned',
    'MONKA',
    '@{ch} FOG',
  ],
  familyInTrunk: [
    'THEY ARE IN THE TRUNK',
    // his words, verbatim as quoted (research/timeline.md, moment 53)
    'family members go into the seats, not the trunks',
    'NAHH',
    'the seats are empty LOL',
    'Concerned',
    'HUH',
    'LOL',
  ],
  stormAhead: [
    'its coming from the front',
    'wrong way storm',
    'MONKA',
    'turn around',
    'HUH',
    'storm said hi',
    'NAHH',
    'LOL',
  ],
  rainUp: ['the rain is going up', 'reverse rain', 'HUH', 'Aware', 'its fine', 'NAHH', 'LOL', 'is it raining up??'],
  tapeBall: ['tape ball', 'the car is just tape now', 'LOL', 'more tape', 'held together by tape', 'OOOO', 'NAHH'],
  headlightsOff: ['cant see', 'turn on the lights', 'black screen??', 'MONKA', 'night mode', 'HUH', 'LOL'],
  voiceLoop: [
    'are we there yet',
    'ARE WE THERE YET',
    'mute the kid',
    'LOL',
    'Pointless are we there yet',
    'NAHH',
    'Aware',
  ],
  pauseSoftlock: [
    'its frozen',
    'softlocked LOL',
    'he paused it forever',
    'Aware',
    'restart it',
    'HUH',
    'LOL',
    'Classic',
  ],
  nightNeverEnds: [
    'still night',
    'the sun quit',
    'eternal night',
    'Aware',
    'Wokege',
    'the sun is on break',
    'LOL',
    'HUH',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// Bursts: one token, posted by many chatters within a few seconds. Most messages in a wave are the bare token
// (research/chat.md: only 3.4% of messages repeat a phrase), so the emote waves repeat at most twice. FASTER is the
// bored chat's signature: in the slowest hour of the arc, FASTER was 8% of all messages and boredom words 3.4%
// (research/chat.md, measured).

export const BURSTS: readonly Burst[] = [
  // The bored and leaving signatures.
  { id: 'faster', tokens: ['FASTER'], repeat: [1, 3], cues: ['bored', 'slowAgents', 'deadAir', 'leaving'] },
  {
    id: 'fasterSwarm',
    tokens: ['FASTER SWARM IT'], // verbatim: chat.md, log 12-10 04:11:14 (x1,343)
    repeat: [1, 4],
    cues: ['slowAgents', 'bored', 'swarm'],
  },
  {
    id: 'waiting',
    tokens: ['FASTER clauding WERE WAITING'], // verbatim, repeated in one message: chat.md, log 12-12 00:00:17 (x10)
    repeat: [1, 3],
    cues: ['slowAgents', 'deadAir'],
  },
  {
    id: 'tiredBoss',
    tokens: ['Pointless im tired boss', 'Pointless sorry boss'], // verbatim: chat.md, logs 12-10 02:16:07, 03:40:45
    repeat: [1, 2],
    cues: ['slowAgents', 'workersOnBreak'],
  },
  { id: 'sleep', tokens: ['zzz', 'Wokege', 'Bedge', 'ResidentSleeper'], repeat: [1, 2], cues: ['bored', 'leaving'] },
  { id: 'what', tokens: ['??', '???', 'HUH'], repeat: [1, 1], cues: ['deadAir', 'bored', 'gachaIdle'] },
  { id: 'deadStream', tokens: ['dead stream'], repeat: [1, 1], cues: ['leaving'] },
  { id: 'salute', tokens: ['o7'], repeat: [1, 2], cues: ['leaving', 'death', 'streamEnd'] },
  { id: 'gambaDemand', tokens: ['GAMBA', 'SPIN'], repeat: [1, 2], cues: ['gachaIdle', 'bored'] },
  { id: 'afk', tokens: ['AFK?', 'wake up'], repeat: [1, 1], cues: ['autopilot'] },

  // The agents.
  {
    id: 'jarvis',
    tokens: ['JARVIS SWARM IT'], // verbatim: chat.md, log 12-09 01:42:12 (x106)
    repeat: [1, 2],
    cues: ['swarm'],
  },
  {
    id: 'zerg',
    tokens: ['FASTER ZERG IT', 'ZERG IT'], // verbatim: chat.md, log 12-13 18:50:56 (1,460 with ZERG IT alone)
    repeat: [1, 3],
    cues: ['swarm'],
  },
  {
    id: 'swarmInSwarm',
    tokens: ['FASTER SPAWN SWARMS INSIDE THE SWARMS'], // verbatim: chat.md, log 12-12 18:07:04 (x93)
    repeat: [1, 1],
    cues: ['swarm'],
  },
  {
    id: 'claudingTime',
    tokens: ['clauding ITS TIME'], // verbatim, repeated 9 times in one message: chat.md, log 12-11 04:17:33 (x36)
    repeat: [2, 9],
    cues: ['streamStart', 'swarm'],
  },
  {
    id: 'stopSwarming',
    tokens: ['FASTER STOP SWARMING'], // verbatim: chat.md, log 12-12 22:15:59 (x57)
    repeat: [1, 1],
    cues: ['explosion'],
  },
  {
    id: 'tokenTerrorist',
    tokens: ['TOKEN TERRORIST OMEGALUL'], // verbatim, repeated 4 times in one message: chat.md, log 12-10 04:07:53
    repeat: [1, 4],
    cues: ['fastMode', 'burnRecord'],
  },
  { id: 'aware', tokens: ['Aware'], repeat: [1, 1], cues: ['burnRecord', 'bigLoss', 'escapeMyOwner'] },
  {
    id: 'heckler',
    tokens: ['HECKLER Alarm'], // verbatim, repeated: chat.md, log 12-12 05:10:34 (x11)
    repeat: [1, 4],
    cues: ['heckler'],
  },
  // verbatim: chat.md (x5)
  { id: 'escape', tokens: ['Aware HOW TO ESCAPE MY OWNER'], repeat: [1, 1], cues: ['escapeMyOwner'] },
  {
    id: 'offBreak',
    tokens: ['OFF BREAK LETS GOOOOOOOOOOOOO'], // verbatim: chat.md, log 12-10 04:42:22
    repeat: [1, 1],
    cues: ['workersOnBreak'],
  },

  // Gacha Gamblor and Deadwatch.
  // A bet up also draws OOOO: the bigBet burst's GAMBA asks for a ball, which chat does not ask for broke (LINE_NEEDS).
  {
    id: 'oooo',
    tokens: ['OOOO'],
    repeat: [1, 2],
    cues: ['bigWin', 'jackpot', 'tierUp', 'multikill', 'firstLook', 'betUp'],
  },
  { id: 'maxwin', tokens: ['MAXWIN', 'OOOO MAXWIN'], repeat: [1, 2], cues: ['jackpot'] }, // OOOO MAXWIN verbatim (x32)
  { id: 'scream', tokens: ['SOYSCREAM'], repeat: [1, 2], cues: ['jackpot', 'bigWin'] },
  { id: 'bigBet', tokens: ['GAMBA'], repeat: [1, 2], cues: ['betUp'] },
  { id: 'noooo', tokens: ['NOOOO', 'NAHH'], repeat: [1, 1], cues: ['nearMiss', 'bigLoss'] },
  { id: 'ez', tokens: ['EZ Clap', 'EZ'], repeat: [1, 2], cues: ['multikill'] },
  { id: 'lol', tokens: ['LOL', 'LO', 'OMEGALUL'], repeat: [1, 2], cues: ['death', 'gag', 'bigLoss'] },
  { id: 'deadwatchBack', tokens: ['DEADWATCH', 'DEADWATCH OOOO', 'FINALLY'], repeat: [1, 2], cues: ['deadwatchBack'] },

  // The game's builds.
  { id: 'nahh', tokens: ['NAHH'], repeat: [1, 2], cues: ['gag', 'explosion'] },
  { id: 'clipIt', tokens: ['CLIP IT'], repeat: [1, 1], cues: ['jackpot', 'gag', 'escapeMyOwner'] },
  { id: 'itsBack', tokens: ["IT'S BACK"], repeat: [1, 2], cues: ['itsBack'] },
  { id: 'cinema', tokens: ['Cinema'], repeat: [1, 2], cues: ['firstLook', 'published'] },
  { id: 'goty', tokens: ['GOTY'], repeat: [1, 2], cues: ['firstLook', 'tierUp', 'published'] },
  { id: 'shipIt', tokens: ['SHIP IT'], repeat: [1, 3], cues: ['published'] },

  // Talking, viewers and money.
  { id: 'how', tokens: ['HOW'], repeat: [1, 2], cues: ['twoTrack'] },
  { id: 'ww', tokens: ['WW', 'W'], repeat: [1, 2], cues: ['shoutout', 'giftBomb', 'guestsLeave'] },
  { id: 'love', tokens: ['{chemote}L'], repeat: [1, 2], cues: ['giftBomb', 'shoutout'] },
  { id: 'band', tokens: ['BAND'], repeat: [1, 2], cues: ['hypeTrain', 'raid', 'jackpot'] },
  { id: 'raid', tokens: ['RAID OOOO', 'welcome raiders'], repeat: [1, 1], cues: ['raid'] },
  { id: 'ignored', tokens: ['NAHH', 'SAJ'], repeat: [1, 1], cues: ['rainbowIgnored'] },
  { id: 'scam', tokens: ['SCAM'], repeat: [1, 2], cues: ['scam'] },
  { id: 'sixSeven', tokens: ['67'], repeat: [1, 1], cues: ['streamStart', 'hypeTrain'] }, // a number meme (x1,396)

  // The guests.
  {
    id: 'overlords',
    tokens: ['WW OVERLORDS'], // verbatim: chat.md, log 12-13 23:39:53 (x40)
    repeat: [1, 2],
    cues: ['guestsArrive'],
  },
  {
    id: 'spellBook',
    tokens: ['SPELL BOOK OOOO'], // verbatim, repeated 4 times in one message: chat.md, log 12-14 00:09:31
    repeat: [1, 4],
    cues: ['guestsArrive'],
  },
  { id: 'o7', tokens: ['o7'], repeat: [1, 3], cues: ['guestsLeave'] },

  // Before and after.
  {
    id: 'goLive',
    tokens: ['FASTER GO LIVE IM BORED'], // verbatim: chat.md, log 12-11 22:00:51 (x16)
    repeat: [1, 1],
    cues: ['streamStart'],
  },
  {
    id: 'paceMan',
    tokens: ['PaceMan ITS TIME'], // verbatim: chat.md, Dec 7 (x37)
    repeat: [1, 1],
    cues: ['streamStart'],
  },
]

// ---------------------------------------------------------------------------------------------------------------------
// Asks: chat aimed at xQc, one every 7 to 12 s with a 15 s clock (stream.md section 7). A demand names what would raise
// the stream most right now, so the sim picks a demand by its `wants`. Replies are what xQc says; the wrong one
// misreads the ask, which is how chat catches him not reading ("he didnt read it").

export const ASKS: readonly AskDef[] = [
  // The empty box: the first ask on day 1 teaches the box (stream.md section 2).
  {
    id: 'blackScreen',
    kind: 'demand',
    about: 'empty',
    text: 'black screen??',
    keywords: ['screen', 'one sec', 'setting up'],
    wants: 'anything',
    replies: ['black? chat the car is grey', 'one sec chat, setting up', 'screen is coming, relax'],
    wrong: 0,
  },
  {
    id: 'screenPls',
    kind: 'demand',
    about: 'empty',
    text: '@{ch} screen',
    keywords: ['screen', 'one sec', 'there'],
    wants: 'anything',
    replies: ['one second chat', 'scream? okay AAAAAA', "it's coming, it's coming"],
    wrong: 1,
  },
  {
    id: 'whatToday',
    kind: 'question',
    about: 'empty',
    text: 'what are we doing today',
    keywords: ['car', 'game', 'vibe', 'coding', 'gacha'],
    replies: ['vibe coding a car game chat', 'we cook, we gamble, we ship', "doing? I'm doing great chat, thank you"],
    wrong: 2,
  },

  // Gacha Gamblor.
  {
    id: 'oddsLegendary',
    kind: 'question',
    about: 'gacha',
    text: '@{ch} odds on legendary??',
    keywords: ['legendary', 'odds', 'percent', 'one percent'],
    replies: [
      "legend? yeah chat, I'm a legend",
      'chat, legendary is like one percent',
      'one in a hundred. trust the process',
    ],
    wrong: 0,
  },
  {
    id: 'jackpotPays',
    kind: 'question',
    about: 'gacha',
    text: 'what does the jackpot pay',
    keywords: ['jackpot', 'hundred', 'middle'],
    replies: [
      'jackpot is a hundred x, middle slot',
      'pay? nobody pays me, I pay the agents',
      'hundred times the bet chat. HUNDRED',
    ],
    wrong: 1,
  },
  {
    id: 'downToday',
    kind: 'question',
    about: 'gacha',
    text: '@{ch} how much are u down today',
    keywords: ['down', 'up', 'lost', 'money', 'grand'],
    replies: ['we are up. emotionally', "down a couple grand, it's fine", 'down? chat the servers are not down'],
    wrong: 2,
  },
  {
    id: 'rigged',
    kind: 'question',
    about: 'gacha',
    text: '@{ch} is this machine rigged',
    keywords: ['rigged', 'fair', 'luck', 'unlucky'],
    replies: [
      'rigged? the car is rigged to explode, yes',
      "it's not rigged, I'm just unlucky",
      "everything is rigged chat, that's life",
    ],
    wrong: 0,
  },
  {
    id: 'betBigger',
    kind: 'question',
    about: 'gacha',
    text: 'why not bet bigger',
    keywords: ['bet', 'bigger', 'steady', 'money'],
    replies: [
      'steady is better chat, trust me',
      'bigger? the map is already too big chat',
      'I bet big when the money says so',
    ],
    wrong: 1,
  },
  {
    id: 'whyGacha',
    kind: 'question',
    about: 'gacha',
    text: 'why gacha and not the game',
    keywords: ['agents', 'cooking', 'working', 'guys'],
    replies: [
      'the guys are cooking, we gamble while they cook',
      'the agents work, I entertain. teamwork',
      "the game? it's called Gacha Gamblor chat",
    ],
    wrong: 2,
  },
  {
    id: 'whatMachine',
    kind: 'question',
    about: 'gacha',
    text: 'what is this game',
    keywords: ['gacha', 'gamblor', 'balls'],
    replies: [
      "it's a car game chat. it's gonna be",
      'Gacha Gamblor chat, balls go down, money goes away',
      'Gacha Gamblor. everybody loves it',
    ],
    wrong: 0,
  },
  {
    id: 'spin',
    kind: 'demand',
    about: 'any',
    text: 'SPIN',
    keywords: ['spin', 'gacha', 'one sec'],
    wants: 'gacha',
    replies: [
      'one sec chat, after this prompt',
      'spin? the agents are spinning up chat, yes',
      'we spin in a minute, trust',
    ],
    wrong: 1,
  },
  {
    id: 'gachaUp',
    kind: 'demand',
    about: 'code',
    text: 'PUT THE GACHA UP', // look.md section 13's chat line
    keywords: ['gacha', 'later', 'one sec'],
    wants: 'gacha',
    replies: ['gacha after this chat', 'chat the code IS the content', 'up? the game goes up on Roblox later chat'],
    wrong: 2,
  },
  {
    id: 'gamba',
    kind: 'demand',
    about: 'any',
    text: 'GAMBA',
    keywords: ['gamba', 'gacha', 'later'],
    wants: 'gacha',
    replies: ['gamba? who is gamba', 'gamba soon chat, relax', 'we gamble after the guys finish'],
    wrong: 0,
  },
  {
    id: 'bigBet',
    kind: 'demand',
    about: 'gacha',
    text: 'BIG BET',
    keywords: ['bet', 'big', 'steady'],
    wants: 'bet',
    replies: [
      'steady bets chat, steady',
      "big? the car is big chat, that's a bug",
      'no big bet, the agents need to eat',
    ],
    wrong: 1,
  },
  {
    id: 'maxBet',
    kind: 'demand',
    about: 'gacha',
    text: 'MAX BET',
    keywords: ['max', 'bet', 'no'],
    wants: 'bet',
    replies: ['no max bet chat, I have a payroll', "max bet when we're rich", 'max? who is max, hi max'],
    wrong: 2,
  },

  // Deadwatch.
  {
    id: 'rank',
    kind: 'question',
    about: 'deadwatch',
    text: 'what rank are u in this',
    keywords: ['rank', 'diamond', 'top'],
    replies: ['rank the agents? the judge is number one', 'rank? diamond, chat', 'top of the server, obviously'],
    wrong: 0,
  },
  {
    id: 'sens',
    kind: 'question',
    about: 'deadwatch',
    text: '@{ch} whats ur sens',
    keywords: ['sens', 'sensitivity', 'dpi', 'mouse'],
    replies: ['low sens chat, arm aimer', 'sense? chat I have no sense, I bought a swarm', 'same sens since forever'],
    wrong: 1,
  },
  {
    id: 'wasPro',
    kind: 'question',
    about: 'deadwatch',
    text: '@{ch} were u actually pro',
    keywords: ['pro', 'overwatch', 'tank'],
    replies: [
      'I was pro chat, main tank, look it up',
      'pro, yes. still got it, watch',
      'pro? the prompter is a pro, yes',
    ],
    wrong: 2,
  },
  {
    id: 'whyDeadwatch',
    kind: 'question',
    about: 'deadwatch',
    text: 'why deadwatch',
    keywords: ['free', 'money', 'broke', 'tokens', 'save'],
    replies: ["dead watch? mine still ticks chat", "it's free chat, the tokens are not", 'saving money for the swarm'],
    wrong: 0,
  },
  {
    id: 'reload',
    kind: 'question',
    about: 'deadwatch',
    text: 'do u ever reload',
    keywords: ['reload', 'ten', 'ammo'],
    replies: ['ten in the mag chat, I count', "reload the game? it's loading chat", 'I reload when I feel it'],
    wrong: 1,
  },
  {
    id: 'playDeadwatch',
    kind: 'demand',
    about: 'any',
    text: '@{Ch} PLAY DEADWATCH',
    keywords: ['deadwatch', 'later', 'shoot'],
    wants: 'deadwatch',
    replies: [
      'deadwatch after this chat',
      'I shoot later, the guys need me',
      "deck watch? chat I'm not on a boat",
    ],
    wrong: 2,
  },
  {
    id: 'shootSomething',
    kind: 'demand',
    about: 'any',
    text: 'shoot something',
    keywords: ['shoot', 'deadwatch', 'later'],
    wants: 'deadwatch',
    replies: ["shoot? chat I'm not shooting a video", 'in a minute chat', 'after this prompt I shoot'],
    wrong: 0,
  },
  {
    id: 'missDeadwatch',
    kind: 'demand',
    about: 'any',
    text: '@{ch} when Deadwatch',
    keywords: ['deadwatch', 'later', 'tonight'],
    wants: 'deadwatch',
    replies: ['Deadwatch tonight, I promise', 'when? 1945, history was my best subject', 'after the next prompt chat'],
    wrong: 1,
  },
  {
    id: 'usedToBePro',
    kind: 'demand',
    about: 'any',
    text: 'you were a PRO play Deadwatch',
    keywords: ['deadwatch', 'pro', 'later'],
    wants: 'deadwatch',
    replies: ['pro of what, prompting?', 'I still got it, one second', 'let me finish this and I shoot'],
    wrong: 0,
  },
  {
    id: 'oneMatch',
    kind: 'demand',
    about: 'any',
    text: 'one match. thats all we ask.',
    keywords: ['match', 'deadwatch', 'later'],
    wants: 'deadwatch',
    replies: ['one match, then back to work', 'a match? we have no fire here', 'ask me again in ten'],
    wrong: 1,
  },

  // The terminals.
  {
    id: 'building',
    kind: 'question',
    about: 'code',
    text: '@{ch} what are you building',
    keywords: ['car', 'driving', 'roblox', 'game'],
    replies: [
      'a Roblox car game chat, driving',
      "building? I'm not a builder, I'm the boss",
      'a car game. the best one ever made',
    ],
    wrong: 1,
  },
  {
    id: 'howManyAgents',
    kind: 'question',
    about: 'code',
    text: 'how many agents is that',
    keywords: ['agents', 'guys', 'swarm', 'workers'],
    replies: [
      'all of them chat, the whole sweatshop',
      'every cubicle is full chat',
      "agents? I don't have an agent, I book myself",
    ],
    wrong: 2,
  },
  {
    id: 'whatModel',
    kind: 'question',
    about: 'code',
    text: 'what model is that',
    keywords: ['claude', 'opus', 'fable', 'model'],
    replies: ["model? I'm not a model chat, thank you though", "it's Claude chat, the main guy", "Claude. he's my guy"],
    wrong: 0,
  },
  {
    id: 'costSoFar',
    kind: 'question',
    about: 'money',
    text: 'how much has this cost so far',
    keywords: ['cost', 'grand', 'thousand', 'money', 'dollars'],
    replies: [
      "a few grand chat, it's a write-off", // "it's a write-off" is his money talk (research/prompts.md section 13)
      'the coast? the map has no coast chat',
      "I don't look at it. I can't look at it",
    ],
    wrong: 1,
  },
  {
    id: 'whatHarness',
    kind: 'question',
    about: 'code',
    text: 'what is a harness',
    keywords: ['harness', 'cards', 'judge', 'builder'],
    replies: [
      'the cards chat, builder then judge',
      "it's how the guys work, in order",
      "harness? I'm not going climbing chat",
    ],
    wrong: 2,
  },
  {
    id: 'didntTest',
    kind: 'question',
    about: 'code',
    text: 'U didnt even test car', // verbatim: research/chat.md, log 12-10 04:06:49
    keywords: ['test', 'playtest', 'tested', 'tester'],
    replies: ['test? I passed every test chat, genius', 'the tester card tests it chat', 'we test it live, on stream'],
    wrong: 0,
  },
  {
    id: 'whatIsGit',
    kind: 'question',
    about: 'code',
    text: 'do u know what git is',
    keywords: ['git', 'no', 'thing'],
    replies: [
      // "do the git thing" is his, verbatim on screen (research/prompts.md section 1, item 7); "no." is ours.
      'no. do the git thing',
      'get what? get money chat',
      'whatever git is, the guys do it',
    ],
    wrong: 1,
  },
  {
    id: 'whyFast',
    kind: 'question',
    about: 'money',
    text: 'why fast mode',
    keywords: ['fast', 'speed', 'time', 'money'],
    replies: [
      "time is money chat, fast is money",
      "I'm not pinching pennies on tokens",
      "fast? I haven't eaten chat, yes",
    ],
    wrong: 2,
  },
  {
    id: 'whatTester',
    kind: 'question',
    about: 'code',
    text: 'what does the tester card do',
    keywords: ['tester', 'bugs', 'tests', 'catches'],
    replies: [
      "tester? I don't test, I trust",
      'it catches the dumb bugs before chat does',
      'tests the logic chat, not the feel',
    ],
    wrong: 0,
  },
  {
    id: 'judgeOn',
    kind: 'question',
    about: 'code',
    text: '@{ch} is the judge on',
    keywords: ['judge', 'review', 'yes'],
    replies: [
      'judge is on chat, nobody ships slop',
      "judge me? don't judge me chat",
      'the judge reads everything, yes',
    ],
    wrong: 1,
  },
  {
    id: 'promptsDeep',
    kind: 'question',
    about: 'code',
    text: '@{ch} how many prompts deep are we',
    keywords: ['prompts', 'deep', 'hundred', 'many'],
    replies: [
      'too many chat. way too many',
      "like a hundred, we're cooking",
      "deep? the river isn't deep chat, the car drives on the bottom",
    ],
    wrong: 2,
  },
  {
    id: 'onBreak',
    kind: 'question',
    about: 'code',
    text: 'are the agents on break',
    keywords: ['break', 'working', 'work'],
    replies: [
      'break? nothing is broken chat. yet',
      'nobody is on break chat. nobody',
      "if they're on break I will know",
    ],
    wrong: 0,
  },
  {
    id: 'devNow',
    kind: 'question',
    about: 'code',
    text: 'are u a dev now',
    keywords: ['dev', 'prompter', 'prompt'],
    replies: [
      // "I'm not a dev" is his, verbatim on screen (research/prompts.md section 1, item 10)
      "I'm not a dev chat, I'm a prompter",
      "deaf? I can hear you chat, I'm not deaf",
      "I'm the conductor chat, not the band",
    ],
    wrong: 1,
  },
  {
    id: 'showCode',
    kind: 'demand',
    about: 'any',
    text: 'show the code', // look.md section 13's chat line
    keywords: ['code', 'agents', 'later'],
    wants: 'code',
    replies: ["code after this chat", "you don't want to see the code chat", 'code? the code word is swarm chat'],
    wrong: 2,
  },
  {
    id: 'swarmIt',
    kind: 'demand',
    about: 'any',
    text: 'SWARM IT',
    keywords: ['swarm', 'swarming', 'later'],
    wants: 'code',
    replies: ['swarm? there are no bees in the game chat', 'already swarming chat, relax', 'swarm is coming, wait'],
    wrong: 0,
  },
  {
    id: 'showAgents',
    kind: 'demand',
    about: 'any',
    text: 'SHOW THE AGENTS',
    keywords: ['agents', 'guys', 'later'],
    wants: 'code',
    replies: ["the guys are shy chat, soon", "agents? I'm my own agent chat", 'after this, you see the sweatshop'],
    wrong: 1,
  },

  // The game's builds.
  {
    id: 'releaseDate',
    kind: 'question',
    about: 'game',
    text: '@{ch} release date??',
    keywords: ['release', 'date', 'soon', 'publish', 'week'],
    replies: ['soon chat. soon soon', "when it's fun chat", 'release? I release the agents chat, yes'],
    wrong: 2,
  },
  {
    id: 'canWePlay',
    kind: 'question',
    about: 'game',
    text: '@{ch} can we play it',
    keywords: ['play', 'beta', 'link', 'soon'],
    replies: ["play? I'm playing chat, look", 'closed beta for chat soon, trust', "when it's done you all play"],
    wrong: 0,
  },
  {
    id: 'gameName',
    kind: 'question',
    about: 'game',
    text: 'whats the game called',
    keywords: ['called', 'name', 'last exit', 'vibeslop'],
    replies: [
      'the folder says VIBESLOP chat',
      'called? nobody called chat, check the inbox',
      "it's gonna be Last Exit",
    ],
    wrong: 1,
  },
  {
    id: 'onRoblox',
    kind: 'question',
    about: 'game',
    text: '@{ch} is it on roblox yet',
    keywords: ['roblox', 'not yet', 'publish', 'live'],
    replies: [
      "not yet chat, when it's clean",
      'it goes on Roblox when every bug is dead',
      "robux? I'm not buying robux right now chat",
    ],
    wrong: 2,
  },
  {
    id: 'reportBugs',
    kind: 'question',
    about: 'game',
    text: 'how do u report bugs',
    keywords: ['bug', 'report', 'say', 'press'],
    replies: [
      "report? I'm not reporting anyone chat",
      'I see it, I say it, the guys fix it',
      'I yell at it chat. it works',
    ],
    wrong: 0,
  },
  {
    id: 'addDog',
    kind: 'question',
    about: 'game',
    text: 'can u add a dog',
    keywords: ['dog', 'pet', 'yes'],
    replies: ['the dog is coming chat, trust', "docs? I don't read docs chat", 'dog is in the family, yes'],
    wrong: 1,
  },
  {
    id: 'multiplayer',
    kind: 'question',
    about: 'game',
    text: 'is it multiplayer',
    keywords: ['multiplayer', 'friends', 'online', 'solo'],
    replies: [
      'single player first chat, then friends',
      'four seats chat, bring friends',
      'multi? yeah I want to multi PC my PC',
    ],
    wrong: 2,
  },
  {
    id: 'favoritePart',
    kind: 'question',
    about: 'game',
    text: 'whats ur favorite part of the game',
    keywords: ['favorite', 'part', 'fun', 'cars'],
    replies: [
      'favorite agent? they all get fired equally',
      'the cars chat, always the cars',
      'the fun part is coming chat',
    ],
    wrong: 0,
  },
  {
    id: 'showGame',
    kind: 'demand',
    about: 'any',
    text: 'SHOW THE GAME',
    keywords: ['game', 'build', 'later', 'cooking'],
    wants: 'game',
    replies: ['the game is cooking chat, soon', 'show? this is the show chat', "when the build is ready you see it"],
    wrong: 1,
  },
  {
    id: 'showCars',
    kind: 'demand',
    about: 'any',
    text: 'SHOW THE CARS', // stream.md section 15's chat line
    keywords: ['cars', 'car', 'game', 'later'],
    wants: 'game',
    replies: ['cars in a minute chat', "the car guys aren't done chat", 'stars? the game is five stars chat'],
    wrong: 2,
  },
  {
    id: 'playYourGame',
    kind: 'demand',
    about: 'any',
    text: 'PLAY UR GAME',
    keywords: ['play', 'game', 'later'],
    wants: 'game',
    replies: ["play? I've been playing chat. with your hearts", 'after this prompt chat', 'I play it when it works'],
    wrong: 0,
  },

  // Anything, any time.
  {
    id: 'howAreYou',
    kind: 'question',
    about: 'any',
    text: 'how are u {ch}',
    keywords: ['good', 'great', 'fine', 'tired'],
    replies: ["good chat, cooking", 'who? who is you chat', 'tired but cooking'],
    wrong: 1,
  },
  {
    id: 'dinner',
    kind: 'question',
    about: 'any',
    text: 'whats for dinner',
    keywords: ['food', 'dinner', 'eat', 'order'],
    replies: ['I eat when the game ships', 'ordering something later chat', "winner? we're all winners chat"],
    wrong: 2,
  },
  {
    id: 'didYouSleep',
    kind: 'question',
    about: 'any',
    text: '@{ch} did u sleep',
    keywords: ['sleep', 'slept', 'hours', 'no'],
    replies: [
      'sheep? no sheep in the game chat. yet',
      'sleep is for people without agents',
      "like four hours chat, I'm fine",
    ],
    wrong: 0,
  },
  {
    id: 'sponsored',
    kind: 'question',
    about: 'money',
    text: 'is this sponsored',
    keywords: ['sponsor', 'ad', 'paid', 'no'],
    replies: [
      'no chat, I pay for all of this',
      'responsive? the UI is not responsive, no',
      'nobody pays me for this, I pay them',
    ],
    wrong: 1,
  },
  {
    id: 'readChat',
    kind: 'question',
    about: 'any',
    text: '@{ch} can u read chat',
    keywords: ['read', 'chat', 'yes', 'reading'],
    replies: ['I read everything chat', "I'm reading chat right now, hi", 'red? the car is red chat, yes'],
    wrong: 2,
  },
  {
    id: 'firstTime',
    kind: 'question',
    about: 'any',
    text: 'first time here, what is this stream',
    keywords: ['welcome', 'vibe', 'coding', 'game'],
    replies: [
      'first? we are first on the charts chat, yes',
      'welcome in, we vibe code a car game',
      'welcome. I yell, robots build. that is it',
    ],
    wrong: 0,
  },
  {
    id: 'whereMoney',
    kind: 'question',
    about: 'money',
    text: 'where does all the money go',
    keywords: ['tokens', 'agents', 'claude', 'swarm'],
    replies: ['into tokens chat, all of it', 'where does the car go? west chat. west', 'the swarm eats it chat'],
    wrong: 1,
  },
  {
    id: 'talkToChat',
    kind: 'demand',
    about: 'any',
    text: 'TALK TO CHAT',
    keywords: ['chat', 'talking', 'hi'],
    wants: 'cam',
    replies: ["I'm talking chat, hi", 'hi chat, I love chat', "chalk? I don't have chalk chat"],
    wrong: 2,
  },
  {
    id: 'facecam',
    kind: 'demand',
    about: 'any',
    text: 'FACECAM',
    keywords: ['cam', 'face', 'here'],
    wants: 'cam',
    replies: ['face? the car has no face chat. yet', 'the face is right there chat', 'you want the face? here'],
    wrong: 0,
  },
  {
    id: 'justChattingPls',
    kind: 'demand',
    about: 'any',
    text: 'just chatting pls',
    keywords: ['chatting', 'talk', 'later'],
    wants: 'cam',
    replies: ['five minutes chat, then we chat', 'chatting? Claude is chatting, yes', "we're chatting right now chat"],
    wrong: 1,
  },
]

/** Chat's reaction once an ask closes. */
export const ASK_OUTCOME_CHAT: Readonly<Record<AskOutcome, readonly string[]>> = {
  answered: [
    'he read it',
    'he read my comment holy', // verbatim: research/chat.md, log 12-10 08:05:43
    'W',
    'hesRight',
    'mhm',
    'he answered OOOO',
    'chat he reads',
  ],
  misread: [
    'he didnt read it', // stream.md section 7's chat line
    'thats not what he asked LOL',
    'HUH',
    'reading comprehension',
    'LOL',
    'what',
    'Classic',
    'read dumbass', // verbatim: research/prompts.md section 6 (chat on his screen)
  ],
  missed: [
    'read my message', // verbatim: research/chat.md, log 12-10 02:19:10
    '@{Ch} READ MY LOGS I BEG PLEASE', // verbatim: research/chat.md, log 12-10 02:37:35
    'ignored',
    'he never reads chat',
    'SAJ',
    'sadE',
    'ok then',
  ],
  demandMet: ['W', 'he listened', 'chat runs this stream', 'hesRight', 'OOOO', 'finally', 'EZ'],
  talkedOut: ['Copege', 'fine', 'mhm sure', 'excuses', 'ok buddy', 'Clueless', 'sez u'],
}

// ---------------------------------------------------------------------------------------------------------------------
// Handles for ordinary chatters. All made up; none is a viewer from the logs.

export const HANDLES: readonly string[] = [
  'swarmlord_9',
  'clankercomrade',
  'pegboard_pete',
  'tokenburner',
  'midpromptmike',
  'rageprompter88',
  'notadev_',
  'cubicle_phantom',
  'sweatshop_intern',
  'heckler_7',
  'gate3of3',
  'tposeenjoyer',
  'fogwallfan',
  'carinthevoid',
  'conedodger',
  'kickflipkid22',
  'stormchaser_44',
  'prairiedog9',
  'hornstuck',
  'debugduck',
  'lagspike_larry',
  'vibecheck3r',
  'slopenjoyer',
  'aurafarmer12',
  'cinema_andy',
  'fasterfaster',
  'pointless_paul',
  'jarvis_irl',
  'makenomistakes_',
  'nightshift_nate',
  'okayholdon',
  'twodoor4seater',
  'bonk_three',
  'fishgoesgulp',
  'wateriswatery',
  'gitthething',
  'subagent_steve',
  'pinchingpennies',
  'promptgodhood',
  'bronze_prompter',
  'chatisthisreal',
  'lurker9000',
  'frogfacts22',
  'mousenotrat',
  'coin_goblin',
  'tilted_tony',
  'zergrush_zoe',
  'sleepyclanker',
  'orangespark',
  'debtspiral',
  'juicebox_jim',
  'gachagremlin',
  'pluckyplinker',
  'deadwatch_andy',
  'headshot_hank',
  'reload_rita',
  'coverpeeker',
  'grandmasseatbelt',
  'packthegas',
  'nottheTV',
  'lastexit_lou',
  'boardmeeting',
  'smoothtransition',
  'hr_department',
  'unionrep_clanker',
  'contextwindow',
  'tokensmasher',
  'fastmode_frank',
  'brokie_no_more',
  '{chtag}watcher_2019',
  'fivegifted',
  'tts_enjoyer',
  'donogoblin',
  'readmydono',
  'firsttimechatter_',
  'quebec_lurker',
  'pixelpaws',
  'dustbunny88',
  'mintcondition',
  'velvetpancake',
  'cereal_first',
  'lukewarmtake',
  'sandwichstack',
  'moonbootz',
  'hotdogwater',
  'waffles4dinner',
  'drizzle_dan',
  'beanbag_ben',
  'jam_session',
  'popcorn_enjoyer',
  'gumdrop_gary',
  'snowcone_sam',
  'parkinglotpro',
  'roofrack',
  'duct_tape_dave',
]

// ---------------------------------------------------------------------------------------------------------------------
// Rainbow viewers: one arrives every 45 to 90 s and waits 20 s for a shout-out (stream.md section 7).
// (user, 2026-12-14) "make sure that the users with special names should sound like real Twitch usernames but they
// should also be something you can say and the model can pick up." So each name is two or three common English words
// run together the way a real handle is, lower case, with digits or an underscore that are written and never said
// (SPEC section 6). No two names share a word, and no word is one a recognizer hears in ordinary talk: the speech
// bench heard 'thank' as tank, 'faster' as toaster and 'actually' as cactus, so those words are out, and so are words a
// letter away from the streamer's own talk (honey/money, spoon/soon, comet/commit, crown/crowd).

export const RAINBOW_VIEWERS: readonly RainbowViewer[] = [
  {
    id: 'quietWaffle',
    name: 'quietwaffle',
    say: 'quiet waffle',
    arrive: ['quietwaffle checking in. very quietly', 'is the car game done yet'],
    shouted: ['HE SAID QUIET WAFFLE', 'ok now im loud OOOO'],
    ignored: ['stayed quiet. like always o7'],
    chatShouted: ['W waffle', 'waffle got noticed OOOO'],
    chatIgnored: ['waffle went back to being quiet SAJ'],
    pasta: 'I am quietwaffle. I do not type in caps. I do not spam. I watch the swarm and eat my waffle. FASTER.',
  },
  {
    id: 'velvetGoose',
    name: 'velvetgoose',
    say: 'velvet goose',
    arrive: ['HONK', 'velvetgoose has landed. HONK'],
    shouted: ['HONK HONK HONK', 'he said velvet goose in 4k'],
    ignored: ['the goose flies south o7'],
    chatShouted: ['HONK', 'W goose'],
    chatIgnored: ['goose left SAJ'],
    pasta: 'HONK. This is the velvet goose. Every agent gets one honk per merge conflict. HONK. Make no mistakes.',
  },
  {
    id: 'pickleBaron',
    name: 'pickle_baron',
    say: 'pickle baron',
    arrive: ['pickle baron in chat OOOO', 'i bring pickles and advice'],
    shouted: ['HE SAID PICKLE BARON LMAO', 'PICKLE BARON RECOGNIZED'],
    ignored: ['read my name buddy SAJ'],
    chatShouted: ['WW BARON', 'pickle gang OOOO'],
    chatIgnored: ['the baron has left the court o7'],
    pasta:
      'By order of the Pickle Baron every agent gets one (1) pickle and zero (0) breaks. Swarm it. This is the law.',
  },
  {
    id: 'tidalBiscuit',
    name: 'tidalbiscuit',
    say: 'tidal biscuit',
    arrive: ['tidalbiscuit washing in', 'first time chatting, long time lurking'],
    shouted: ['THE BISCUIT HAS BEEN SEEN', 'NO WAY HE SAID IT'],
    ignored: ['back out to sea then'],
    chatShouted: ['W biscuit', 'biscuit got noticed OOOO'],
    chatIgnored: ['biscuit washed away o7'],
    pasta: 'The tide comes in. The tide goes out. The car still has no wheels. The biscuit remains. FASTER.',
  },
  {
    id: 'lemonWizard',
    name: 'lemonwizard',
    say: 'lemon wizard',
    arrive: ['the lemon wizard has arrived', 'i cast sour on the bugs'],
    shouted: ['the wizard is pleased', 'LEMON WIZARD OOOO'],
    ignored: ['the wizard vanishes in a puff of citrus'],
    chatShouted: ['W wizard', 'magic OOOO'],
    chatIgnored: ['wizard teleported out o7'],
    pasta: 'I am the Lemon Wizard and I cast SWARM. It is super effective. The car is now 40 cars. Make no mistakes.',
  },
  {
    id: 'rustyAnchor',
    name: 'rustyanchor44',
    say: 'rusty anchor',
    arrive: ['rustyanchor44 dropping in', 'been here since the tank days'],
    shouted: ['RUSTY ANCHOR SAID OOOO', 'i can retire now'],
    ignored: ['sinking slowly o7'],
    chatShouted: ['W anchor', 'OG noticed'],
    chatIgnored: ['anchor sank o7'],
    pasta:
      'I have watched this man since before the agents had jobs. I will watch him until the agents unionize. Anchor.',
  },
  {
    id: 'cosmicTurnip',
    name: 'cosmic_turnip',
    say: 'cosmic turnip',
    arrive: ['cosmic_turnip from orbit', 'the turnip is watching'],
    shouted: ['THE TURNIP IS SEEN', 'he said cosmic turnip LOL'],
    ignored: ['back to orbit then'],
    chatShouted: ['W turnip', 'turnip gang'],
    chatIgnored: ['turnip drifted off o7'],
    pasta: 'One turnip. Infinite space. Zero shout-outs. Until today. The cosmic turnip thanks you, swarm lord.',
  },
  {
    id: 'marblePanda',
    name: 'marblepanda',
    say: 'marble panda',
    arrive: ['marblepanda rolling in', 'panda here, chewing bamboo, watching agents'],
    shouted: ['PANDA NOTICED OOOO', 'he said marble panda omg'],
    ignored: ['panda rolled away'],
    chatShouted: ['W panda', 'panda OOOO'],
    chatIgnored: ['panda went to sleep o7'],
    pasta: 'Marble panda here. I have no thumbs and I still prompt better than the judge. Bamboo for the agents.',
  },
  {
    id: 'thunderTeacup',
    name: 'thunderteacup',
    say: 'thunder teacup',
    arrive: ['thunderteacup brewing', 'tea is ready, is the game ready'],
    shouted: ['THE TEACUP RATTLES', 'THUNDER TEACUP OOOO'],
    ignored: ['tea went cold'],
    chatShouted: ['W teacup', 'tea time OOOO'],
    chatIgnored: ['teacup cracked o7'],
    pasta: 'A storm in a teacup. That is what they called this stream. The teacup says: swarm it anyway.',
  },
  {
    id: 'grumpyBadger',
    name: 'grumpybadger_9',
    say: 'grumpy badger',
    arrive: ['grumpybadger_9 here. not happy. still watching', 'fix the horn'],
    shouted: ['ok fine im happy now', 'GRUMPY BADGER SMILES'],
    ignored: ['knew it. grumpy forever'],
    chatShouted: ['W badger', 'badger cracked a smile'],
    chatIgnored: ['badger stays grumpy o7'],
    pasta:
      'I am grumpy. I am a badger. I watched the wheels fall off nine times. I will watch a tenth. Fix the horn.',
  },
  {
    id: 'brassKettle',
    name: 'brasskettle',
    say: 'brass kettle',
    arrive: ['brasskettle whistling', 'kettle is on, chat'],
    shouted: ['THE KETTLE WHISTLES', 'brass kettle said OOOO'],
    ignored: ['kettle boiled dry'],
    chatShouted: ['W kettle', 'kettle OOOO'],
    chatIgnored: ['kettle went quiet o7'],
    pasta: 'Fweeeeeeeee. That is the kettle. The kettle says the build is done. The kettle lies. Fweeeeeeeee.',
  },
  {
    id: 'silverMoose',
    name: 'silvermoose',
    say: 'silver moose',
    arrive: ['silvermoose from up north', 'moose in chat'],
    shouted: ['THE MOOSE IS SEEN', 'silver moose said OOOO'],
    ignored: ['moose walks back into the forest'],
    chatShouted: ['W moose', 'moose OOOO'],
    chatIgnored: ['moose left o7'],
    pasta: 'A silver moose watches from the treeline. It does not judge your prompts. It judges your bets.',
  },
  {
    id: 'mapleMoon',
    name: 'maplemoon',
    say: 'maple moon',
    arrive: ['maplemoon, love from up north', 'is this the robot yelling stream'],
    shouted: ['HE SAID MAPLE MOON', 'telling everyone at school'],
    ignored: ['ok then. maple out'],
    chatShouted: ['W maple', 'syrup gang'],
    chatIgnored: ['maple set o7'],
    pasta: 'My dad asked what {Ch} does for a living. I said he yells at robots until they build a car. Dad said same.',
  },
  {
    id: 'gentleTornado',
    name: 'gentletornado',
    say: 'gentle tornado',
    arrive: ['gentletornado spinning in softly', 'hi chat waga'],
    shouted: ['THE TORNADO IS NOT GENTLE NOW', 'gentle tornado OOOO'],
    ignored: ['blowing away quietly'],
    chatShouted: ['W tornado', 'spin OOOO'],
    chatIgnored: ['tornado calmed down o7'],
    pasta: 'I am a gentle tornado. I pick up one bug at a time and put it somewhere nicer. Nobody thanks the tornado.',
  },
  {
    id: 'pocketDragon',
    name: 'pocketdragon',
    say: 'pocket dragon',
    arrive: ['pocketdragon breathing small fire', 'tiny dragon, big opinions'],
    shouted: ['THE DRAGON ROARS (quietly)', 'pocket dragon OOOO'],
    ignored: ['back in the pocket'],
    chatShouted: ['W dragon', 'dragon OOOO'],
    chatIgnored: ['dragon went back in the pocket o7'],
    pasta: 'Rawr. I am a pocket dragon. I hoard tokens. Not money. Tokens. Fast mode is my treasure. Rawr.',
  },
  {
    id: 'midnightBagel',
    name: 'midnightbagel',
    say: 'midnight bagel',
    arrive: ['midnightbagel, it is 3am here', 'eating a bagel, watching a swarm'],
    shouted: ['WORTH STAYING UP', 'midnight bagel OOOO'],
    ignored: ['going to bed then'],
    chatShouted: ['W bagel', 'bagel gang'],
    chatIgnored: ['bagel went to sleep o7'],
    pasta: 'It is 3am. I have work in 5 hours. I am watching a man fire a robot for making a grey box. Worth it.',
  },
  {
    id: 'crispyFalcon',
    name: 'crispyfalcon',
    say: 'crispy falcon',
    arrive: ['crispyfalcon swooping in', 'falcon eyes on the bugs'],
    shouted: ['FALCON SPOTTED', 'crispy falcon said OOOO'],
    ignored: ['flying off'],
    chatShouted: ['W falcon', 'falcon OOOO'],
    chatIgnored: ['falcon flew away o7'],
    pasta: 'The falcon sees everything. The falcon saw the car fall through the floor. The falcon said nothing.',
  },
  {
    id: 'noodlePilot',
    name: 'noodlepilot',
    say: 'noodle pilot',
    arrive: ['noodlepilot cleared for landing', 'slurping noodles watching agents'],
    shouted: ['IM SHAKING', 'NOODLE PILOT OOOO'],
    ignored: ['noodles got cold anyway'],
    chatShouted: ['W pilot', 'smooth landing'],
    chatIgnored: ['pilot took off o7'],
    pasta: 'This is your noodle pilot speaking. We are cruising at 128 agents. Please keep your prompts in the tray.',
  },
  {
    id: 'bubbleWalrus',
    name: 'bubblewalrus',
    say: 'bubble walrus',
    arrive: ['bubblewalrus surfacing', 'walrus in the chat'],
    shouted: ['THE WALRUS RISES', 'bubble walrus OOOO'],
    ignored: ['back under the ice'],
    chatShouted: ['W walrus', 'walrus OOOO'],
    chatIgnored: ['walrus sank o7'],
    pasta: 'I am the bubble walrus. I blow bubbles. Each bubble is a bug. The agents pop them. More bubbles appear.',
  },
  {
    id: 'jellyFarmer',
    name: 'jellyfarmer',
    say: 'jelly farmer',
    arrive: ['jellyfarmer here, harvest went fine', 'howdy chat'],
    shouted: ['THE FARMER IS SEEN', 'jelly farmer OOOO'],
    ignored: ['back to the fields'],
    chatShouted: ['W farmer', 'farmer OOOO'],
    chatIgnored: ['farmer went home o7'],
    pasta: 'Out on the jelly farm we do not swarm. One farmer. One agent. Make no mistakes. Then we swarm.',
  },
  {
    id: 'mangoMonk',
    name: 'mangomonk',
    say: 'mango monk',
    arrive: ['mangomonk meditating on the build', 'peace be with the agents'],
    shouted: ['the monk is at peace', 'MANGO MONK OOOO'],
    ignored: ['the monk returns to silence'],
    chatShouted: ['W monk', 'peace OOOO'],
    chatIgnored: ['monk left quietly o7'],
    pasta: 'The mango monk has meditated for 40 days. The answer is clear. The judge must run after every swarm.',
  },
  {
    id: 'royalPenguin',
    name: 'royalpenguin',
    say: 'royal penguin',
    arrive: ['royalpenguin sliding in', 'cold where i am, hot in chat'],
    shouted: ['PENGUIN RECOGNIZED', 'royal penguin OOOO'],
    ignored: ['sliding away'],
    chatShouted: ['W penguin', 'penguin OOOO'],
    chatIgnored: ['penguin slid off o7'],
    pasta: 'Penguins do not code. Penguins do not gamble. Penguins watch this stream every night anyway. Waddle on.',
  },
  {
    id: 'cherryHammer',
    name: 'cherryhammer',
    say: 'cherry hammer',
    arrive: ['cherryhammer bringing the heat', 'hammer time chat'],
    shouted: ['THE HAMMER DROPS', 'cherry hammer said OOOO'],
    ignored: ['hammer goes back in the toolbox'],
    chatShouted: ['W hammer', 'BONK OOOO'],
    chatIgnored: ['hammer left o7'],
    pasta: 'Every bug is a nail. Every nail meets the cherry hammer. Make no mistakes. Bring a bigger hammer.',
  },
  {
    id: 'lazyHippo',
    name: 'lazyhippo',
    say: 'lazy hippo',
    arrive: ['lazyhippo, too tired to type much', 'hi'],
    shouted: ['the hippo got up for this', 'LAZY HIPPO OOOO'],
    ignored: ['ok going back to my nap'],
    chatShouted: ['W hippo', 'hippo woke up'],
    chatIgnored: ['hippo fell asleep o7'],
    pasta: 'I am a lazy hippo. I let the agents do everything. I am basically {Ch}. Swarm it. Nap time.',
  },
  {
    id: 'turboLlama',
    name: 'turbollama7',
    say: 'turbo llama',
    arrive: ['turbollama7 zooming in', 'llama at full speed'],
    shouted: ['TURBO LLAMA OOOO', 'the llama spits with joy'],
    ignored: ['llama zooms off'],
    chatShouted: ['W llama', 'llama OOOO'],
    chatIgnored: ['llama ran off o7'],
    pasta: 'Turbo llama does not walk. Turbo llama runs fast mode. Turbo llama burns 500 dollars a minute. Worth it.',
  },
  {
    id: 'tofuBandit',
    name: 'tofubandit',
    say: 'tofu bandit',
    arrive: ['tofubandit sneaking in', 'stealing your tokens, one at a time'],
    shouted: ['CAUGHT RED HANDED', 'tofu bandit OOOO'],
    ignored: ['the bandit escapes'],
    chatShouted: ['W bandit', 'bandit OOOO'],
    chatIgnored: ['bandit got away o7'],
    pasta:
      'I am the tofu bandit. I steal nothing. I leave tofu. Every merge conflict has tofu in it now. You are welcome.',
  },
  {
    id: 'orbitMuffin',
    name: 'orbit_muffin',
    say: 'orbit muffin',
    arrive: ['orbit_muffin, transmitting from space', 'muffin in orbit'],
    shouted: ['MUFFIN HAS LANDED', 'orbit muffin OOOO'],
    ignored: ['muffin lost signal'],
    chatShouted: ['W muffin', 'muffin OOOO'],
    chatIgnored: ['muffin left orbit o7'],
    pasta: 'Houston, this is orbit muffin. The swarm is visible from space. Repeat, the swarm is visible from space.',
  },
  {
    id: 'paperFortress',
    name: 'paperfortress',
    say: 'paper fortress',
    arrive: ['paperfortress defending the stream', 'my walls are paper, my heart is steel'],
    shouted: ['THE FORTRESS STANDS', 'paper fortress OOOO'],
    ignored: ['the fortress folds'],
    chatShouted: ['W fortress', 'fortress OOOO'],
    chatIgnored: ['fortress crumpled o7'],
    pasta:
      'The paper fortress has stood for 40 streams. It cannot stop rain. It cannot stop bugs. It can stop nothing.',
  },
  {
    id: 'denimWolf',
    name: 'denimwolf',
    say: 'denim wolf',
    arrive: ['denimwolf, lone wolf energy', 'howl'],
    shouted: ['AWOOOO', 'denim wolf said OOOO'],
    ignored: ['lone wolf it is'],
    chatShouted: ['AWOOO', 'W wolf'],
    chatIgnored: ['wolf left the pack o7'],
    pasta: 'A lone wolf in denim. I do not swarm. I never swarm. The pack swarms. I watch. AWOOO.',
  },
  {
    id: 'mondayCoffeeClub',
    name: 'mondaycoffeeclub',
    say: 'monday coffee club',
    arrive: ['mondaycoffeeclub reporting in', 'first coffee, first swarm'],
    shouted: ['THE CLUB IS IN SESSION', 'monday coffee club OOOO'],
    ignored: ['club meeting adjourned'],
    chatShouted: ['W club', 'coffee OOOO'],
    chatIgnored: ['club closed early o7'],
    pasta: 'Welcome to the Monday Coffee Club. Rule one: no shipping on Monday. Rule two: swarm it anyway.',
  },
  {
    id: 'sundayPizzaGhost',
    name: 'sundaypizza_ghost',
    say: 'sunday pizza ghost',
    arrive: ['sundaypizza_ghost haunting chat', 'boo. is there pizza'],
    shouted: ['THE GHOST IS SEEN', 'sunday pizza ghost OOOO'],
    ignored: ['vanishing again'],
    chatShouted: ['W ghost', 'spooky OOOO'],
    chatIgnored: ['ghost faded out o7'],
    pasta: 'I died waiting for the car game to ship. Now I haunt this chat. Boo. Swarm it. Boo.',
  },
]

/** Chat around any rainbow viewer: when the name lights up, when it is shouted out, when it leaves unanswered. */
export const RAINBOW_CHAT: Readonly<Record<RainbowBeat, readonly string[]>> = {
  arrives: [
    'RAINBOW NAME OOOO',
    'who is that',
    'rainbow guy',
    'paint name OOOO',
    'shout him out',
    'OOOO',
    'look at the name',
    'W',
    'HUH',
  ],
  shouted: ['W shoutout', 'say my name next', 'mhm', 'he reads chat OOOO', '{chemote}L', 'WW', 'me next', 'OOOO'],
  ignored: [
    'he ignored the rainbow guy NAHH',
    'not even a shoutout',
    '10 page speech no shoutout', // verbatim: research/chat.md, log 12-11 03:19:48
    'SAJ',
    'NAHH',
    'he left',
    'sadE',
    'o7',
  ],
}

/** What chat does with each outcome a shout-out can draw (stream.md section 7). */
export const SHOUTOUT_CHAT: Readonly<Record<ShoutOutcome, readonly string[]>> = {
  giftSubs: ['GIFTED OOOO', 'WW GIFTER', '{chemote}L', 'thank you king', 'i got one OOOO', 'who got one', 'W'],
  donation: ['DONO OOOO', 'NAHH', 'big dono', 'W', 'OOOO', 'he paid for the shoutout LOL'],
  raid: ['RAID OOOO', 'welcome raiders', 'hi raiders waga', 'where are they from LOL', 'BAND', 'hi new people'],
  hypeTrain: ['HYPE TRAIN', 'BAND', 'OOOO', 'choo choo', 'LEVEL 2', 'BAND BAND BAND'],
  copypasta: ['LOL', 'copy that', 'PASTA', 'LO', 'NAHH', 'save that'],
}

// ---------------------------------------------------------------------------------------------------------------------
// Money: subs, gifts and donations. Alerts are our own words, not his channel bot's (SPEC section 10).

/**
 * The alert rows chat shows. {name} is who did it, {count} how many subs or raiders, {months} a sub's months, {to} a
 * gift's receiver, {amount} dollars.
 */
export const ALERT_TEXT: Readonly<Record<AlertKind, string>> = {
  prime: '{name} subscribed with Prime',
  primeRenew: '{name} resubscribed with Prime for {months} months',
  sub: '{name} subscribed',
  resub: '{name} resubscribed for {months} months',
  gift: '{name} gifted a sub to {to}',
  giftBomb: '{name} is gifting {count} subs to chat',
  watchStreak: '{name} has watched {count} streams in a row',
  donation: '{name} donated ${amount}',
  giftSubs: '{name} gifted {count} subs',
  raid: '{name} is raiding with {count} viewers',
  hypeTrain: 'Hype train! {name} started it',
}

/**
 * How often each kind of sub alert stands for the subs money coming in (research/chat.md, Dec 13-14: Prime is 77% of
 * subs, gifts came in 45 bombs of mostly 1 to 5, 220 watch streaks against 1,718 subs).
 */
export const SUB_ALERT_WEIGHTS: Readonly<Record<SubKind, number>> = {
  prime: 0.3,
  primeRenew: 0.34,
  sub: 0.05,
  resub: 0.11,
  gift: 0.04,
  giftBomb: 0.04,
  watchStreak: 0.12,
}

/**
 * The message a viewer attaches to a resub, shown and read aloud by text-to-speech. Some echo his catchphrases
 * ("do the git thing", "pinching pennies"; research/prompts.md section 10), the way his viewers quote him back.
 */
export const RESUB_MESSAGES: readonly string[] = [
  'happy {months} months juicer. swarm it',
  'tell claude to make no mistakes this month',
  '{months} months and the car still has no wheels',
  'been here since the tank days and now we prompt. what a time',
  'subbed with prime just to say FASTER',
  'my mom thinks im learning to code from this',
  'tell the agents i said hi. and to get back to work',
  'can you make claude say my name',
  'pls do the git thing',
  'i fixed the horn bug in my head, you are welcome',
  'still waiting on the release date',
  'gacha gamblor owes me 40 balls',
  '{months} months of watching you fire robots',
  'say hi to grandma on the roof',
  'my resub message is: GAMBA',
  'can you tell claude im his real owner',
  'i have been a sub longer than the agents have had jobs',
  'every month i resub, every month the map gets bigger',
  '{ch} please play the game you made, just once',
  'tell the judge im proud of him',
  '{months} months. no shoutout. ever. its fine',
  'stop pinching pennies on tokens buddy',
  'the car game is the best car game i have seen today',
  'resubbing so the agents can eat',
  'happy {months}. im a dev now. i say swarm it at work',
  'my boss asked what a sweatshop is. i sent him this stream',
  'love from quebec',
  'jarvis, read my resub',
]

/** Donations, each read aloud by text-to-speech, with chat's reply to that one. */
export const DONATIONS: readonly Donation[] = [
  // stream.md section 15's example
  { id: 'backflip', size: 'small', about: 'any', tts: 'do a backflip', chat: ['LOL', 'DO IT'] },
  {
    id: 'noMistakes',
    size: 'small',
    about: 'code',
    tts: 'tell claude make no mistakes',
    chat: ['make no mistakes', 'hesRight dono'],
  },
  { id: 'faster', size: 'small', about: 'code', tts: 'FASTER', chat: ['FASTER', 'LOL'] },
  { id: 'oneMoreSpin', size: 'small', about: 'gacha', tts: 'one more spin. trust me.', chat: ['GAMBA', 'trust'] },
  {
    id: 'clanker',
    size: 'small',
    about: 'code',
    tts: 'clanker clanker clanker clanker clanker',
    chat: ['LOL', 'Nerd'],
  },
  {
    id: 'useGit',
    size: 'small',
    about: 'code',
    tts: 'heckler here. use git.',
    chat: ['HECKLER Alarm', 'hesRight dono'],
  },
  {
    id: 'consultant',
    size: 'small',
    about: 'code',
    tts: 'chat calls me a heckler. I prefer consultant.',
    chat: ['HECKLER', 'LOL'],
  },
  {
    id: 'lightbulb',
    size: 'small',
    about: 'code',
    tts: 'how many agents does it take to change a lightbulb? all of them. it is still dark.',
    chat: ['LOL', 'Aware'],
  },
  { id: 'seatbelt', size: 'small', about: 'game', tts: 'grandma deserves a seatbelt', chat: ['hesRight dono', 'LOL'] },
  { id: 'lunchMoney', size: 'small', about: 'gacha', tts: 'this is my lunch money. spin.', chat: ['GAMBA', 'Aware'] },
  { id: 'behindYou', size: 'small', about: 'deadwatch', tts: 'behind you', chat: ['hesRight', 'LOL'] },
  {
    id: 'reload',
    size: 'small',
    about: 'deadwatch',
    tts: 'reload. you have one bullet.',
    chat: ['LOL', 'he never reloads'],
  },
  { id: 'scaryVoice', size: 'small', about: 'any', tts: 'say swarm it in your scariest voice', chat: ['DO IT', 'LOL'] },
  { id: 'dogDrives', size: 'small', about: 'game', tts: 'the dog should drive', chat: ['hesRight dono', 'W dog'] },
  { id: 'firstDono', size: 'small', about: 'any', tts: 'first dono ever, please say my name', chat: ['{chemote}L', 'W'] },
  {
    id: 'codingClass',
    size: 'small',
    about: 'code',
    tts: 'my mom thinks this is a coding class',
    chat: ['LOL', 'it is'],
  },
  { id: 'eatGit', size: 'small', about: 'code', tts: 'what is a git and can I eat it', chat: ['LOL', 'Nerd'] },
  {
    // About the code, where chat's own "PUT THE GACHA UP" is asked: on a gacha stream it is never said (LINE_NEEDS).
    id: 'gachaBack',
    size: 'small',
    about: 'code',
    tts: 'put the gacha back up, I am begging',
    chat: ['hesRight dono', 'GAMBA'],
  },
  {
    id: 'onBreak',
    size: 'small',
    about: 'code',
    tts: 'the agents are on break. I can see them.',
    chat: ['CAUGHT', 'LOL'],
  },
  {
    id: 'seniorDev',
    size: 'medium',
    about: 'code',
    tts: 'senior dev here. you are doing everything wrong. please never stop.',
    chat: ['Nerd', 'hesRight dono'],
  },
  {
    id: 'accountant',
    size: 'medium',
    about: 'money',
    tts: 'turn off fast mode. love, your accountant',
    chat: ['hesRight dono', 'Aware'],
  },
  {
    id: 'catCar',
    size: 'medium',
    about: 'game',
    tts: 'name a car after my cat. her name is Mochi.',
    chat: ['W Mochi', 'mhm'],
  },
  {
    id: 'testerRaise',
    size: 'medium',
    about: 'code',
    tts: 'this one is for the tester card. give it a raise.',
    chat: ['W tester', 'LOL'],
  },
  {
    id: 'qaWheels',
    size: 'medium',
    about: 'game',
    tts: 'I work in QA. I see the wheels. I feel the wheels. fix the wheels.',
    chat: ['QA dono', 'LOL'],
  },
  {
    id: 'jumpRamp',
    size: 'medium',
    about: 'game',
    tts: 'add a jump ramp. thats the whole dono',
    chat: ['hesRight dono', 'mhm'],
  },
  {
    id: 'threeLegendaries',
    size: 'medium',
    about: 'gacha',
    tts: 'I watched you miss three legendaries in a row and I needed to be part of it',
    chat: ['LOL', 'Aware'],
  },
  {
    id: 'codeIsContent',
    size: 'medium',
    about: 'code',
    tts: 'chat is wrong. the code is the content.',
    chat: ['sez u', 'NAHH'],
  },
  {
    id: 'bossThinks',
    size: 'medium',
    about: 'any',
    tts: 'my boss thinks I am working. I am watching you work. same thing.',
    chat: ['LOL', 'relatable'],
  },
  { id: 'promoteJudge', size: 'medium', about: 'code', tts: 'promote the judge', chat: ['hesRight dono', 'W judge'] },
  {
    id: 'neverForget',
    size: 'medium',
    about: 'game',
    tts: 'I was here when the wheels came off. never forget.',
    chat: ['o7', 'never forget'],
  },
  {
    id: 'sendToWar',
    size: 'big',
    about: 'code',
    // Echoes his post "EVERY "SWARM" FEELS LIKE IM SENDING PEOPLE TO WAR" (research/chat.md, @xQc, Dec 11, verbatim).
    tts: 'for the swarm. send them to war.',
    chat: ['OOOO', 'SWARM IT'],
  },
  {
    id: 'pizzaAgents',
    size: 'big',
    about: 'code',
    tts: 'buy the agents a pizza. they earned it. except the one who made grandma T-pose.',
    chat: ['LOL', 'W'],
  },
  {
    id: 'pizzaShop',
    size: 'big',
    about: 'game',
    tts: 'I own a pizza shop. this is from the shop. make the car deliver pizza.',
    chat: ['W pizza', 'DLC'],
  },
  { id: 'oneBall', size: 'big', about: 'gacha', tts: 'big bet. one ball. I want to see it.', chat: ['GAMBA', 'MONKA'] },
  {
    id: 'tenSeconds',
    size: 'big',
    about: 'money',
    tts: 'this covers about ten seconds of fast mode. use them well.',
    chat: ['Aware', 'LOL'],
  },
  {
    id: 'shipIt',
    size: 'huge',
    about: 'game',
    tts: 'ship the game. that is the whole message. ship it.',
    chat: ['SHIP IT', 'NAHH'],
  },
  {
    id: 'fillCubicles',
    size: 'huge',
    about: 'code',
    tts: 'for the sweatshop. fill every cubicle.',
    chat: ['OOOO', 'BAND'],
  },
  { id: 'jackpotOrBust', size: 'huge', about: 'gacha', tts: 'jackpot or bust. no pressure.', chat: ['MONKA', 'GAMBA'] },
  {
    id: 'scaredStudio',
    size: 'huge',
    about: 'code',
    tts: 'I run a game studio. we are scared. please stop.',
    chat: ['LOL', 'NAHH'],
  },
]

/** Chat around money events. */
export const MONEY_CHAT: Readonly<Record<MoneyBeat, readonly string[]>> = {
  sub: ['{chemote}L', 'W', 'welcome to the jungle', 'WW', '{chemote}LL', 'new sub OOOO'],
  resub: ['{months} months OOOO', 'OG', '{chemote}L', 'W', 'veteran', 'respect'],
  giftSmall: ['W gifter', '{chemote}L', 'thank you king', 'gifted OOOO', 'W'],
  giftBomb: ['GIFT BOMB', 'WW GIFTER', 'OOOO', 'i got one', 'who got one', 'BAND', '{count} OOOO', '{chemote}L {chemote}L {chemote}L'],
  donation: [
    'hesRight dono', // verbatim: research/chat.md, log 12-09 00:32:26 ("the most common form")
    'Nerd thanks dono', // verbatim: research/chat.md, log 12-09 02:04:39
    'dev dono OMEGALUL', // verbatim: research/chat.md, log 12-09 02:51:24
    'do what tts said', // verbatim: research/chat.md, log 12-10 05:59:43
    'W dono',
    'LOL',
  ],
  // '${amount}' is a dollar sign before the {amount} placeholder, not a template literal.
  bigDonation: ['NAHH', 'OOOO', '${amount} OOOO', 'BIG DONO', 'WW', 'he is rich LOL', 'BAND'],
  tts: [
    'turn off tts Nerd', // verbatim: research/chat.md, log 12-12 00:52:40
    "SHUT UP DONO , YOU AREN'T FUNNY -", // verbatim: research/chat.md, log 12-09 01:50:57
    'ANYMORE ADVICE DONOS? HOLDD', // verbatim: research/chat.md, log 12-09 01:52:41
    'READ MY DONO Sadeg', // verbatim: research/chat.md, log 12-10 04:26:58
    'WE NEED TTS FASTER', // verbatim: research/chat.md, log 12-12 04:21:05
    'TTS said swarm it LO',
    'LOL',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// A guest's event as chat sees it (stream.md section 13). Chat stays friendly toward every guest and names none of them
// here, because any guest on the roster may be the one on call: GUEST_EVENT_CHAT at the end names the one who came.

export const GUEST_CHAT: Readonly<Record<GuestBeat, readonly string[]>> = {
  arrive: [
    'WW OVERLORDS', // verbatim: research/chat.md, log 12-13 23:39:53 (x40)
    'Cinema PROMPTVENGERS', // verbatim: research/chat.md, log 12-13 23:38:19
    'mutiny incoming MONKA',
    'OOOO',
    'free tokens OOOO',
    'BAND',
    'PagMan',
  ],
  visit: [
    'OP SPELLS OOOO', // verbatim: research/chat.md, log 12-14 00:07:25
    'take notes chat',
    'class is in session',
    'he is actually listening',
    'prompt school',
    'mhm',
    'the guest is so calm LOL',
    'judge step mhm',
    'spellbook unlocked OOOO',
    'AURA',
    'swarm or zerg MONKA',
    'chat behave we have a guest',
    'OOOO',
    'hesRight',
  ],
  answered: ['he answered OOOO', 'W', 'prompt lord', 'hesRight', 'teachers pet LOL', 'mhm', 'good student'],
  missed: ['answer them buddy', 'HE IGNORED THE GUEST', 'NAHH', 'Aware', 'read chat', 'they asked you something'],
  leave: [
    'WW', // the busiest message as the real call ended (research/chat.md, measured: 131 in that minute)
    'o7',
    'WW OVERLORDS',
    'come back tomorrow',
    'class dismissed',
    '{chemote}L',
    'W',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// The start and end of a stream day.

export const SESSION_CHAT: Readonly<Record<SessionBeat, readonly string[]>> = {
  opening: [
    'OOOO HE IS HERE',
    'waga chat',
    'what are we cooking today',
    'clauding ITS TIME',
    'hi {ch}',
    'first',
    'gacha first or code first HUH',
    'LETS GO',
    'is the game done',
    '{chemote}L',
  ],
  closing: [
    'o7',
    'gn',
    'WW stream',
    'same time tomorrow',
    'GOTY tomorrow Clueless',
    'peak',
    // His day 3 outro, verbatim as quoted in a fan recap (research/chat.md, "Lines others typed out from clips").
    "and remember, don't use your brain. use AI. bye.",
    '{chemote}L',
  ],
  deadStream: ['o7', 'dead stream', 'chat left', 'LOL', 'Aware', 'and he is gone'],
}

// ---------------------------------------------------------------------------------------------------------------------
// The Say box: what xQc says to chat when a keyboard player mashes to talk (stream.md section 8). Written for the game
// in his manner (research/chat.md, "Speech patterns for the caricature": "Chat," first, bursts of repetition, cooking
// words, the agents as a company, money bluffs). None is a quote. Each fits one 60-character Say line.

/** What is on stream, at the grain the Say box changes its lines. */
export type SayScene = 'empty' | 'code' | 'gacha' | 'deadwatch' | 'game' | 'chatting' | 'inbox'

export const SAY_LINES: Readonly<Record<SayScene, readonly string[]>> = {
  empty: [
    'chat give me one second, setting up the setup',
    'okay okay okay, what are we putting up chat',
    'chat, the box. the box is the content. trust',
    'wait wait wait, is the screen on? chat?',
    'we are live? we are LIVE. okay. okay okay',
    'chat relax, relax, the stream is loading in my head',
    'hold on chat, I am picking the vibe for today',
  ],
  code: [
    'chat look at the agents. LOOK at them. cooking',
    'okay this one is cooking, this one is cooking HARD',
    'chat I am the CEO and these are my employees',
    'get back to work. everybody back to work',
    'it compiles chat. it COMPILES. we are so back',
    'chat if this works I am a genius. if not, Claude',
    'smooth transition. very smooth. trust the process',
    'chat I do not read code. I read VIBES',
    'swarm it. swarm it. SWARM IT',
    'chat who approved this? me? I approved this?',
  ],
  gacha: [
    'chat this machine is RIGGED dude',
    'one more ball, one more, I can feel it chat',
    'chat it is all luck. no. skill. it is both',
    'come on come on come on come on COME ON',
    'the middle chat, the MIDDLE. go to the middle',
    'money is not the problem chat. drop another',
    'chat the pegs hate me. the pegs personally hate me',
    'okay okay, little bet, little bet, nothing crazy',
    'chat this is research. this is for the game',
    'that one was close. that one was SO close chat',
  ],
  deadwatch: [
    'chat watch this. watch this. WATCH THIS',
    'behind me. they are BEHIND me chat',
    'aim is a choice and today I chose aim',
    'chat I was pro. I was literally pro at this',
    'reload reload reload, okay, back in',
    'nobody is touching me chat, nobody',
    'chat they are lagging. they are all lagging',
    'one tap. one TAP. clip it chat',
  ],
  game: [
    'chat look at the car. LOOK AT THE CAR',
    'this is a real game chat. I made this. me',
    'okay that bug is a feature now, it is a feature',
    'chat is this fun? be honest. be HONEST',
    'the physics are cooking chat, kind of',
    'chat my game is better than your game, sorry',
    'wait wait wait, why is it doing that',
    'chat when this ships we are buying a yacht',
  ],
  chatting: [
    'chat, chat, listen. listen to me',
    'chat, real talk, real talk for a second',
    'I am so locked in today chat, so locked in',
    'who is making this game? me. I am',
    'we are so back. it is so over. we are so back',
    'chat what did I say? what did I just say?',
    'okay chat, okay, okay, story time',
    'no way. no way. NO WAY chat',
  ],
  inbox: [
    'chat do not read my emails. stop reading',
    'sponsor email chat, we are rich. maybe',
    'chat it is just mail, look away, look away',
    'okay okay, inbox zero, inbox zero, almost',
  ],
}

/**
 * The line the Say box fills when the player shouts out a rainbow name. {name} is the handle as chat shows it. With
 * the longest handle (16 letters) each still fits 60 characters.
 */
export const SHOUTOUT_SAY: readonly string[] = [
  'yo {name}, welcome in brother',
  '{name}! appreciate you, love you',
  'shout out {name}, absolute legend',
  'thank you {name}, W chatter',
  'wait, {name}? {name}! what is up',
]

/**
 * What xQc calls out while a game has his keys and he presses T (a call-out: three seconds of air). In his manner, as
 * the Say lines are; short enough to read at a glance while playing. Keyed by the game his hands are on.
 */
export const CALLOUT_LINES: Readonly<Record<'roblox' | 'deadwatch' | 'gacha', readonly string[]>> = {
  roblox: [
    'LOOK AT THE CAR CHAT',
    'GO GO GO GO GO',
    'NO NO NO NO NO',
    'chat it is WORKING',
    'WHY is it doing that',
    'okay okay okay OKAY',
    'I made this chat. ME',
    'that is a feature now',
    'is this fun? be HONEST',
    'clip that. CLIP THAT',
  ],
  deadwatch: [
    'watch this. WATCH THIS',
    'BEHIND me BEHIND me',
    'one tap. ONE TAP',
    'reload reload reload',
    'nobody touches me chat',
    'they are LAGGING',
    'I was pro at this. PRO',
    'STAY DOWN STAY DOWN',
  ],
  gacha: [
    'come on come on COME ON',
    'the MIDDLE. go middle',
    'chat it is RIGGED',
    'one more ball. one more',
    'the pegs HATE me',
    'that was SO close chat',
    'jackpot? JACKPOT??',
    'little bet, nothing crazy',
  ],
}

/** What xQc shouts when the face keys react (= grin, - rage): the Say row shows it for a moment. */
export const REACTION_WORDS: Readonly<Record<'happy' | 'frustrated', readonly string[]>> = {
  happy: ['LETS GOOO', 'OHHHH', 'JUICE', 'YES YES YES', 'WE ARE SO BACK', 'NO WAY'],
  frustrated: ['NOOOO', 'ARE YOU SERIOUS', 'WHAT', 'BROTHER', 'IT IS SO OVER', 'WHY WHY WHY'],
}

// ---------------------------------------------------------------------------------------------------------------------
// The chat window's furniture.

/**
 * The stream title pinned at the top of chat, one a day in turn: a block of tags between repeated emoji, the form of
 * his real titles (research/chat.md, "His usual content"), in our own words. {day} is the stream day.
 */
export const DAY_ONE_TITLE = '🦞LIVE🦞GAMES🦞DEADWATCH🦞GACHA GAMBLOR🦞JUST CHATTING🦞PULL UP🦞'
export const STREAM_TITLES: readonly string[] = [
  '🦺LIVE🦺VIBE CODING🦺VIBESLOP🦺DAY {day}🦺SWARM IT🦺PULL UP🦺',
  '🛜LIVE🛜ALERT🛜LOCK IN🛜VIBESLOP🛜REAL GAMES🛜FOR EVERYONE🛜DAY {day}🛜',
  '🍥LIVE🍥GACHA🍥CODING🍥NEW POWERS🍥DAY {day}🍥PULL UP🍥QUICKLY🍥',
  '📸LIVE📸COOKING📸AGENTS📸VIBESLOP DAY {day}📸BIG DAY📸LOCK IN📸',
]

/**
 * Chat's emote words, by what they say, so the view can tint them (research/chat.md, "Chat's words and emotes"). They
 * are plain words: the view draws them as text chips, never as the real images.
 */
export type EmoteMood = 'laugh' | 'hype' | 'love' | 'sad' | 'think' | 'alarm'
export const EMOTES: Readonly<Record<string, EmoteMood>> = {
  LOL: 'laugh', LO: 'laugh', OMEGALUL: 'laugh', LMAO: 'laugh', PepeLaugh: 'laugh', LUL: 'laugh',
  OOOO: 'hype', BAND: 'hype', SOYSCREAM: 'hype', MAXWIN: 'hype', GAMBA: 'hype', PagMan: 'hype', POGGERS: 'hype',
  AURA: 'hype', EZ: 'hype', Clap: 'hype', WW: 'hype', W: 'hype', Banger: 'hype', GOTY: 'hype', Cinema: 'hype',
  dancin: 'hype', LETHIMCOOK: 'hype', SWARMING: 'hype', clauding: 'hype', JARVIS: 'hype',
  // The channel's own love emote (xqcL as xQc), by the emote prefix of the name the player chose (build-name-w3r).
  '{chemote}L': 'love', '{chemote}LL': 'love', waga: 'love', aga: 'love', agahi: 'love',
  SAJ: 'sad', sadE: 'sad', Sadeg: 'sad', o7: 'sad', Aware: 'sad', Bedge: 'sad', Wokege: 'sad', Pointless: 'sad',
  Cooked: 'sad', ResidentSleeper: 'sad',
  HUH: 'think', mhm: 'think', hesRight: 'think', Classic: 'think', Clueless: 'think', Copege: 'think',
  Concerned: 'think', modCheck: 'think', Sus: 'think', CAUGHT: 'think', NAHH: 'think', Degloved: 'think',
  grek: 'think', ADHD: 'think', SCHIZO: 'think', TWEAK: 'think', HACKED: 'think', Nerd: 'think', Delusional: 'think',
  WePaid: 'think', PaceMan: 'think',
  FASTER: 'alarm', MONKA: 'alarm', HECKLER: 'alarm', Alarm: 'alarm',
}

/**
 * Parts for ordinary chatters' generated handles, so a fast chat is not the same 95 names over and over. They share
 * no word with a rainbow name, so a plain name never reads as one.
 */
export const HANDLE_PARTS: Readonly<{ first: readonly string[]; second: readonly string[] }> = {
  first: [
    'night', 'pixel', 'chill', 'lag', 'byte', 'neon', 'frost', 'sweaty', 'cozy', 'hyper', 'mega', 'sad', 'happy',
    'zesty', 'spicy', 'sneaky', 'lucky', 'salty', 'sleepless', 'broke', 'rich', 'clutch', 'cringe', 'based', 'tired',
    'loud', 'tiny', 'giga', 'ultra', 'random', 'glitchy', 'crunchy', 'moldy', 'feral', 'cursed', 'soggy',
  ],
  second: [
    'gamer', 'enjoyer', 'andy', 'lurker', 'viewer', 'goblin', 'potion', 'pancake', 'raccoon', 'beans',
    'toast', 'cheddar', 'nugget', 'gremlin', 'frog', 'duck', 'clown', 'cat', 'boi', 'mage', 'tank', 'healer', 'main',
    'fan', 'kid', 'dude', 'guy', 'gal', 'bot', 'npc', 'merchant', 'courier', 'janitor', 'intern',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// Silence (build-silence-w3c). (user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?'
// People react to silence. You don't have to be talking all the time but people will start wondering what's going on.
// You'll start losing followers and they'll say stuff in chat."
// What chat says while he says nothing, a step at a time as the silence lasts (each step's time is CHAT.silence), and
// the wave when he talks again. Made up, in his chat's shape (research/chat.md): many one word or emote, some in
// capitals, a few tagging @xqc. Each step opens with the owner's or the spec's own words for it.

export const SILENCE_CHAT: {
  readonly steps: readonly (readonly string[])[]
  readonly relieved: readonly string[]
  readonly relief: readonly Pick<Burst, 'tokens' | 'repeat'>[] // waves no cue starts: only the silence ending does
} = {
  steps: [
    // About 20 s: chat notices.
    ['are you ok?', 'you ok?', '@{ch} are you ok', 'u good?', '{ch}?', '??', 'Concerned', 'hmm', 'he is thinking'],
    // About 30 s: chat checks its own sound first.
    ['mic muted?', 'MUTED', 'ur muted', '@{ch} MIC', 'MIC', 'muted?', 'no audio?', 'is it my audio or his', 'modCheck'],
    // About 45 s: chat decides he walked off.
    ['is he afk', 'AFK?', 'he left', 'bathroom break', 'he went to get food', 'he is just staring', 'Bedge', 'Wokege'],
    // A minute and on: chat calls out, and asks again every so often while it lasts.
    [
      'hello??', 'HELLO??', 'HELLO', '{ch}??', '@{ch} HELLO??', 'say something', 'someone check on him', 'blink twice',
      'is he actually ok', 'did he die', 'Aware', 'FASTER',
    ],
  ],
  relieved: ['HE LIVES', 'he speaks', 'there he is', 'OOOO', 'we thought u died', 'ok he is fine', 'welcome back'],
  relief: [
    { tokens: ['HE LIVES', 'HE SPEAKS'], repeat: [1, 2] },
    { tokens: ['OOOO', 'HE IS BACK'], repeat: [1, 2] },
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// The Deadwatch excitement (audience excite()): what chat types while he is playing it again after a good while off it,
// thick at first and thinner as it wears, and none once it is spent. (user, 2026-12-21) "well they should say other
// things as well; when they stop saying them after about a day that's when the "Deadwatch excitement" buff wears off."
// Drawn by feed.ts excitedAside: `relief` in his first minute back, `more` once he has been at it a while, `fed` when
// little of it is left, and `aim` only while he plays well. The first line of `relief` opens the burst.

export const DEADWATCH_BACK_CHAT: Readonly<
  Record<'relief' | 'pro' | 'aim' | 'old' | 'more' | 'fed', readonly string[]>
> = {
  relief: [
    'Finally some Deadwatch!', // the owner's words (user, 2026-12-21), with the game's new name
    'DEADWATCH',
    'DEADWATCH??',
    'NO WAY DEADWATCH',
    'FINALLY',
    'FINALLY A REAL GAME',
    'IS THIS DEADWATCH',
    'WE ARE SO BACK',
    'WE WAITED SO LONG',
    'HE OPENED IT',
    'he remembered he has this installed',
    'I thought he uninstalled',
    'something that isnt code HOLY',
    'a shooter. on this stream. Cinema',
    'wake up everyone he is on Deadwatch',
    'cancel my meetings',
    'I checked every day for this',
    'chat this is not a drill',
    'the drought is over',
    'WE MISSED THIS @{ch}',
    '@{ch} DEADWATCH LETS GO',
    'I just got here is this real',
    'SOYSCREAM DEADWATCH',
    'telling my group chat rn',
    'about time',
    'I had given up on this',
    'ringing the bell for my whole house',
    'did he misclick or is this happening',
    'nobody say the word code',
    'I leave for ONE day and he plays Deadwatch',
    'my notifications said Deadwatch I ran',
    'how long has it been',
    'putting the big monitor on for this',
  ],
  pro: [
    'he did this for a LIVING',
    'they used to PAY him to do this',
    'this was his actual job',
    'once a pro always a pro',
    'he played this on a stage btw',
    'pro {ch} is back',
    'this is what he was built for',
    'pro player with a coding problem',
    'he quit being a pro to argue with a robot Aware',
    'claude could never',
    'somewhere his old coach is smiling',
    'he had a jersey and everything',
  ],
  aim: [
    'wait he can AIM??',
    'since when is he good at a game',
    'retired my ass',
    'the hands remember',
    'muscle memory',
    'somebody sign him again',
    'call his old team',
    'he could still go pro',
    'washed allegations are OVER',
    'look at that crosshair',
    'AURA',
  ],
  old: [
    'new here? he was a pro at this',
    'new viewers have no idea',
    'sit down kids this is the real stream',
    'this is how I found the stream',
    'I was here for the pro days',
    'old heads eating good today',
    'back when he only played this',
    'he used to do this 12 hours a day',
    'before the clankers there was this',
    'you had to be there',
    'my little brother thinks he is a programmer',
    'explain it to the new guys chat',
    'I only knew the coding guy wtf',
    'who is this and where is the vibe coder',
    'first time seeing him play this HUH',
    'day one viewers stand up',
    'my dad used to watch him play this',
    'wait this is what he is famous for?',
    'I followed for the shooter and stayed for the clankers',
  ],
  more: [
    'one more match',
    'ONE MORE',
    '@{ch} one more match',
    'run it back',
    'dont stop',
    'dont you dare alt tab',
    'if he opens a terminal I riot',
    'claude can wait',
    'let claude cook you just shoot',
    'keep this on till midnight',
    '24 hour Deadwatch stream when',
    'subbing if he plays another',
    'do this every day pls',
    'again again again',
    'just one more ok',
    'forget the game make this the job again',
    'hide his alt key',
    'nobody ask about the build',
    'I am skipping dinner for this',
  ],
  fed: [
    'ok I got my fix',
    'good stream',
    'one last match?',
    'I can sleep now',
    'worth the wait',
    'still beats watching code',
    'thank you for the Deadwatch @{ch}',
    'same time next week?',
  ],
}

// What chat types about the size of a ball: pocket change to a channel this big, or a show (audience stakeHeat). (user,
// 2026-12-21) "if you play cheap balls your audience is less interested." {amount} is the bet and {crowd} the viewers.
// `landed` answers a big ball coming down for nothing in front of a big chat.

export const STAKE_CHAT: Readonly<Record<'small' | 'big' | 'landed', readonly string[]>> = {
  small: [
    '${amount}???',
    '${amount} a ball LOL',
    '{crowd} people watching a ${amount} bet',
    'my grandma bets more',
    'pocket change Aware',
    'is this a kids arcade',
    'millionaire btw',
    'bro is betting his couch money',
    'he is RICH why is he betting ${amount}',
    'the donos are bigger than the bets',
    'wake me up when he bets real money',
    'wallet check',
    'zzz small balls',
    'my lunch cost more than that ball',
  ],
  big: [
    '${amount} A BALL',
    '${amount} PER BALL OOOO',
    'thats my rent',
    'thats two of my rents',
    'he is dropping my paycheck every second',
    'I cant watch MONKA',
    'I cant look away',
    'real stakes finally',
    'his accountant is in chat crying',
    'this is why I sub',
    'one ball = my car',
    'he does not CARE',
    'MONKA the balance',
    '{crowd} people holding their breath',
  ],
  landed: [
    '${amount} GONE',
    'there goes ${amount}',
    'NAHH ${amount} FOR THAT',
    'that ball was my rent',
    '${amount} evaporated LOL',
    'he didnt even blink',
    'again',
    'NEXT ONE',
    'pain',
    'Aware ${amount}',
  ],
}

// The guest events as chat names the guest who came (SPEC section 12, build-events-w3c). The guests system posts these
// with {guest} filled with the guest's handle and {GUEST} with it in capitals. GUEST_CHAT above names nobody, because
// any guest on the roster may be the one on call. A line adapted from a real one names its source.

export const GUEST_EVENT_CHAT = {
  // As the meter passes the half and three quarters: someone is about to drop by.
  meter: [
    'vibe coding stream is getting clipped', // stream.md section 13's chat line
    'ur clip is everywhere @{ch}',
    'the AI people are watching Aware',
    'someone tag the labs',
    '{guest} is watching the stream LOL',
    'generational prompter', // Lauren's own post about his prompting (research/twitter.md section 5), as chat's meme
    'clipped already LOL',
  ],
  // The email is in. Accepting it is how the player calls the guest, so chat asks for the call here and not while the
  // meter fills, when there is no one to call yet (verify-busy-w3l-r1).
  invite: [
    'CHECK UR EMAIL',
    'OPEN IT',
    'is that {guest}???',
    'OOOO the email',
    'ACCEPT IT',
    'NAHH no way, {guest}?',
    'call {guest} CALLIT', // adapted: research/chat.md, log 12-13 23:03:46, "call poteto CALLIT"
  ],
  arrive: [
    '{GUEST} IN CHAT OOOO',
    'PagMan Super Overlord {guest}', // adapted: research/chat.md, log 12-13 23:25:39 (x4)
    'LISTEN TO WHATEVER {GUEST} SAYS PagMan', // adapted: research/chat.md, log 12-13 23:24:14
    '{GUEST} MODE INCOMING', // adapted: research/chat.md, log 12-14 00:16:57
    'hi {guest}',
    'yo {guest} welcome',
    '{guest} on stream is crazy',
  ],
  leave: [
    'BRING BACK {GUEST} Cinema', // adapted: research/chat.md, log 12-14 03:12:05
    'bye {guest}',
    'o7 {guest}',
    'come back {guest}',
  ],
} as const
