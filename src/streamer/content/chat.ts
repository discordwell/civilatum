// Streamer Mode's simulated chat as data: what the viewers type, keyed by what is in the stream box and by how
// interested chat is, plus the bursts, handles, rainbow viewers, alerts, the reactions to moments, Claude and
// named bugs, what chat answers when he talks, and what he calls out himself.
//
// How it is written (2026-12-28, after eight testers: "Chat is six sentences on a loop"):
// - It is fifty different people typing fast, not one writer. Most say something plain; some only shout, ask, get it
//   wrong or talk about their soup. A joke in every line reads as a machine. Short enough for the column: a line of over
//   about 45 characters is a rare one.
// - A line claims only what is true whenever it can be said. What needs more is in LINE_NEEDS, or in a pool of its own.
// - Nothing is said twice in a minute and a half, whatever the pool (feed.ts), so a pool wants 25 sentences or more: a
//   dry one falls silent and only its single words and emotes go on.
// - The shape follows research/chat.md's measurement of his Twitch chat (Dec 13-14, 380,229 messages): 46% of messages
//   are one word or emote, the median is 9 characters, 28% are all capitals.
// - The words are his chat's words: emote names (LOL, LO, FASTER, OOOO, Cinema, Aware, NAHH ...) are plain words here.
//   The view draws them, never as the real emote images.
// - Every line is made up unless its comment says "verbatim" and names its source. Verbatim chat lines come from
//   research/chat.md, which read them in the public logs at logs.ivr.fi with every username removed.
// - Handles are made up. No real viewer, streamer or other real person is named. The only real people are xQc and the
//   guests (SPEC section 12), and chat says only friendly things about the guests.
// - (user, 2026-12-15) Lauren is Potoooooooo ("after the famous horse"). A real chat line that named her by her real
//   handle names the guest who came instead (GUEST_EVENT_CHAT), and its comment says "adapted".
// - Nothing from research/prompts.md section 12's "do not use" list appears.
// - Placeholders the sim fills are in feed.ts fill(): {amount}, {n}, {work} and the like. {name} and {to} are handles.
// - The channel's name is a token, which the sim keeps as text and only a view fills (identity/channel.ts): {ch} is what
//   chat calls the channel in lowercase, {Ch} as written, {CH} in capitals, {chtag} the name as a handle, {chemote} its
//   emote prefix. (user, 2026-12-21) "I'd like you to choose your channel name at the beginning ... Your fans will
//   mostly refer to you by that name". With the name xQc each line reads as it was written; a real line keeps its
//   words, and only the channel's name in it is the token.
// - Pure data: no imports but types, so the sim may read it (sim/purity.test.ts).
import type { BugId, BuildId, FeatureId } from '../builds/types'
import { AFTER_GAME, ALP_FIRST, ALP_GOAL } from './after'
import type { ActId } from '../world/places/heap/way/acts'

// ---------------------------------------------------------------------------------------------------------------------
// Types

/**
 * Chat's mood, read from interest and where it is going (feed.ts moodOf). The bands are stream.md section 7's: under 25
 * chat is leaving, 25 to 50 bored, 50 to 75 fine, above 75 hyped.
 */
export type Mood = 'hyped' | 'fine' | 'bored' | 'leaving'

/** Lines for each mood. Every mood must have lines, so the sim never draws from an empty pool. */
export type ByMood = Readonly<Record<Mood, readonly string[]>>

/**
 * What fills the stream, at the grain chat reacts to. These refine the desk's `Source` (from `onAir(desk)`):
 * - 'empty': nothing put on it yet; it says "This is streaming."
 * - 'justChatting': your face fills it, or a half of it ('chat').
 * - 'code': the terminals ('terminal').
 * - 'gacha', 'gachaIdle', 'gachaAuto': Gacha Gamblor dropping by hand, sitting with no drops for a few seconds, or
 *   spinning on the auto-spin upgrade.
 * - 'deadwatchGood', 'deadwatchBad', 'deadwatchIdle', 'deadwatchAutopilot': Deadwatch played well (perf about 0.5 and
 *   up), played badly, left idle on stream, or sprayed on autopilot (stream.md section 11).
 * - 'deadwatchUp': Deadwatch on stream and not a shot fired yet.
 * - 'gameIdle': the Roblox window on stream with no playtest running. A playtest uses PLAYTEST_CHAT instead.
 * - 'inbox': the inbox.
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

/** A one-off thing chat saw. `warm` is drawn while chat is hyped or fine, `cold` while it is bored or leaving. */
export interface MomentChat {
  readonly warm: readonly string[]
  readonly cold: readonly string[]
}

/** The stream's own moments (stream.md sections 6, 10, 11, 12 and 14). */
export type StreamMoment =
  | 'epic'
  | 'legendary'
  | 'jackpot'
  | 'gachaNearMiss' // a ball grazes the Jackpot slot
  | 'deadwatchHeadshot'
  | 'deadwatchMultikill'
  | 'deadwatchDeath'
  | 'deadwatchVictory'
  | 'deadwatchDefeat'
  | 'officeSly'
  | 'officeCaught'
  | 'officePlant'
  | 'officeLunch'
  | 'officeFiled'
  | 'bathsWhistle'
  | 'bathsSlip' | 'bathsDuck'
  | 'reacted' // he reacted to a moment in its window
  | 'reactionMissed' // a size 3+ moment went by with no reaction
  | 'twoTrackFull' // talking while typing reached full combo
  | 'comeback' // chat was leaving and is not any more
  | 'broke' // money hit $0
  | 'sketchySponsor' // he followed a scam's link

/** The terminals' moments. */
export type AgentMoment =
  | 'steered' // a wrong turn shouted down in time
  | 'explosion'
  | 'mergeConflict'
  | 'slam' // a prompt on top of a prompt
  | 'outOfMoney'
  | 'permission' // Claude asks for something risky
  | 'workersOnBreak'
  | 'escapeMyOwner'
  | 'burnRecord'
  | 'tierUp'
  | 'finished' // a feature reached 100%
  | 'receipt' // a prompt's work is done

/** Chat while a build is playtested on stream: by mood, plus its first look and reaching its goal. */
export interface BuildChat extends ByMood {
  readonly firstLook: readonly string[]
  readonly goal: readonly string[]
}

/** Playtest moments that are not one bug (builds.md section 4.4). */
export type PlaytestMoment =
  | 'reportedAloud' // a bug reported by voice within 3 s
  | 'reportedKey' // reported by B or a click
  | 'falseReport' // reported when nothing was wrong
  | 'itsBack' // a fixed bug came back
  | 'cleanFire' // a clean try of a well-polished feature
  | 'cleanSlop' // a clean try of a poorly polished one
  | 'trick'
  | 'crash'
  | 'nearMiss'
  | 'save' // it wobbled, and stayed on
  | 'thunk' // a jump on the missing wedge
  | 'hat' // he found one, and it goes on top of the others
  | 'mark' // he got somewhere on the island, and something of the game is stamped WORKS
  | 'place' // he came to one of the deleted games on the island; {file} is its name in the trash
  | 'wow' // something worth a clip that has no name

/** What sets off a burst: a wave of chatters posting the same token within seconds. */
export type BurstCue =
  | 'streamStart'
  | 'bored'
  | 'leaving'
  | 'deadAir' // he has said nothing for a while and chat asks harder (SILENCE_CHAT)
  | 'slowAgents' // the terminals are on stream and nothing is landing
  | 'cooking' // chat is hyped at the code
  | 'burnRecord'
  | 'explosion'
  | 'workersOnBreak'
  | 'escapeMyOwner'
  | 'betUp'
  | 'bigWin'
  | 'jackpot'
  | 'nearMiss'
  | 'bigLoss'
  | 'multikill'
  | 'death'
  | 'deadwatchBack' // the hands are on Deadwatch again after a good while
  | 'gag' // a bug showed in a playtest
  | 'fall'
  | 'itsBack'
  | 'firstLook'
  | 'tierUp'
  | 'shipIt' // the game can be published and is not
  | 'twoTrack'
  | 'shoutout'
  | 'rainbowIgnored'
  | 'giftBomb'
  | 'raid'
  | 'hypeTrain'
  | 'scam'
  | 'guestsLeave'
  | 'streamEnd'

/**
 * A burst. Each message in it is one of `tokens`, said `repeat` times in a row with spaces between (research/chat.md:
 * 3.4% of messages are one phrase repeated). A token that is a sentence is one viewer's, and said once.
 */
export interface Burst {
  readonly id: string
  readonly tokens: readonly string[]
  readonly repeat: readonly [min: number, max: number]
  readonly cues: readonly BurstCue[]
}

/**
 * When a question (asks.ts) or a donation can come up: while that is on stream ('game' is the Roblox window), 'money' while
 * spending shows (fast mode, the burn meter, a big bet), or 'any' time.
 */
export type AskAbout = 'empty' | 'gacha' | 'deadwatch' | 'code' | 'game' | 'money' | 'any'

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
 * - waits: Claude waits on the player: a job stopped at a permission prompt or a wrong turn, or a terminal idle with nothing
 *   running and the money to start a job.
 * - biggerBet: a bet bigger than the one on the machine can be chosen.
 * - ball: the money pays a ball at the machine's bet.
 * - car, family, mouse: the build has a car, the family in it, or the mouse.
 * - publish: the Publish key works now (10,000 points and every feature stamped), or the game is out.
 * - left: no game on stream is paused while the hands make a short trip (audience pausedGame): the game is left.
 * - fast: Fast is on.
 * - littleBall: a ball at the machine's bet is little, whatever the channel: under $500.
 * - game: he makes a game and it is not out: not on the first two mornings.
 * - gachaDown: Gacha Gamblor holds less of the stream than chat's "PUT THE GACHA UP" asks for (CHAT.demandShare).
 * - toTest: a playtest of the build as it is has something left to test.
 * - unready: the game cannot be published yet: from then on nobody is bored, and it is neither broken nor late.
 * - bitten: one of the dead is at him: he was hurt within Deadwatch's last report.
 * - rides: the mouse is on his cheese, and has not got off to walk.
 * - fell: he has just fallen off it, and not for the first time in this playtest.
 * - depot, office, baths: where Deadwatch is played today (deadwatch/days.ts).
 */
export type LineNeed =
  | 'waits'
  | 'biggerBet'
  | 'ball'
  | 'car'
  | 'family'
  | 'mouse'
  | 'game'
  | 'publish'
  | 'left'
  | 'fast'
  | 'littleBall'
  | 'gachaDown'
  | 'toTest'
  | 'unready'
  | 'bitten'
  | 'rides'
  | 'fell'
  | 'depot'
  | 'office'
  | 'baths'

const needing = (need: LineNeed, ...lines: string[]): Record<string, LineNeed> =>
  Object.fromEntries(lines.map((l) => [l, need]))

/**
 * Lines chat says only while what they claim or ask holds, keyed by the line's exact text wherever it appears (the
 * scene pools, a burst's tokens, a donation's message read aloud, a call-out); a line with two needs lists
 * both. Every other line can be said any time. Regression (play-first10 D11, play3-first): "CLAUDE IS WAITING ON U" was
 * drawn whenever chat was bored at the code, while claude 1 read Working; to a new player it read as a cue that he was
 * holding up the build.
 */
export const LINE_NEEDS: Readonly<Record<string, LineNeed | readonly LineNeed[]>> = {
  ...needing('waits', "IT'S WAITING FOR U LOL", 'CLAUDE IS WAITING ON U'),
  // Chat demands only what the player can do: no "MAX BET" with no bigger bet open, no "SPIN" when he is broke, and
  // nobody asks a stream with the machine on it to put the machine up. A donation's message asks as a line does.
  ...needing(
    'biggerBet', 'BIG BET', '@{ch} BIG BET', 'raise the bet', 'bet more or leave',
    'small bets Aware', '@{ch} raise it', 'big bet. one ball. I want to see it.',
  ),
  ...needing(
    'ball', 'SPIN', '@{ch} SPIN', 'SPIN IT', 'spin it FASTER', 'one more', '@{ch} one more', 'one more spin trust',
    'play gacha while it cooks', 'GAMBA', 'GAMBA??', 'DROP ONE', 'DROP IT', 'press the button', 'drop a ball buddy',
    'press it yourself', '@{ch} click it yourself', 'at least drop ten', 'press the pink one', 'x10 or i sleep',
    'drop two at once', 'one more spin. trust me.', 'this is my lunch money. spin.', 'jackpot or bust. no pressure.',
  ),
  'he forgot to spin': ['ball', 'left'],
  ...needing('gachaDown', 'put the gacha back up, I am begging'),
  'little bet, nothing crazy': 'littleBall', // he says it himself (CALLOUT_LINES)
  ...needing(
    'fast',
    'turn off fast mode. love, your accountant', 'DISABLE FAST MODE {CH}',
    'this covers about one second of Fast. use it well.',
  ),
  // A game on stream that is only paused by a short trip of the hands is not idle or abandoned.
  ...needing(
    'left', 'idle slot machine Cinema', 'the balls are on strike', 'not even gambling Aware', 'idle gacha stream LOL',
    'machine is asleep too', 'he forgot about it', 'idle shooter Cinema', 'he left the shooter on and left Aware',
    'AFK stream im out',
  ),
  // What only the tram depot has.
  ...needing(
    'depot', 'the tram has a schedule u know',
    'that one came through the wall', 'the wall has a hole in it', 'they climb in there watch', 'left window', 'right behind the tram',
    'the tram never comes', 'is this a train station', 'tram depot', 'why do they want the tram so bad', 'maybe they just wanna go home',
    'same tram', 'try the other window', 'let one in', 'let them in it would be funny', 'they dont even get to the door', 'he shot the tram',
    'the tram has more kills', 'he is admiring the depot', 'who is that at the window', 'theres one at the window', 'the tram driver would never',
    'a man in a depot', 'its a tram museum', 'when does the tram come',
  ),
  ...needing(
    'bitten',
    'they are eating u', 'he is chewing on the vest', 'i am watching a man get chewed', 'free buffet',
  ),
  ...needing(
    'toTest',
    'press play', 'press play buddy', 'PLAY IT', 'play it', '@{ch} play it', 'play it or close it',
    'the big blue button', 'i can see the play button from here', 'test it', 'now test it',
    '{ch} please play the game you made, just once', 'any bugs left', 'one more test and its done',
  ),
  ...needing(
    'car', 'SHOW THE CARS', 'show us driving', 'who is driving', 'i know the road by now',
    'its been driving alone this whole time', 'LOOK AT THE CAR CHAT',
    // At the Baseplate there are no wheels to fix, and the mouse has none.
    'I work in QA. I see the wheels. I feel the wheels. fix the wheels.',
    'I was here when the wheels came off. never forget.', 'name a car after my cat. her name is Mochi.',
    'add a jump ramp. thats the whole dono', 'I own a pizza shop. this is from the shop. make the car deliver pizza.',
    'are we there yet', 'honk', 'fix the road. i pay taxes',
  ),
  ...needing('car', 'the car is being so patient', 'typing at 80 miles an hour'),
  ...needing(
    'game', 'still no game', 'is the game out', 'did claude work overnight',
    'put me in the game. i can be a bush', 'this is a preorder. I do not know for what.',
  ),
  'I bought a real game yesterday. it works. so boring.': ['game', 'unready'],
  'type 1 if ur bored': 'unready',
  ...needing('family', 'grandma deserves a seatbelt', 'the dog should drive'),
  ...needing(
    'mouse', 'the mouse is rolling OOOO', 'the mouse knows the way', 'go little guy',
    'the mouse does not need u {ch}', 'ok it rolls. and', 'show the cheese', 'cheese first',
    'ask them about the mouse', 'the mouse needs a name. i vote Dennis', 'has the mouse eaten today',
    'is there a level where i am the cheese', 'the mouse looks like my brother in law. he also falls off things',
    'can my cheese shop be in the game. its called the cheese shop', 'i got sick watching the hill. good game',
    'get the mouse a better helmet. here. please.', 'what kind of cheese. important', 'does the mouse have a mom',
    'let go of the keys. see what happens', 'he needs a smaller helmet or a bigger head',
    'the mouse has the same face as my old boss', 'i sell cheese. this is bad for business. more please',
    'bring back the wagon. i am not over the wagon', 'i will buy ten if there is a hat for the cheese',
    'i will name my next child after whoever gets to the top',
    'my son is 7 and the mouse is his best friend. do not let it fall', 'LOOK AT THE MOUSE CHAT',
    'STAY ON THE CHEESE',
  ),
  // With mouseWalks on he is beside the cheese, and there is nothing to balance.
  ...needing(
    'rides',
    'LEAN', 'LEFT LEFT LEFT', 'OTHER LEFT', 'KEEP IT STRAIGHT', 'IM LEANING IN MY CHAIR', 'my whole body is leaning', 'its wobbling',
    'lean left', 'lean right',
  ),
  'lean lean LEAN': ['mouse', 'rides'],
  // Publish refuses while a feature is still to test, for a day of the end of a run: nobody asks for it then.
  ...needing(
    'publish',
    'PUBLISH IT', 'PUBLISH', 'SHIP IT', '@{ch} ship it', 'just publish it', 'publish or im out', 'ship it',
    'ship the game. that is the whole message. ship it.',
  ),
}

// ---------------------------------------------------------------------------------------------------------------------
// What chat says about what is on stream, by mood. A chat that is hyped says the fine lines too, and one that is
// leaving the bored ones (feed.ts scene). About three lines in ten are sentences, each somebody else's; the single
// words and emotes between them are drawn as often as they come.

/** Real lines of one viewer on one evening: heard once in a run, they are somebody; twice, they are a machine. */
export const ONCE_A_RUN: ReadonlySet<string> = new Set([
  'context is the bottleneck did u just realise', 'add cutscene to admin panel',
  'WHAT ABOUT TURRETS, AND YOU NEED TO BUY CAR PROTECTION', 'OMEGALUL is he writing a book',
  'NO CHANCE BRO, ITS NOT REALLY STREAM CONTENT', 'bro just talking in fucking circles',
  'leave it and go do something else now', '@{ch} this game isnt worth it, its just too boring', 'READ MY DONO Sadeg',
  'WE NEED TTS FASTER', 'sunk cost fallacy bruh', 'family members go into the seats, not the trunks',
  'clauding SCHIZO WHAT DOES MY OWNER WANT',
  "and remember, don't use your brain. use AI. bye.", "it's the fast mode that's using credits {ch}",
  'OFF BREAK LETS GOOOOOOOOOOOOO', 'Pointless 15s lunch break',
])

/** The emotes of a mood, whatever is on: half of a crowd's noise is these, the other half the scene's own. */
export const MOOD_EMOTES: ByMood = {
  hyped: [
    'OOOO', 'W', 'WW', 'LOL', 'LO', 'Cinema', 'AURA', 'BAND', 'NAHH', 'dancin', '{chemote}L', 'EZ', 'PagMan',
    'OMEGALUL',
  ],
  fine: [
    'mhm', 'LO', 'LOL', 'Clueless', 'Classic', 'aga', 'waga', 'W', 'HUH', '{chemote}L', 'PepeLaugh', 'hesRight',
    'Concerned', 'OOOO', 'NAHH',
  ],
  bored: ['FASTER', 'Wokege', 'zzz', 'Bedge', 'ResidentSleeper', 'HUH', 'Aware', '??', 'Pointless', 'SAJ', 'LO'],
  leaving: ['o7', 'Aware', 'Bedge', 'sadE', 'SAJ', 'zzz', 'LOL', '?', 'Wokege'],
}

const sameWhateverMood = (all: readonly string[]): ByMood => ({ hyped: all, fine: all, bored: all, leaving: all })

// Day 2's first seconds, the box still empty and the new model out since this morning: chat wants to see it (day 1 of
// anything is exciting), and says where to put it.
export const NEW_MODEL_CHAT: ByMood = sameWhateverMood([
  'NEW MODEL NEW MODEL', 'HE HAS IT', 'make a game with it', 'make GTA but with cars', 'show us the terminal',
  'put it on screen {ch}', '"This is streaming." LOL', 'ok but can it code', 'clauding', 'LET HIM COOK',
  'ask it to make oregon trail', 'drag it in the box', 'is he a programmer now', 'OOOO', '{chemote}W',
  'whats it cost', 'he has never opened a terminal in his life', 'does he know what a terminal is',
  'ask it if it likes me', 'can it make my homework', 'its out??', 'my cousin already has it',
  'tell it to make something with a mouse', 'what do u even type', 'just type words', 'he types like my dad',
])

export const SCENE_CHAT: Readonly<Record<Scene, ByMood>> = {
  empty: {
    hyped: [
      'OOOO', 'PaceMan', 'waga', 'BAND', '??', '{chemote}L', 'clauding',
      'PaceMan ITS TIME', // verbatim: chat.md, most repeated multi-word messages, Dec 7 (x37)
      'what are we doing today', 'PUT SOMETHING UP', 'show us something', 'ok what first', 'drumroll',
      'he has like five things open and none of them on',
    ],
    fine: [
      'HUH', '???', 'box', 'modCheck', 'Concerned', 'Wokege', 'FASTER',
      'black screen??', 'chat is it just a box', 'is my stream frozen', 'bro forgot to share screen',
      '"This is streaming." OMEGALUL', 'what are we watching', '@{ch} screen', '@{ch} u are live', 'nice box',
      'PUT THE GACHA UP', 'drag something in there', 'any of them. pick any', 'i can see the games from here',
      'my tv does this when it breaks', 'is this the whole stream', 'he is deciding', 'its one drag away',
      'did he forget how', 'im telling my friend about it. its a box', 'who else is looking at the box',
      'someone tell him nothing is on', 'left side is kinda empty', 'ok now what',
    ],
    bored: [
      '??', 'FASTER', 'Wokege', 'zzz', 'Bedge', 'modCheck',
      'black screen', 'dead stream', 'we are watching a box', 'bro is streaming his wallpaper', 'is he even here',
      'turn on the screen buddy', '@{ch} hello??', 'still a box', 'i left and came back and its a box',
      'my screensaver has more going on', 'should we call someone', 'i have seen every pixel of this',
      'the box won', 'anyone wanna play cards',
    ],
    leaving: [
      'o7', '?', 'LOL', 'Aware', 'Bedge',
      'im out', 'unwatchable', 'a whole minute of nothing Aware', 'clicking off', 'bye box',
    ],
  },

  justChatting: {
    hyped: [
      '{chemote}L', 'WW', 'LOL', 'LO', 'Cinema', 'OOOO', 'BAND', 'dancin',
      'yap session OOOO', 'he is so back', 'peak just chatting', 'talk about grandma again', '@{ch} LOL',
      'this is the good part', 'look at that face', 'big face', 'he takes up my whole monitor', 'story time??',
    ],
    fine: [
      'mhm', 'waga', 'aga', 'Classic', 'LO', 'Clueless',
      'hi chat aga', 'just a guy and his face', 'he is looking right at me', 'i feel like im on a call with him',
      'nice lighting', 'what camera is that', 'sit up straight', 'posture check', 'he has not blinked once',
      'is he looking at chat or at himself', 'he checks his own hair', 'ok who starts', 'so whats new',
      'ask him something', 'how was ur weekend {ch}', 'he looks tired', 'he looks great shut up',
      'whats that on the wall', 'this is what i put on while i cook', 'no game just vibes', 'interview arc',
      'my mom likes this part', 'zoom out a bit', 'zoom in',
    ],
    bored: [
      'FASTER', 'yap', 'Wokege', 'podcast', 'zzz', 'Bedge',
      'bro just talking in fucking circles', // verbatim: chat.md, log 12-10 04:08:07
      '10 page speech no shoutout', // verbatim: chat.md, log 12-11 03:19:48
      'play something', 'when are we playing', '@{ch} play something', 'its just a head', 'a floating head',
      'i know his face now thanks', 'the head again', 'podcast with one guy', 'ok put the head back in the corner',
      'dentist waiting room stream',
    ],
    leaving: [
      'o7', 'Bedge', 'zzz', 'Aware', 'sadE',
      'podcast stream', 'im going to bed', 'bro forgot he has games', 'clicking off', 'nice talking to u',
    ],
  },

  code: {
    hyped: [
      'clauding', 'OOOO', 'LETHIMCOOK', 'AURA', 'JARVIS', 'BAND', 'clanker', 'Cinema', 'NAHH', 'W', 'EZ',
      'Let the clanker cook', // verbatim: chat.md, log 12-12 01:04:34
      'MEGA COOKING',
      'this is peak content', // verbatim: chat.md, log 12-11 23:30:12 (x4)
      'clauding juice me up', // verbatim: chat.md, log 12-12 06:28:41
      'This is peak fucking content', // verbatim: research/chat.md, log 12-12 05:28:51
      'CEO POV', // verbatim: research/prompts.md section 6 (chat on his screen)
      'AI COMPANY CEO', // verbatim: research/prompts.md section 6 (chat on his screen)
      'look at it go', '@{ch} KEEP PROMPTING', 'he didnt even say please', 'ITS DOING IT', 'it wrote all that??',
      'my whole job in 4 seconds', 'i went to school for this Aware', 'the bar is moving OOOO', 'type faster {ch}',
      'one more prompt', 'i have no idea whats happening and i love it', 'green text = good',
      'its so fast i cant read it', 'nobody touch the keyboard',
    ],
    fine: [
      'clauding', 'mhm', 'HECKLER', 'Nerd', 'grek', 'HUH', 'Clueless', 'Pointless', 'Aware', 'JARVIS', 'LO', '???',
      'Classic',
      'make no mistakes',
      'tell claude to make no mistakes @{ch}', // verbatim: chat.md, log 12-10 02:08:40
      'how many prompts deep are we', // verbatim: research/timeline.md, chat on his screen
      'context is the bottleneck did u just realise', // verbatim: research/prompts.md section 6 (chat on his screen)
      'add cutscene to admin panel', // verbatim: research/prompts.md section 6 (chat on his screen)
      'what is it doing', 'he cant read it LOL', 'read the code chat', '@{ch} what is it doing', 'is it done?',
      'is {work} done yet', 'what is {work}', 'he is on {work} again', '{work} is taking its time',
      'scroll up', 'dont scroll', 'what language is that', 'english mostly', 'why is it talking to itself',
      'it says Edit. who said u could edit', 'i saw a typo', 'where', 'which button makes the game',
      'does he know what any of this says', 'he nods like he understands', 'that word looked bad',
      'ok i recognized one word', 'so u just ask it', 'i asked mine for a recipe once', 'say please to it',
      'is it mad at us', 'whats the bar for', 'three bars. one per something', 'im learning so much (no)',
      'my uncle does this but slower', 'tell it im watching', 'why is he whispering to it',
      'claude reads faster than me', 'does it get weekends', 'ask it where it lives', 'what if it says no',
      'he typed with two fingers', 'dollar sign bad right', 'it said Thinking and i felt that',
    ],
    bored: [
      'FASTER', 'zzz', 'Pointless', 'Wokege', 'Bedge', 'ResidentSleeper', '??', 'Aware', 'HUH', 'GAMBA', 'waiting',
      'OMEGALUL is he writing a book', // verbatim: chat.md, log 12-10 04:07:55
      "IT'S WAITING FOR U LOL", // verbatim: chat.md, log 12-09 03:18:51 (x3)
      'CLAUDE IS WAITING ON U', // verbatim: chat.md, log 12-11 04:58:08
      'Pointless im tired boss', // verbatim: chat.md, log 12-10 02:16:07 (x61)
      'NO CHANCE BRO, ITS NOT REALLY STREAM CONTENT', // verbatim: chat.md, log 12-09 00:55:52
      'this is so boring', // verbatim: chat.md, log 12-11 02:57:09 (x3)
      'FASTER NO SLEEP CLANKER', // verbatim: chat.md, log 12-10 05:40:46
      'SLOW AF', // verbatim: research/prompts.md section 6 (chat on his screen)
      'play gacha while it cooks', 'code again Wokege', 'its just text', 'scrolling text simulator',
      '@{ch} FASTER', 'is it done yet?', 'we are reading. on a stream', 'its homework', 'turn it into a game already',
      'can it cook off screen', 'put a game next to it at least', 'subtitles for what', 'half the screen is words',
      'im reading the words. theyre bad', 'i do this at work', 'i came home from work to watch work',
      'wake me when something moves', 'i fell asleep on {work}', 'white text black screen my favorite show',
      'play something on the side pls', 'its a text file {ch}', 'my printer is more exciting',
      'nobody is reading this', 'i read all of it. dont', 'ok we saw the code. next',
    ],
    leaving: [
      'o7', 'ResidentSleeper', 'Aware', 'Bedge', 'zzz',
      'leave it and go do something else now', // verbatim: chat.md, log 12-09 01:35:05 (x2)
      '@{ch} this game isnt worth it, its just too boring', // verbatim: chat.md, log 12-14 01:55:27 (x3)
      'im out', 'unwatchable', 'see you at release', 'clicking off', 'call me when its a game',
    ],
  },

  gacha: {
    hyped: [
      'GAMBA', 'OOOO', 'MAXWIN', 'BAND', 'SOYSCREAM', 'PepeLaugh', 'MONKA',
      'one more', 'SPIN IT', 'BIG BET', 'he cant stop LOL', '@{ch} BIG BET', 'MIDDLE MIDDLE MIDDLE',
      'COME ON BALL', 'i can feel it', 'this one', 'THIS ONE', 'not this one', 'the next one i swear',
      'its going middle', 'ITS GOING MIDDLE', 'no its not', 'blow on it', 'touch the screen chat', 'my heart',
      'im gambling with his money and its great', 'DONT STOP NOW', 'bounce bounce bounce',
    ],
    fine: [
      'GAMBA', 'mhm', 'LO', 'PepeLaugh', 'Copege', 'MAXWIN', 'Clueless',
      'one more spin trust', 'rare again', 'the pegs are rigged', 'odds??', '@{ch} one more', 'aim for the middle',
      'u cant aim it', 'the third peg is bent', 'he loves this machine', 'left side is cursed', 'who designed this',
      'plink', 'plink plink plink', 'that sound is in my dreams', 'its due', 'its never due thats not how it works',
      'ok math guy', 'i had a dream it hit', 'my ball is the next one', 'go left', 'GO RIGHT', 'wrong way',
      'so close to being close', 'what does the middle pay', 'a hundred times', 'a hundred times WHAT',
      'he bounced off the same peg twice', 'its a bean machine we had one at school', 'tilt it',
      'shake the table', 'just this one and then bed', 'im calling it. rare', 'the smiley is judging him',
      'purple is good right', 'drop two at once', 'i named that one kevin', 'kevin no', 'go kevin',
      'that one was shy', 'it waved at me', 'where do the balls go', 'theres a guy under there with a bucket', 'bucket guy having a day',
      'i trust the small ones', 'dont trust the small ones', 'that peg knows what it did', 'it goes so well until it doesnt', 'do a trick shot',
      'thats the trick', 'my horoscope said pegs', 'left left left right. thats the code', 'thats not the code', 'somebody write down every bounce',
      'im on page four', 'close ur eyes its better', 'i closed my eyes did we win', 'that smiley owes me money', 'i would frame that bounce',
      'bounce bounce bounce sad', 'they should make one with soup', 'who polishes the pegs', 'thats a lonely job', 'that ball went to see the world',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'GAMBA', '??', 'Copege', 'SAJ',
      'raise the bet', 'common common common', 'bet more or leave', 'its always common', 'gacha again HUH',
      'ok but the game?', 'small bets Aware', '@{ch} raise it', 'balls falling down for an hour',
      'ok it fell. again', 'gravity still works', 'grey again', 'i know how this ends (grey)',
      'can the ball at least explode', 'we saw this ball already', 'my nephew has this toy',
      'at least drop ten', 'press the pink one', 'x10 or i sleep', 'this machine has one trick',
      'even the smiley is bored', 'i started counting pegs', 'theres a lot of pegs', 'do a different game',
      'my eyes just go down now', 'he forgot he has other games',
      'i have watched paint with more plot', 'put a face on the ball', 'now i feel bad for the ball', 'the ball knows the way by now',
      'is there a level two', 'what is above the pegs', 'more pegs probably', 'i fell asleep and dreamed of pegs', 'at least let the ball win once',
    ],
    leaving: [
      'o7', 'Aware', 'sadE',
      'just gambling Aware', 'commons all day', 'im out', 'clicking off', 'ok ive seen enough balls',
      'the house wins. bye',
    ],
  },

  gachaIdle: {
    hyped: [
      'SPIN', '??', 'GAMBA??', 'GAMBA', 'press the button', 'spin it FASTER', 'DROP ONE', 'the big yellow one',
      'DROP IT',
    ],
    fine: [
      'SPIN', 'HUH', 'GAMBA',
      'he forgot to spin', 'drop a ball buddy', 'its just sitting there', '@{ch} SPIN', 'where are the balls',
      'no balls', 'did he run out of balls', 'the machine is looking at him', 'the smiley is waiting',
      'is it broken', 'did it freeze', 'hes scared of it now', 'press space', 'press the yellow button',
      'its right there', 'ok drop one for me', 'i would like one ball please', 'one ball and i do my homework',
      'the pegs miss him', 'its so quiet', 'plug it back in', 'who unplugged it', 'even a small one',
      'he is letting it cool down', 'it needs a coin', 'put a coin in', 'hello machine', 'just the one',
      'a machine with no balls is a wall', 'come on hit it', 'someone lean on the space bar',
    ],
    bored: [
      'SPIN', 'FASTER', 'GAMBA', 'Wokege', 'zzz', 'idle slot machine Cinema', 'the balls are on strike',
      'its a picture of a casino', 'drop something', 'nothing is falling', 'watching pegs',
      'the pegs dont do anything on their own', 'its a wall with lights', 'at least gamble',
      'he turned gambling into a screensaver', 'did the ball budget run out', 'spin or put it away',
      'i would click it for him', 'ive been staring at a yellow button', 'no balls no fun',
      'my microwave has more lights', 'machine is asleep too', 'one ball. one. any ball', 'he has a button for this',
      'tap it with ur nose idc', 'this is a lamp now', 'close it if ur not gonna', 'the smiley gave up',
      'who watches a slot machine', 'we do apparently',
    ],
    leaving: [
      'o7', 'sadE', 'not even gambling Aware', 'idle gacha stream LOL', 'im out', 'bye pegs', 'he forgot about it',
    ],
  },

  gachaAuto: {
    hyped: [
      'OOOO', 'GAMBA', 'MAXWIN', 'LO', 'clauding',
      'claude is spinning for him LOL', 'AUTO GAMBA', 'clauding GAMBA', 'he automated gambling Aware',
      'THE ROBOT IS GAMBLING', 'claude has better luck than him', 'let him gamble',
    ],
    fine: [
      'mhm', 'GAMBA', 'Clueless',
      "he's not even clicking", // stream.md section 10's chat line
      'auto spin andy', 'hands free', 'the clanker gambles now', 'he hired someone to gamble', 'does claude like it',
      'who keeps the winnings', 'claude is gonna want a cut', 'so its claudes fault now', 'look mom no hands',
      'he pays a robot to lose his money', 'one ball a second like a clock', 'what if it gets addicted',
      'claude says one more', 'teach it to stop', 'dont teach it to stop',
      'the robot has a system', 'the system is losing', 'claude said please to the ball', 'does the robot get tired', 'its thumb must hurt',
      'claude does not have a thumb', 'a robot feeding a robot', 'my vacuum does this with the wall', 'who do we cheer for now', 'go claude go',
      'he trusts it with the card', 'claude has the CARD??', 'is this a job', 'it is a job now', 'put that on its cv',
      'the ball looks scared of claude', 'it knows the odds and does it anyway', 'thats the most human thing it does',
      'he has both hands free and uses neither', 'it gambles very politely', 'thank you machine. it says that every time',
      'he could be cooking dinner right now', 'is he cooking dinner', 'claude has been very brave', 'one more it says. in a very calm voice',
      'its got the wrist for it', 'it has no wrist', 'claude wrote down every bounce', 'it wrote a report about the bounces',
      'the report says buy more balls',
    ],
    bored: [
      'FASTER', 'Wokege', 'Aware',
      'press it yourself', 'bot is playing for him', '@{ch} click it yourself', 'so what do YOU do here',
      'claude plays claude pays', 'he is a spectator too', 'robot drops ball. wow', 'at least yell at it',
      'nobody is even at the machine',
      'nobody in this room is playing', 'even claude is looking out of the window', 'is anyone driving', 'we could all just go home',
      'wake me when a human touches it', 'my screensaver has more plot', 'take the wheel {ch}', 'the robot wants a break', 'free claude',
      'he could at least watch', 'somebody clap for the robot', 'clap. ok', 'this is a factory now', 'what time does the factory close',
      'a robot plays a machine for a man who isnt looking',
    ],
    leaving: ['o7', 'even the gambling is AI now', 'clanker stream', 'im out', 'the robot can have it'],
  },

  deadwatchGood: {
    hyped: [
      'HEADSHOT', 'OOOO', 'WW', 'AURA', 'EZ', 'DIFF', 'BAND', 'clean',
      'EZ Clap', 'aim is insane', 'he still has it', 'former pro btw', '@{ch} EZ', 'he is cracked',
      'how is he hitting these', 'clip that', 'the dead should be scared of HIM', 'HE DOESNT MISS',
      'they dont even get to the door', 'HEAD HEAD HEAD', 'ok who gave him coffee', 'stop hes already dead',
      'thats three with one mag', 'his mouse is on fire', 'that flick', 'THAT FLICK',
    ],
    fine: [
      'EZ', 'nice', 'mhm', 'Classic', 'W', 'AURA', 'W aim', 'he locked in', 'not bad', 'ok he can aim', 'warming up',
      'headshots only', 'good round', 'that one came through the wall', 'the wall has a hole in it',
      'they climb in there watch', 'left window', 'right behind the tram', 'one shot one guy', 'keep moving',
      'he backs up like a pro', 'the feet work is nice', 'he heard that one coming', 'talk to us while u shoot',
      'who do we play as in this', 'the tram never comes', 'is this a train station', 'tram depot',
      'why do they want the tram so bad', 'maybe they just wanna go home', 'grandpa zombie down', 'save the shotgun',
      'use the shotgun', 'ok im sitting up now', 'he does this without looking', 'do they respawn',
      'sir this is a shooter and hes winning',
    ],
    bored: [
      'FASTER', 'mid', 'Wokege', 'zzz', 'EZ', 'ok and', 'shooter again', 'too easy for him', 'they walk so slow',
      'make them run', 'another one. bang. ok', 'give the zombies a gun', 'he won this already in his head',
      'play it blindfolded', 'use only the pistol', 'the zombies are bored too', 'same tram', 'play it on hard',
      'is there a hard mode', 'im rooting for the dead guys now', 'this is just cleaning', 'he is mowing the lawn',
      'ok we get it u can aim', 'wake me up if one gets him', 'nobody is in danger here', 'let one in',
      'let them in it would be funny', 'try the other window', 'no talking no fun', 'say something while u do it',
    ],
    leaving: [
      'o7', 'Aware', 'aim cant save this', 'nice shot still leaving', 'im out', 'gg i guess', 'good aim bad stream',
    ],
  },

  deadwatchBad: {
    hyped: [
      'LOL', 'LO', 'OMEGALUL', 'NAHH', 'Classic', 'PepeLaugh',
      'aim is cooked LO', 'he cant hit anything', 'reload buddy', 'THE WALL IS DEAD', 'he shot the tram',
      'WHAT WAS HE SHOOTING', 'the zombie felt bad for him', 'BEHIND U', 'hes shooting the lights',
    ],
    fine: [
      'LOL', 'LO', 'HUH', 'Concerned',
      'watch ur back', 'he forgot to reload', 'skill issue', 'behind you', 'aim assist where', '@{ch} reload',
      'the wall has done nothing to you', 'missed', 'missed again', 'whole mag for one guy', 'lower ur sens',
      'raise ur sens', 'its the mouse', 'sure its the mouse', 'he used to be a pro', 'when', 'who hired him',
      'aim for the big round part', 'the head is on top', 'shoot the slow one', 'theyre all slow',
      'my little sister is better at this', 'close one eye', 'he closes both', 'try the other hand',
      'he panics so loud', 'ok breathe', 'walk backwards', 'NOT INTO THE CORNER', 'he went in the corner',
      'its ok they have time', 'lag', 'it was not lag', 'the zombie waited for him LOL',
    ],
    bored: [
      'FASTER', 'Wokege', 'painful', 'sadE', 'LO',
      'aim is cooked', 'he missed the whole wave', 'hit one. any one', 'my eyes hurt', 'i could do this drunk',
      'i could do this asleep', 'give me the mouse', 'let the cat play', 'the tram has more kills',
      'he is a danger to walls', 'are they paying him to miss', 'bullets are free right', 'is he even looking',
      'turn the monitor on', 'use the shotgun its bigger', 'shotgun cant miss. he can', 'dont they teach this',
      'ok let someone else try', 'the zombies are getting confident', 'theyre not even hurrying', 'one hit. ONE',
      'put him in the tutorial', 'who taught him this', 'he learned from a book', 'sell the mouse',
      'he aims like he parks',
    ],
    leaving: ['o7', 'Aware', 'unwatchable aim', 'im out', 'the zombies earned it', 'i cant look'],
  },

  deadwatchUp: {
    hyped: [
      'HUH', 'wait', 'modCheck', 'PaceMan', '{chemote}L',
      'here we go', 'go go go', 'shoot something', 'any second now', 'HES HOLDING THE GUN',
    ],
    fine: [
      'HUH', '??', 'wait', 'modCheck', 'PaceMan', 'mhm', 'Clueless',
      'well go on', 'shoot something', 'left click buddy', 'any day now', 'is he playing or', 'the gun works you know',
      'is the mouse plugged in', 'he is reading the controls', 'any key buddy', '3 2 1', 'he is admiring the depot',
      'nice place', 'the lamp is flickering', 'wasd', 'its loaded i checked', 'try the trigger', 'they are coming btw',
      'who is that at the window', 'say hi to them', 'he is waiting for backup', 'there is no backup',
    ],
    bored: [
      'modCheck', 'FASTER', 'Wokege', 'zzz',
      'shoot something', 'any day now', 'left click buddy', 'he is standing there', 'museum tour',
      'its a nice floor yes', 'at least walk',
    ],
    leaving: ['o7', 'modCheck', 'Aware', 'im out', 'Bedge', 'he forgot which button shoots'],
  },

  deadwatchIdle: {
    hyped: [
      '??', 'HELLO', 'AFK?',
      'he is typing in the other window LOL', 'he left deadwatch running', 'WHO IS HOLDING THE GUN',
      'they are eating u', 'the gun is just floating there',
    ],
    fine: [
      'AFK?', '??', 'hello??',
      'wake up', 'hes not even playing', 'they are eating u', '@{ch} AFK?', 'he is just standing there',
      'the zombies are confused', 'free buffet', 'someone take the gun', 'they are being polite about it',
      'he put the gun down', 'turn around', 'TURN AROUND', 'theres one at the window', 'there is one right there',
      'did he go get food', 'he is getting food', 'bring us some', 'one of them is waving', 'he is chewing on the vest',
      'the tram driver would never', 'pick up the mouse', 'touch the mouse', 'the mouse is lonely',
      'who is winning', 'not him', 'its ok they are slow', 'they have all day', 'he trusts them',
      'maybe if he stands still they cant see him', 'thats for dinosaurs',
    ],
    bored: [
      'AFK', 'Wokege', 'FASTER', 'ADHD', 'zzz',
      "he's AFK", // stream.md section 17's chat line
      'idle shooter Cinema', 'a man in a depot', 'its a tram museum', 'the zombies do more than him',
      'give the zombies the stream', 'they walk in they bite him they walk out', 'even the zombies are bored',
      'is this a photo', 'nobody is home', 'whats the zombies name', 'that ones steve', 'steve is trying his best',
      'go steve', 'steve deserves the channel', 'he has a gun and no plan', 'hold w. hold anything',
      'the lamp is the only thing moving', 'i am watching a man get chewed', 'lunch break??', 'long lunch',
      'at this point let them have it', 'can we vote for the zombies', 'its giving mannequin', 'poke him',
      'blink if u need help', 'stream it to the zombies then',
    ],
    leaving: [
      'o7', 'Aware', 'unwatchable', // stream.md section 17's chat line
      'AFK stream im out', 'he left the shooter on and left Aware', 'steve won', 'bye steve',
    ],
  },

  deadwatchAutopilot: {
    hyped: [
      'LOL', 'NAHH', 'HUH',
      'is he even aiming', 'spray and pray LOL', 'aimbot when', 'he is painting the ceiling', 'WHAT IS HE SHOOTING AT',
    ],
    fine: [
      'HUH', 'Sus',
      'wake up', 'hes not looking', 'spraying the ceiling', 'autopilot andy', 'the ceiling is clear sir',
      'ok that wall is dead', 'aim AT them', 'the dead ones are over there', 'he is shooting by ear',
      'is his elbow on the mouse', 'click click click', 'he thinks noise scares them', 'he is fighting the building',
      'save some for the zombies', 'there is a crosshair u know',
    ],
    bored: [
      'zzz', 'FASTER', 'Wokege',
      'wake up', 'not even trying', 'npc gameplay', '@{ch} wake up', 'my cat plays like this', 'random bullets go',
      'look at the screen pls', 'he is thinking about lunch', 'sprinkler', 'he turned into a sprinkler',
    ],
    leaving: ['o7', 'autopilot stream', 'clicking off', 'bro is an NPC', 'the ceiling won'],
  },

  gameIdle: {
    hyped: [
      'OOOO', 'PaceMan', 'GOTY', 'Banger',
      'PLAY IT', 'is that the game OOOO', 'press play', 'LETS SEE IT', 'SHOW THE CARS', 'GIVE HIM THE CONTROLLER',
      'ITS RUNNING', 'it plays itself??', 'he made that??', 'i want a turn', 'the mouse is rolling OOOO',
    ],
    fine: [
      'HUH', 'mhm', 'Clueless', 'LO',
      'play it', 'show us driving', 'press play buddy', 'thats the game?', '@{ch} play it', 'who is driving',
      'its playing without him', 'the game doesnt need him', 'is that the computer playing',
      'the computer is better at it', 'it does fine on its own', 'did he make that', 'claude made that',
      'he watched claude make that', 'its a trailer', 'is this the menu', 'looks kinda real', 'dont look too close',
      'whats the goal', 'nobody knows yet', 'is it out', 'where do i get it', 'my turn', 'looks better than last week',
      'why is it dark', 'the mouse knows the way', 'go little guy', 'the mouse does not need u {ch}',
      'he is letting it warm up', 'hands on the keyboard sir', 'take the wheel', 'the big blue button',
      'its been driving alone this whole time', 'does it stop at some point', 'whos a good self playing game',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'HUH',
      'play it or close it', 'loading screen Cinema', 'its a screensaver now', 'its playing itself Aware',
      'we are watching a game watch itself', 'nobody is playing', 'he owns a keyboard', 'so do we play it or',
      'demo mode at the store', 'like the tvs at the store', 'pls touch a key', 'why make a game and not play it',
      'its going in circles', 'it did this part already', 'i know the road by now', 'same bit again',
      'hes scared to play it', 'its bad isnt it', 'he knows its bad', 'let chat play', 'the computer is bored too',
      'i can see the play button from here', 'go in or get out', 'window shopping stream', 'my aquarium has more plot',
      'ok it rolls. and', 'press literally anything', 'the autopilot is carrying',
    ],
    leaving: ['o7', 'Aware', 'he wont play his own game Aware', 'im out', 'not even playing it', 'ok have fun game'],
  },

  inbox: {
    hyped: [
      'Sus', 'OOOO', 'Nerd', 'dono??',
      'READ IT', 'who emailed', 'sponsor OOOO', 'reading emails live LOL', 'OPEN IT', 'how many unread', 'scroll down',
      'WHAT DID IT SAY',
    ],
    fine: [
      'Nerd', 'spam', 'HUH', 'Sus',
      'why are we watching his inbox', // economy.md's line for email on stream
      'email andy', 'archive it', 'unsubscribe LOL', '@{ch} read it', 'who still emails', 'my mom emails',
      'dont click it', 'click it', 'that one is a scam', 'they all look like scams', 'answer that one', 'thats rude',
      'he reads with his lips', 'how much do they pay him', 'i sent him one', 'did u get my email {ch}',
      'reply lol', 'just write no', 'sign it kind regards', 'he has 4000 unread i saw it', 'star it',
      'zoom in i cant read', 'wait go back', 'mark as read and run',
    ],
    bored: [
      'FASTER', 'zzz', 'Wokege',
      'archive all', 'nobody cares about emails', 'office job stream', 'he is doing admin', 'do ur taxes next',
      'my inbox is sadder', 'close the mail', 'reply all and leave',
      'we have those at home',
    ],
    leaving: ['o7', 'Aware', 'he is reading emails on stream Aware', 'clicking off', 'im out', 'kind regards bye'],
  },
}

/** What chat calls for while Claude builds each feature on stream, and what it says when that one is done. */
export const FEATURE_CHAT: Readonly<Record<FeatureId, Readonly<Record<'work' | 'done', readonly string[]>>>> = {
  wagon: {
    work: [
      'make it bumpy', 'give the ox a hat', 'does it need horses', 'it needs a river', 'more pixels', 'less pixels',
      'add dysentery', 'put grandma in the wagon',
    ],
    done: ['WAGON DONE', 'the wagon rolls', 'ok lets go west', 'get in the wagon'],
  },
  car: {
    work: [
      'make it red', 'red is faster', 'four wheels pls', 'does it have wheels yet', 'VROOM', 'add a horn',
      'BIGGER HORN', 'cup holders',
    ],
    done: ['THE CAR IS DONE', 'it has all four wheels', 'who wants to drive', 'shotgun'],
  },
  track: {
    work: [
      'more cones', 'add a loop', 'make it a circle', 'not a circle', 'put a tree in the middle',
      'which way does it go', 'pit stop pls', 'a longer straight',
    ],
    done: ['TRACK DONE', 'green flag', 'start your engines', 'who is racing'],
  },
  ramps: {
    work: [
      'HIGHER', 'steeper', 'point it at the sun', 'where do we land', 'thats a wall not a ramp', 'add a second ramp',
      'bus. put a bus', 'math is for ramps',
    ],
    done: ['RAMPS DONE', 'now jump it', 'send the car', 'who is insured'],
  },
  tricks: {
    work: [
      'kickflip', 'a car cant kickflip', 'let it kickflip', 'backflip when', 'give points for crashing', 'more points',
      'name one after me', 'call it the {ch}',
    ],
    done: ['TRICKS DONE', 'show us a flip', 'do all of them', 'ok flip something'],
  },
  family: {
    work: [
      'is grandma in it', 'grandma gets the front seat', 'add a dog', 'the dog first', 'give dad a mustache',
      'why are they all staring', 'the kid looks mad', 'do they have names',
    ],
    done: ['family done', 'everybody in the car', 'HI GRANDMA', 'the dog made it in'],
  },
  packing: {
    work: [
      'its tetris', 'make it fit', 'bigger trunk', 'let us pack the dog', 'do not pack the dog', 'the tv stays',
      'more tape', 'put a couch in the list',
    ],
    done: ['packing done', 'close the trunk', 'sit on it till it closes', 'ok pack me'],
  },
  storm: {
    work: [
      'make it scarier', 'BIGGER STORM', 'give it a face', 'do not give it a face', 'add thunder', 'can it talk',
      'put cows in it', 'slower pls im scared',
    ],
    done: ['STORM DONE', 'run', 'its behind us isnt it', 'close the windows'],
  },
  wheel: {
    work: [
      'more holes', 'less holes', 'make it cheddar', 'gouda pls', 'does it smell', 'make it stinky', 'let me eat it',
      'its rounder than my car', 'the car guys are making cheese', 'cut a slice out', 'melt it', 'add wax',
    ],
    done: ['THE CHEESE IS DONE', 'who wants a slice', 'it rolls', 'dont eat it', 'thats a good looking cheese'],
  },
  mouse: {
    work: [
      'bigger ears', 'make him fatter', 'give him a job', 'he needs a hat', 'he has a helmet', 'does he have a name',
      'make him smile', 'dont make him smile', 'more whiskers', 'little shoes', 'he looks like my boss', 'no tail??',
    ],
    done: ['THE MOUSE IS DONE', 'LOOK AT HIM', 'hi little guy', 'i would die for him', 'hes perfect dont touch him'],
  },
  balance: {
    work: [
      'make him wobble', 'MORE WOBBLE', 'less wobble', 'let him fall', 'make it harder', 'make it easier pls',
      'i cant even stand on a skateboard', 'physics class', 'gravity is hard', 'he keeps typing the word lean',
    ],
    done: ['BALANCE DONE', 'he can fall properly now', 'now fall', 'show us the wobble', 'my turn to fall'],
  },
  jump: {
    work: [
      'higher', 'HIGHER THAN THAT', 'double jump', 'NO double jump', 'can mice jump', 'yes they can jump',
      'let him fly', 'add a boing', 'make him do a flip', 'on the thunk',
    ],
    done: ['HE CAN JUMP', 'JUMPING DONE', 'jump', 'jump off something', 'over the wagon now'],
  },
  heap: {
    work: [
      'put the bus on it', 'put the wagon on it', 'put MY car on it', 'its a trash mountain', 'its HIS trash',
      'add a lake', 'where does it end', 'a cable car for old people', 'more ramps', 'put a couch halfway up',
      'a bench would be nice',
    ],
    done: ['THE MOUNTAIN IS DONE', 'thats a lot of garbage', 'who climbs first', 'its beautiful', 'bring snacks'],
  },
  camera: {
    work: [
      'closer', 'TOO CLOSE', 'follow the mouse', 'follow the cheese', 'drone shot', 'why is it upside down', 'look UP',
      'zoom', 'shake it when he falls', 'let us see his face',
    ],
    done: ['camera done', 'i can see everything', 'cinema', 'say cheese', 'SAY CHEESE'],
  },
  sound: {
    work: [
      'SQUEAK', 'more squeak', 'less squeak', 'add a tuba', 'it needs a tuba', 'who sings it', 'let me sing it',
      'boss music', 'i made a beat for this', 'a sad song when he falls', 'my cat hates this already',
    ],
    done: ['IT SQUEAKS', 'turn it UP', 'this goes so hard', 'the tuba made it in', 'new ringtone'],
  },
  menus: {
    work: [
      'make the button bigger', 'BIGGER BUTTON', 'put his face on it', 'comic sans', 'NOT comic sans',
      'where is options', 'add credits', 'put chat in the credits', 'my name goes in the credits',
      'a loading bar that lies',
    ],
    done: [
      'IT HAS A TITLE SCREEN', 'PRESS START', 'it looks like a real game', 'am i in the credits',
      'who is in the credits',
    ],
  },
}

/** "new idea. delete everything.": the car games go, with the {n} bugs that were open in them. */
export const PIVOT_CHAT: readonly string[] = [
  'o7', 'NAHH', 'Aware', 'OMEGALUL', 'HUH', 'HE DELETED THE CAR GAME', 'HE DELETED ALL OF IT', 'o7 car', 'o7 wagon',
  'WHERE IS THE CAR', 'the car was FINE', 'the car was not fine', 'WHY A CHEESE', 'is that a cheese', 'on a CHEESE',
  'they took his car LOL', 'four wheels was too many',
  '{n} bugs fixed LOL', 'thats one way to fix {n} bugs', 'did he keep a copy', 'he did not keep a copy',
  'all that money for a car', 'he does this every time', 'new game who dis', 'grandma was in that car',
  'ok the cheese is cute tho', 'i liked the bus', 'nobody tell the car guys', 'from the top then',
]

/** While Fast is on, beside the code: what it costs. */
export const FAST_CHAT: readonly string[] = [
  '-1k per second LO @{Ch}', // verbatim: chat.md, log 12-09 01:42:50
  "it's the fast mode that's using credits {ch}", // verbatim: chat.md, log 12-09 03:02:27 (x3)
  'DISABLE FAST MODE {CH}', // verbatim: research/timeline.md, chat on his screen
  'BRO UR RICH', // verbatim: research/timeline.md, chat on his screen
  'FAST MODE OOOO', 'zoom zoom', 'he pays double to wait half', 'the money is going faster too', 'look at the dollars',
  'it types so angry', 'thats a car. thats a used car per minute', 'turbo button',
]

/** While Claude heads the wrong way on stream, before he steers it. */
export const WRONG_TURN_CHAT: readonly string[] = [
  'STEER IT', 'TELL IT NO', '@{ch} STEER IT', 'JARVIS NO', 'NO NO NO', 'HUH',
  'TELL IT', // verbatim: research/prompts.md section 6 (chat on his screen)
  'who asked for that', 'nobody asked for that', 'it went rogue LOL', 'STOP IT', 'its doing its own thing',
  'thats not what u said', 'read it {ch} READ IT', 'type fast', 'the yellow text is bad right', 'he hasnt noticed',
  'HE HASNT NOTICED', 'claude no', 'why would it do that', 'it sounds so sure too', 'let it cook tho',
  'NO dont let it cook', 'yell at it', 'its freelancing',
]

/** While he talks a sponsor's line. */
export const AD_CHAT: readonly string[] = [
  '#ad', // verbatim token: chat.md, posted in 1,454 messages Dec 10-14
  'ad read Cinema', 'say it with feeling', 'sellout LOL', 'W sponsor', 'he read it so fast', 'he doesnt use that',
  'smile {ch}', 'how much for that sentence', 'im buying two', 'he said it like a hostage', 'skip', 'get that bag',
]

/**
 * What chat types about talking, only in the seconds after he did. Regression (2026-12-28, two testers): "he yapping"
 * came in the first minute of day 1, before he had said a word.
 */
export const TALKED_CHAT: readonly string[] = [
  'mhm', 'true', 'real', 'aga', 'hesRight', 'he yapping', 'sez u', 'what is he talking about', '@{ch} true',
  'so true', 'he said what', 'WHAT did he say', 'can someone write that down', 'he just says things', 'no',
  'not true', 'thats what i said', 'he has a point', 'he does not have a point', 'i was not listening',
  'say it again slower', 'quote of the day', 'preach', 'my dad says that', 'did he just', 'he is talking to us',
  'i heard my name', 'louder', 'less loud', 'who is he talking to', 'ok but why', 'sir what', 'agree to disagree',
  'he gets louder when hes wrong', 'im writing that on my wall', 'source?', 'he made that up',
  'nod if u understood that', 'didnt understand but W', 'the voice today',
  'put it on a pillow', 'my teacher said that once and got fired', 'thats not how that works', 'thats exactly how that works',
  'i agree with the second half', 'there was no second half', 'he practiced that', 'that sentence had no brakes', 'where was he going with that',
  'he got lost in it', 'he came out the other side', 'i understood one word and it was the', 'my dog tilted his head',
  'im using that at work tomorrow', 'i used it at work. im home now', 'it was over so fast', 'poet', 'thats a whole podcast',
  'louder for the guy in the bath', 'im the guy in the bath',
]

// ---------------------------------------------------------------------------------------------------------------------
// The big moments own chat: while one is on, nobody talks about anything else (feed.ts stageOf). In capitals mostly,
// because it is loud, and with the number that is on the screen: {now} is the counter as it stands, {amount} the sum,
// {minutes} what it buys of Claude.

/** A Legendary or a Jackpot, while its counter climbs, and once the sum stands. */
export const WIN_CHAT: Readonly<Record<'climbs' | 'stands', readonly string[]>> = {
  climbs: [
    'OOOO', 'MAXWIN', 'SOYSCREAM', 'NAHHHH', 'BAND', 'GAMBA', 'MONKA', 'HOLY', '${now}??',
    '${now} AND ITS STILL GOING', 'its at ${now}', 'ITS STILL COUNTING', 'WHY IS IT STILL COUNTING', 'IT WONT STOP',
    'STOP COUNTING', 'DONT STOP COUNTING', 'thats more than my car', 'ok now its two of my cars',
    'WHAT IS IT GOING TO', 'THE SMILEY HAS TEETH', 'THE BALL HAS A FACE', 'IM STANDING UP', 'IM ON MY CHAIR',
    'mom come look', 'MOM', 'I WOKE UP MY BROTHER', 'my dog is barking', 'IT SAYS STUPID WIN', 'who names these',
    'NOBODY TOUCH ANYTHING', 'he is not breathing', 'WHERE DO THE COINS COME FROM', 'i cant see him anymore',
    'HE HIT IT', 'HE ACTUALLY HIT IT', 'i looked away for ONE second', 'WHAT HAPPENED I WAS IN THE KITCHEN',
    'IS THIS REAL MONEY', 'yes its real money',
  ],
  stands: [
    'OOOO', 'MAXWIN', 'SOYSCREAM', 'CLIP IT', 'BAND', 'WW', 'NAHH',
    '${amount} FROM ONE BALL', '${amount}', 'DO NOT SPIN AGAIN', 'HE IS GOING TO SPIN AGAIN', 'CASH OUT', 'WALK AWAY',
    'HE WONT WALK AWAY', 'thats {minutes} minutes of claude', '${amount} and he will lose it by dinner', 'buy a house',
    'buy me a house', 'SPLIT IT WITH CHAT', '{ch} its me ur cousin', 'my hands are shaking and i won nothing',
    'one ball. ONE', 'my yearly salary fell through some pegs', 'pay off my car {ch}', 'turn it off while ur ahead',
    'clip it before he spends it', 'ok im never making fun of the pegs again',
    'my landlord just fainted', 'frame the ball', 'marry the ball', 'where does the ball live now', 'name a street after that ball',
    'that peg gets a raise', 'somebody tell his mom', 'his mom is typing', 'do we tip the machine', 'buy the machine', 'that is a lot of tacos',
    'thats every taco', 'my calculator said a bad word', 'i screamed and my neighbor screamed back', 'do not look directly at it',
    'one for the museum', 'hide it from claude', 'claude has seen it', 'i told my boss and he is watching now', 'the smiley is happy for once',
    'he looks more scared than happy', 'somebody open a window', 'im calling my bank just to say hi', 'that ball can retire',
  ],
}
/** Beside those when it is the Jackpot. */
export const JACKPOT_CHAT: Readonly<Record<'climbs' | 'stands', readonly string[]>> = {
  climbs: [
    'JACKPOT', 'JACKPOT??', 'THE MIDDLE', 'IT WENT IN THE MIDDLE', 'MIDDLE MIDDLE MIDDLE', 'WE TOLD HIM MIDDLE',
    '100X', 'A HUNDRED TIMES', 'IT SAYS CALL YOUR MOM', 'CALL YOUR MOM', 'call her {ch}', 'I CALLED MY MOM',
    'she hung up', 'ive watched 2000 balls for this',
    'OOOO MAXWIN', // verbatim: chat.md, Dec 7 (x32)
    'HE ACTUALLY HIT THE MIDDLE',
  ],
  stands: [
    'JACKPOT', 'JACKPOT ${amount}', 'JACKPOT JACKPOT JACKPOT', '${amount}. ONE BALL. MIDDLE', 'i was here',
    'I WAS HERE FOR THIS',
  ],
}

/** The terminal went down, with a message that talks back: what fits any of them, and what fits each (CRASHES). */
export const CRASH_CHAT: readonly string[] = [
  'LMAOOOO', 'NAHH', 'HACKED', 'Degloved', 'OMEGALUL', 'o7', 'Aware', 'IT CRASHED', 'have u tried turning it off',
  'turn it off and on', 'o7 the laptop', 'ITS TALKING TO HIM', 'EVEN THE COMPUTER', 'the error is right tho',
  'buy a new one', 'HE BROKE IT', 'what did he press', 'HE PRESSED YES DIDNT HE', 'why is the error so mean',
  'my computer never says that', 'the computer has had enough', 'READ IT OUT LOUD {ch}', 'did he save',
  'he did not save', 'save?? what is save', 'i would simply not crash', 'its all red', 'WHO WROTE THIS ERROR',
  'get the IT guy', 'the IT guy quit', 'unplug it', 'throw it', 'smack the side', 'blow in it',
  'that was my favorite code', 'he killed claude', 'is claude ok', 'claude blink twice',
]
export const CRASH_SAYS: readonly (readonly string[])[] = [
  [
    '"it was you" LMAO', 'SKILL_ISSUE IS THE ACTUAL ERROR', 'it wont even tell him why', 'do not touch anything {ch}',
    'IT SAID ITS HIS FAULT', 'touching things is how we got here LOL',
  ],
  [
    '"your computer has run into you"', 'IT SAID HI TO US', 'hi computer', 'HI', 'it told him to learn to code',
    'YOU WILL NOT LMAO', '"it is a lot of information"',
  ],
  [
    'OUT OF MEMORY. HIS', '"yours. ours is fine"', 'he cooked. he COOKED',
    'nobody read the code thats the actual code', 'it said let him cook LOL', 'it warned him apparently',
  ],
  [
    '[Yes] [Also yes]', 'IT SENT IT TO HIS SCHOOL', 'my school got it too', '"they are not surprised" IM CRYING',
    'nobody can hack it now. W', 'click also yes',
  ],
  [
    'WHAT IS A SEGMENTATION FAULT', 'actually a segmentation fault is when', 'STOP TYPING', 'who is the one guy',
    '@{to} its you isnt it', 'its me im the one person', 'core dumped sounds like a me problem',
  ],
  ['THEY RAN OUT OF BLUE', 'BEIGE', 'I WANT THE BEIGE', 'BEIGE NEXT TIME', 'who used all the blue', 'red is what was left IM CRYING'],
  ['IT RAN AWAY', 'run little game run', 'its at the harbour i can see it', 'IT HAS THE HOODIE', 'STOP SAYING ONE MORE PROMPT', 'it looked happy'],
  ['IT IS LATER', '214 TIMES', 'i am at 300', 'press later again', 'one of THEIR minutes', 'since MARCH'],
  ['TOO MANY WHEELS', '4 is the normal amount', 'its the round one', 'the wheel got a lawyer before {ch} did', 'FREE THE WHEEL', 'which one is the round one'],
  ['LONGER', 'he looked at his phone', 'PUT THE PHONE DOWN', 'im waiting too', 'proud of u {ch}', 'nobody move'],
  ['OH', 'OH NO', 'who sold him this', 'HE MADE IT', 'THERE IS NO ENGINE', 'mine says that too. in my real car'],
  ['what flash', 'THERE WAS NEVER A TUESDAY', 'we saw nothing', 'hello new laptop', 'it was the weather', 'nothing happened chat'],
  ['thats my password', 'CHOOSE NOT SHOUT', 'we know all of them', 'he said it out loud again', 'its on the hoodie', 'mine is taken by everybody here too'],
]

/** ONESHOT: three prompts in a row with nothing wrong, and the little Claude blows the smoke off his gun. */
export const ONESHOT_CHAT: readonly string[] = [
  'ONESHOT', 'OOOO', 'WW', 'AURA', 'BAND', 'Cinema', 'clauding', 'NAHH', 'ONE SHOT', 'ONESHOT ONESHOT ONESHOT',
  'NO WAY', 'HE COOKED', 'THE SMOKE LMAO', 'little guy goes hard', 'W CLAUDE', 'three in a row??',
  'make no mistakes he said', 'and it made no mistakes', 'CLIP IT', 'it worked FIRST TRY', 'who gave him a gun',
  'he blew on it', 'HE BLEW ON THE GUN', 'look at the little guy', 'the walk', 'the WALK', 'give him a raise',
  'promote him', 'he works for free', 'no bugs??', 'dont jinx it', 'jinxed', 'i want him on my desk',
  'he has a hat in my heart', 'ok that was clean', 'nobody move', 'the coolest guy on this stream is orange',
  'put him on a shirt', 'does he do weddings', 'one prompt one kill',
]

/**
 * The light is on and what set it off is not on the stream: a terminal in the work row crashed, or did it in one. All
 * chat has is his face.
 */
export const UNSEEN_CHAT: Readonly<Record<'happy' | 'angry', readonly string[]>> = {
  angry: [
    'HUH', '???', 'MONKA', 'WHAT HAPPENED', 'what did he see', 'what is he looking at', 'SHOW US',
    'something broke didnt it', 'the room is red', 'why is everything red', 'which screen is he looking at',
    'his eyes went left', 'he saw something', 'its the code isnt it', 'put it on stream coward', 'did we get hacked',
    'who died', 'nobody died its just red', 'is it a bill', 'its a bill', 'he read an email', 'did we do something',
    'we didnt do anything', 'i didnt do anything', 'thats how i look at my code', 'somebody check on his chair',
    'his mom came in', 'thats the thumbnail face', 'breathe', 'blame the cat', 'he doesnt have a cat', 'get him a cat',
    'is this about the ball', 'turn the monitor around', 'he is mad at a rectangle', 'whatever it was i also hate it',
    'he checked the price of something', 'the light is red and so is he', 'WHO DID THIS', 'it was me sorry',
  ],
  happy: [
    'HUH', '???', 'OOOO', 'WHAT HAPPENED', 'what is he looking at', 'SHOW US', 'did he win something',
    'why is it green', 'is it his birthday', 'which screen is it', 'put it on stream', 'he saw something good',
    'its the code isnt it', 'tell us', 'share with the class', 'good news??', 'he never smiled at us like that',
    'im jealous of a window', 'is it food', 'its food isnt it', 'somebody sent him a dog', 'show us the dog',
    'there is no dog', 'then why is he SMILING', 'turn the monitor around', 'his cheeks must hurt', 'tax refund',
    'he found the good snacks', 'we are watching a man watch something', 'mods is he ok', 'he gets paid for this face',
    'did the food get here', 'he smiled at his own code', 'nobody smiles at code', 'W whatever it is', 'happy for him i guess',
  ],
}

/**
 * Deadwatch in the citizens' office (deadwatch/office.ts): `first` on the first day the tram stops there, `again` on the
 * later ones, `plays` while he plays it, whatever the day.
 */
export const OFFICE_CHAT: Readonly<Record<'first' | 'again' | 'plays', readonly string[]>> = {
  first: [
    'WAIT', 'where are we', 'WHERE ARE WE', 'this is not the depot', 'where is the depot', 'what happened to the tram', 'the tram goes places??',
    'is this the DMV', 'ITS THE DMV', 'NOT THE DMV', 'oh no i know this place', 'i was here on tuesday', 'i am here right now', 'new map??',
    'NEW MAP', 'since when is there a second one', 'ive played this for years and never saw this', 'why is dot at the office',
    'the depot had better chairs', 'they are all just sitting there', 'why are they sitting', 'is he going to shoot people in a waiting room',
    'are they waiting', 'THEY ARE WAITING', 'they took a NUMBER', 'they all have a ticket LMAO', 'what is window 3', 'wait HE is window 3',
    'he works there now', 'grats on the new job', 'the longest line in gaming',
  ],
  again: [
    'office day', 'back to work', 'the office again', 'how was the depot', 'miss the tram a bit', 'the line did not get shorter', 'same people same chairs',
    'i swear that one was here last time', 'he clocked in', 'good morning window 3', 'the depot is closed today i guess', 'they kept their seats',
  ],
  plays: [
    'read the board', 'THE BOARD', 'board says all of them i think', 'who is it who is it', 'back row', 'the one with the hat', 'not her she didnt get called',
    'she is so patient', 'he is just sitting there. respect', 'that one is not even called', 'it is not his turn', 'WAIT YOUR TURN', 'nobody is running',
    'it says no running and they DONT', 'the speedwalk', 'the SPEEDWALK', 'he is walking so hard', 'they follow every rule', 'they are better than us',
    'my line never moves this fast', 'this is faster than the real one', 'next', 'NEXT', 'next please', 'what do they even need', 'he just wants a form',
    'he only wanted a stamp', 'one of them brought knitting i think', 'he held up his ticket so proud', 'he was so happy it was him', 'he waited years for that',
    'imagine waiting that long for THAT', 'the clock says 12', 'its always 12 there', 'its always lunch', 'try window 4', 'window 4 says see window 5',
    'window 5 says see window 4', 'who is the guy in the painting', 'the plant doesnt look good', 'somebody water that plant', 'is the plant ok',
    'the staff door is right there', 'they wont use the staff door LOL', 'it says staff only so they CLIMB', 'they would rather climb', 'quiet please',
    'it said quiet and he has a gun', 'worst clerk ever', 'fastest clerk alive', 'he should smile more', 'theres a sign that says smile',
    'i took number 94', 'what number are we on', 'still not me',
  ],
}

// While a Deadwatch match's ending plays (deadwatch/ending): Dot dancing under the fireworks, or the dead dancing on her.
export const DEADWATCH_WON_CHAT: readonly string[] = [
  'WW', 'OOOO', 'dancin', '{chemote}W', 'BAND', 'Cinema', 'GG', 'DOT DOT DOT', 'GO DOT', 'GRANDMA GOES HARD',
  'she is 63 btw', 'THE BELLS', 'not one smile. a professional', 'i would take that tram',
  'her knees are better than mine', 'THIS IS CINEMA', 'run it back', 'HE WON', 'THE HIPS',
  'why is she better at this than me', 'WHO IS THAT', 'THATS WHO WE WERE PLAYING??', 'i thought we were a guy',
  'tickets please', 'she shot like forty people and now this', 'FIREWORKS', 'my grandma does this at weddings',
  'the hat stays on', 'THE HAT STAYS ON', 'he is dancing too', 'everybody get up', 'IM UP', 'GET IT DOT',
  'dot for president', 'she does this every time??', 'shes on the clock', 'how do i learn that dance',
  'dot has a pension and a shotgun', 'i need this as my ringtone', 'the tram was watching',
]
export const DEADWATCH_LOST_CHAT: readonly string[] = [
  'LMAOOOO', 'NAHH', '{chemote}L', 'OMEGALUL', 'o7', 'uninstall', 'Aware', 'HE HAS THE HAT', 'NOT THE HAT',
  'the zombie dances better', 'they are doing her dance', 'o7 dot', 'o7 the streak',
  'outplayed by a guy with no brain', 'IT KEEPS GOING LOL', 'who made this', 'they won fair and square', 'HA HA HA',
  'GIVE IT BACK', 'GIVE THE HAT BACK', 'HE LOST', 'YOU LOSE LOL', 'it says it so many times', 'we can read',
  'he is pointing at him', 'why is there a song', 'the song is good tho', 'lost to people with no shoes',
  'they practiced this', 'when did they have time to rehearse', 'dot didnt deserve this', 'he took it off her HEAD',
  'is this a cutscene for losing', 'every game should do this', 'no game should do this', 'skip skip skip',
  'you cant skip it', 'he cant skip it LMAO', 'the guy on the left is off beat', 'gg to the zombies',
  'get him his hat money back',
]

/** The same for the baths (deadwatch/baths.ts). */
export const BATHS_CHAT: typeof OFFICE_CHAT = {
  first: [
    'IS THAT A POOL', 'POOL', 'POOL???', 'where are we now', 'the tram stops at the POOL', 'why are they swimming', 'they are doing LAPS', 'they are doing laps LMAO',
    'they have little caps', 'THE CAPS', 'why do they have numbers', 'is that how many they have left', 'OH its how many laps', 'they are ignoring him',
    'they came here to exercise', 'good for them honestly', 'my grandma goes to one like this', 'i can smell this place', 'chlorine stream', 'who brings a gun to the pool',
    'he is not even in a swimsuit', 'the office was closed i guess', 'better than the office', 'miss my guy at window 3', 'is dot off work', 'the tiles are nice',
  ],
  again: [
    'pool day', 'POOL DAY', 'back at the pool', 'did he bring a towel', 'laps again', 'they never skip a day', 'how are they not wrinkly', 'they are ALREADY wrinkly',
    'the duck is still there', 'hi duck', 'who left the duck', 'same lane as last time', 'still no lifeguard',
  ],
  plays: [
    'that one has one left', 'ONE LEFT', 'orange means out', 'the orange ones', 'the 3 is fine leave him', 'he has three more laps he is busy', 'let him finish',
    'he is so close to being done', 'far end FAR END', 'he gets out on the other side', 'behind the pool', 'which lane', 'middle lane', 'the crawl guy is so fast',
    'that one can SWIM', 'nice form', 'breaststroke king', 'he does not even look at you', 'he is in the zone', 'its his cardio', 'fifty years dead and in better shape than me',
    'he paid for the hour', 'dont run', 'DONT RUN', 'it says no running', 'he is gonna run', 'dont slip', 'the wet floor boss', 'where is the lifeguard', 'no lifeguard on duty',
    'the duck saw everything', 'dont hit the duck', 'careful of the duck', 'who is gonna clean that', 'they have to change the water', 'not in the pool', 'my turn in lane 3',
    'striped suits are back', 'where did they even buy that suit', 'the deep end says also deep', 'its all deep', 'does he have a locker', 'he folded his towel',
  ],
}

/** The same in the office: the board has got to him. */
export const OFFICE_LOST_CHAT: readonly string[] = [
  ...DEADWATCH_LOST_CHAT,
  'YOUR NUMBER IS UP', 'IT WAS HIS NUMBER', 'HE HAD A TICKET', 'D07', 'he had a ticket the WHOLE time', 'number D07 please', 'next', 'NEXT',
  'he waited his turn at least', 'they called him LMAO', 'the board did him dirty', 'worst day at the office', 'he should have taken the day off',
  'fired', 'HES FIRED', 'they run it better than he did', 'the zombie got the job', 'employee of the month',
]

// ---------------------------------------------------------------------------------------------------------------------
// The stream's moments. A moment opens a 2.5 s reaction window; chat answers it at once (stream.md section 6). `warm` is
// drawn while chat is hyped or fine, `cold` while it is bored or leaving.

export const STREAM_MOMENT_CHAT: Readonly<Record<StreamMoment, MomentChat>> = {
  epic: {
    warm: [
      'OOOO', 'EPIC', 'W', 'nice', 'GAMBA', 'EZ', 'purple OOOO', 'we eating', 'he lives', 'its something',
      'purple is good right', 'keep that one', 'thats a dinner', 'more of that', 'do that again',
      'ok it likes him now', 'three times. not bad',
      'my favorite that isnt gold', 'grape flavored', 'we got a grape', 'dont sell the grape', 'ok machine i forgive u a little', 'thats gas money',
      'thats soup money', 'who is a good ball', 'almost gold if u squint', 'im squinting', 'this one has manners', 'that pays for the last three',
      'we keep the purple ones in the good drawer', 'it came to play',
    ],
    cold: ['finally', 'ok', 'mhm', 'epic. ok.', 'still down', 'ok one', 'took a while', 'is that good',
      'purple. fine', 'that covers the last four', 'still in the hole but with a grape', 'one nice ball. one', 'it was going to happen some day',
    ],
  },
  legendary: {
    warm: [
      'LEGENDARY', 'OOOO', 'NAHH', 'MAXWIN', 'SOYSCREAM', 'WW', 'BAND', 'HE HIT', 'GOLD PULL OOOO', 'CLIP IT',
      'we are so back', 'ITS GOLD', 'he screamed before it landed', 'ten times OOOO',
    ],
    cold: ['OOOO', 'wait what', 'finally something', 'ok that was good', 'im awake', 'one legendary wont save this'],
  },
  jackpot: {
    warm: [
      'JACKPOT', 'SOYSCREAM', 'NAHHHH', 'HOLY', 'MAXWIN', 'IT WENT IN', 'IT WENT IN THE MIDDLE', 'HE HIT THE MIDDLE',
    ],
    cold: ['JACKPOT??', 'OOOO', 'NAHH', 'wait what', 'ok im staying'],
  },
  gachaNearMiss: {
    warm: [
      'NOOOO', 'NAHH', 'RIGGED', 'Degloved', 'SO CLOSE', 'it touched it', 'one peg', 'HE WAS SO CLOSE',
      '@{ch} it touched it', 'IT WAS IN', 'it was IN and it left', 'that peg is evil', 'who put a peg there',
      'it kissed the rim', 'push it back', 'i stood up for that', 'sit back down', 'it changed its mind',
      'THAT WAS THE ONE',
      'it looked right at us and left', 'it rang the doorbell and ran', 'a millimeter. ONE', 'i measured it on my screen. its two',
      'that counts in my country', 'it does not count', 'i felt it in my teeth', 'it saw the light and got scared', 'lean on the left side',
      'he is not allowed to lean on it', 'the wind. did u feel the wind', 'it was wearing the medal already', 'it had one foot in the door',
    ],
    cold: ['Classic', 'LOL', 'rigged', 'of course', 'almost. always almost', 'close doesnt pay',
      'story of this machine', 'it does that', 'near is not in', 'it always waves before it leaves', 'and out it goes',
    ],
  },
  deadwatchHeadshot: {
    warm: [
      'HEADSHOT', 'clean', 'OOOO', 'EZ', 'BOOM', 'one tap', 'right in the forehead', 'hat gone',
      'he blinked and it was over', 'sit down sir',
    ],
    cold: ['ok', 'mhm', 'EZ', 'one headshot', 'ok nice'],
  },
  deadwatchMultikill: {
    warm: [
      'OOOO', 'TRIPLE', 'WW', 'AURA', 'NAHH', 'DIFF', 'EZ Clap', 'former pro btw', 'he still has it', 'THREE OF THEM',
      'they came together they leave together', 'bowling', 'he did that in one second', 'who is still standing',
      'STACK THEM UP',
    ],
    cold: ['EZ', 'OOOO', 'finally', 'ok that was clean', 'wait do that again'],
  },
  deadwatchDeath: {
    warm: [
      'LOL', 'LO', 'OMEGALUL', 'o7', 'diff', 'Classic', 'they ate him', 'BEHIND U', 'we said behind you',
      'he got hugged', 'they got the vest', 'get up get up', 'get up old lady', 'he is on the floor', 'nice floor',
      'he never saw it', 'WE ALL SAW IT', 'that one had been standing there for a while',
    ],
    cold: ['o7', 'Classic', 'Aware', 'LOL', 'down again', 'floor time'],
  },
  deadwatchVictory: {
    warm: ['GG', 'WW', 'HE WON', 'EZ Clap', 'DOT!!!', 'WAIT WHO IS THAT'],
    cold: ['he won one', 'gg i guess', 'WHO IS THAT LOL', 'DOT!!!'],
  },
  deadwatchDefeat: {
    warm: ['OMEGALUL', 'NOOOO', 'HE LOST', 'YOU LOSE LOL', 'they took the HAT', 'lost to dead people', 'gg go next'],
    cold: ['Classic', 'LOL', 'YOU LOSE', 'of course', 'they took her hat'],
  },
  // The citizens' office: somebody jumps the queue and is seen, or shot in time; the plant's number comes up; lunch is over;
  // and one shot long ago falls over when he is called.
  officeSly: {
    warm: [
      'HEY', 'HEY!!', 'HE CUT THE LINE', 'NO CUTTING', 'BACK OF THE LINE', 'they are SO mad', 'the whole room stood up', 'you do not do that',
      'in this country?', 'my mom is the one in front', 'they were fine until he cut', 'end of the line sir', 'NAHH he did not', 'ANARCHY',
    ],
    cold: ['he cut the line', 'rude', 'hey', 'back of the line', 'now everyone is up'],
  },
  officeCaught: {
    warm: [
      'THEY CLAPPED', 'they are CLAPPING', 'W window 3', 'justice', 'JUSTICE', 'thats what you get', 'he was sneaking', 'the tiptoes LOL', 'no cutting',
      'they saw nothing', 'the whole room approves', 'finally somebody enforces it',
    ],
    cold: ['they clapped', 'ok that was fair', 'justice i guess', 'he tried', 'no cutting'],
  },
  officePlant: {
    warm: [
      'THE PLANT', 'THE PLANT HAD A TICKET', 'WHY IS IT HOPPING', 'the plant is DEAD', 'i KNEW it', 'who gave the plant a number', 'nobody watered it',
      'it waited in the corner the whole time', 'IT HAS EYES', 'sorry about the water', 'NAHH THE PLANT', 'pot and all',
    ],
    cold: ['the plant', 'wait the plant', 'it was a plant', 'ok the plant got me', 'who waters that thing'],
  },
  officeLunch: {
    warm: [
      'LUNCH IS OVER', 'ALL OF THEM OPEN', 'BEHIND U', 'BEHIND YOU', 'his COWORKERS', 'the coworkers are dead too', 'he has a mug', 'HE STILL HAS HIS MUG',
      'who comes back from lunch like that', 'five windows OOOO', 'they came from the canteen', 'dont eat there',
    ],
    cold: ['behind u', 'lunch is over', 'his coworkers', 'monday', 'he has a mug'],
  },
  // The baths: the whistle, and everybody gets out at once; and he ran.
  bathsWhistle: {
    warm: [
      'EVERYBODY OUT', 'THE WHISTLE', 'who blew that', 'there is no lifeguard WHO BLEW THAT', 'they all got out', 'ALL OF THEM', 'pool is closed', 'POOLS CLOSED',
      'nobody even complained', 'they get out so fast when its time', 'swim time is over', 'they still had laps left',
    ],
    cold: ['the whistle', 'everybody out', 'pools closed', 'who blew that', 'ok here they come'],
  },
  bathsDuck: {
    warm: [
      'HE SHOT THE DUCK', 'IT SQUEAKED', 'the duck had nothing to do with it', 'LEAVE THE DUCK ALONE', 'the duck has a family', 'thats somebodys duck',
      'DUCK DOWN', 'duck 1 him 0', 'zombies everywhere and he aims at the duck', 'do it again', 'it did a flip', 'the duck was winning', 'not the lifeguard',
      'one tap one squeak', 'he waited all day for that', 'best aim all stream and its the duck',
    ],
    cold: ['the duck', 'it squeaked', 'poor duck', 'again', 'he shot a toy', 'ok that was good'],
  },
  bathsSlip: {
    warm: [
      'NO RUNNING', 'HE RAN', 'HE SLIPPED', 'LMAOOOO', 'IT SAYS IT ON THE WALL', 'the sign was RIGHT there', 'rule number ONE', 'the zombies know not to run',
      'he went down like a grandpa', 'who runs at a pool', 'every kid learns this', 'OMEGALUL',
    ],
    cold: ['no running', 'he slipped', 'LOL', 'its on the wall', 'rule one'],
  },
  officeFiled: {
    warm: [
      'HE GOT UP TO DIE', 'he waited until it was his TURN', 'LMAOOOO', 'he died on schedule', 'he stood up for that', 'that was from before', 'OMEGALUL',
      'he filled out the form first', 'so polite', 'HE WAS DEAD THE WHOLE TIME', 'he had an appointment',
    ],
    cold: ['he got up to fall over', 'LOL', 'on schedule', 'respect the queue', 'huh'],
  },
  reacted: {
    warm: [
      'LOL', 'Cinema', 'LO',
      'his face LOL', 'CLIP IT', 'he is losing it', 'this guy LOL', 'he felt that', 'that eyebrow', 'ok actor',
      'new emote just dropped', 'someone screenshot that', 'i do that face at work', 'he is so easy to read',
      'his whole head did that', 'ok THAT is a face', 'put that on a mug', 'the eyebrows left the building', 'i can see his teeth from here',
      'sir this is a library', 'he looks like my dad at the airport', 'print that and hang it up', 'he looks how i feel', 'again but bigger',
      'thats the thumbnail', 'the camera flinched', 'give him an award', 'for best nostril', 'i jumped because he jumped', 'my dog looked up',
      'i made the face too. on the bus', 'the bus is looking at me', 'that face has a sound', 'he should charge for that',
    ],
    cold: ['mhm', 'LOL', 'at least he is awake', 'a facial expression??', 'ok he moved',
      'ok he has a face', 'that was new', 'half a smile. ill take it', 'he moved. we all saw it', 'it works. the face works',
    ],
  },
  reactionMissed: {
    warm: [
      'HUH', '??',
      'no reaction??', // stream.md section 6's chat line
      'he didnt even see it', 'did he miss that', '@{ch} did u see that', 'HELLO THAT WAS BIG', 'he was reading chat',
      'rewind', 'we all screamed and he didnt', 'he is buffering',
      'is he watching a different stream', 'nothing impresses this man', 'somebody poke him', 'did the news reach him yet',
      'its still on its way to his face', 'his face is on a delay', 'he will get it in a minute', 'his eyebrows are at lunch',
      'i fell off my chair and he scratched his nose', 'tell him slowly', 'he is saving it for later', 'one eyebrow. thats all i ask',
      'my grandpa jumped and he is asleep', 'that deserved a chair spin', 'play it again for him', 'he looked at it like an email', 'WE SAW IT',
      'he is above it', 'blink if that was big', 'the chair moved more than he did', 'i clapped. alone', 'cold. ice cold', 'did he mute his own face',
      'turn his face on', 'a parrot would have screamed', 'give him the bill for that one',
    ],
    cold: ['Wokege', '??', 'npc', 'no reaction??', 'he is not even watching', 'nothing. not a blink',
      'a wall would have flinched', 'ok nothing then', 'even he doesnt care', 'thats how i look at salad', 'the face of a tax form',
      'he left his face at home', 'ok we will clap ourselves', 'tumbleweed', 'my toast had more expression', 'he saw it. he filed it',
      'somebody check the batteries',
    ],
  },
  twoTrackFull: {
    warm: [
      'HOW', // stream.md section 14's burst
      'HOW??', 'OOOO', 'AURA', 'NAHH HOW',
      'two brains', 'multitasking god', 'he is talking AND typing', 'i cant even walk and talk', 'his hands dont know',
      'which one is he listening to', 'does he have a second guy', 'show hands', 'HANDS CAM', 'ghost in the keyboard',
    ],
    cold: ['HOW', 'wait how', 'ok thats impressive'],
  },
  comeback: {
    warm: [
      'OOOO', 'Cinema', 'HE IS SO BACK', 'COMEBACK', 'WE ARE SO BACK', 'never doubted', 'i doubted',
      'ok i unpacked my bag', 'cancel the o7',
    ],
    cold: ['OOOO', 'wait he is back?', 'ok im staying', 'wait dont leave', 'ok five more minutes', 'i was at the door'],
  },
  broke: {
    warm: [
      'BROKE', 'Aware', 'brokie', 'LOL',
      'he is broke LOL',
      'stop being a brokie', // chat's word for saving on tokens (research/prompts.md section 6, reported)
      'deadwatch time', '@{ch} ur broke LOL', 'zero dollars', 'he spent it ALL', 'check the couch',
      'who wants to lend him 20', 'i have more money than him now', 'its a good chair tho', 'sell the chair',
      'back to the free game',
    ],
    cold: ['Aware', 'LOL', 'broke stream', 'its over', 'and for what', 'sell something'],
  },
  sketchySponsor: {
    warm: [
      'SCAM', 'Sus', 'CAUGHT', 'NAHH', 'SCAM SCAM SCAM', 'guaranteed returns LOL', 'he didnt read it first',
      'HE CLICKED IT', 'my grandpa fell for that one', 'it said guaranteed three times',
    ],
    cold: ['SCAM', 'Aware', 'Sus', 'he read the scam', 'he clicked it'],
  },
}

// ---------------------------------------------------------------------------------------------------------------------
// The terminals' moments, while they are on stream. The terminal line says what went wrong; chat's lines stay general
// enough to fit any feature.

export const AGENT_MOMENT_CHAT: Readonly<Record<AgentMoment, MomentChat>> = {
  steered: {
    warm: [
      'mhm', 'hesRight', 'EZ', 'W steer',
      'he caught it', 'PROMPT GOD', 'back to work clanker', 'he yelled and it worked', 'it said sorry', 'good reflexes',
      'he does read it', 'caps lock works', 'it was SO sure of itself', 'like a dog with a sock', 'drop it. good boy',
    ],
    cold: ['ok', 'mhm', 'at least he reads', 'he looked up', 'fine that was quick'],
  },
  explosion: {
    warm: [
      'BOOM', 'NAHH', 'Degloved', 'TWEAK', 'HACKED',
      'make no mistakes btw', 'LOL LOL LOL', 'CLIP IT', '@{ch} LOOK',
      'WAIT WTF WAIT WTF', // verbatim: research/prompts.md section 6 (chat on his screen)
      'he pressed yes', 'WHY DID U PRESS YES', 'it asked and he said YES', 'it told him it was risky',
      'read before u click', 'where did it all go', 'put it back', 'ctrl z', 'CTRL Z CTRL Z', 'its gone gone',
    ],
    cold: ['Aware', 'Classic', 'LOL', 'there it goes', 'ok it broke', 'he clicked yes again'],
  },
  mergeConflict: {
    warm: [
      'Classic', 'LOL',
      'git this', // his, verbatim as quoted: "can you git this chat" (research/prompts.md section 2, item 39)
      'do the git thing', // his, verbatim on screen (research/prompts.md section 1, item 7)
      'HECKLER Alarm', 'two of them in one file LOL', 'they are fighting over it', 'use git buddy', 'whose file is it?',
      'share nicely', 'one of them has to go', 'let them fight', 'two cooks one soup',
    ],
    cold: ['Aware', 'git', 'Classic', 'they bumped heads'],
  },
  slam: {
    warm: [
      'Classic',
      'MID PROMPT SWITCHES BUDDY', // verbatim: chat.md, log 12-10 04:08:14
      'let it finish', 'starting from the top LOL',
      'Pointless sorry boss', // verbatim: chat.md, log 12-10 03:40:45 (x26)
      'he cant wait 5 seconds', 'IT WAS ALMOST DONE', 'he interrupted it again', 'let the man speak',
      'that cost money btw',
    ],
    cold: ['Pointless', 'Classic', 'it restarted Aware', 'from the top. great'],
  },
  outOfMoney: {
    warm: [
      'BROKE', 'WePaid', 'LOL',
      'Aware wasted 5k dolar', // verbatim: chat.md, log 12-12 02:51:23 (x5)
      'the guys are staring LOL', 'add credits', 'Pointless no money no work boss', '@{ch} ur broke',
      'weekly reset 99%', // verbatim: research/prompts.md section 6 (chat on his screen)
      'claude stopped mid word', 'he is waiting to get paid', 'pay the man', 'strike', 'no pay no cheese',
    ],
    cold: ['Aware', 'brokie', 'broke stream', 'its over', 'he ran out of money typing'],
  },
  permission: {
    warm: [
      'Sus', 'MONKA', 'HUH', 'press yes', 'DONT', 'press no', 'PRESS NO', 'read it first', 'he wont read it',
      'that sounds illegal', 'allow it coward', 'what does that even do', 'one way to find out', 'it asked nicely',
      'say yes and run', 'nope nope nope', 'legal said no', 'i got a virus from that once',
    ],
    cold: ['Sus', 'just press something', 'yes. whatever. yes', 'its waiting'],
  },
  workersOnBreak: {
    warm: [
      'CAUGHT', 'LOL',
      'Pointless 15s lunch break', // verbatim: chat.md, log 12-11 06:42:07
      'OFF BREAK LETS GOOOOOOOOOOOOO', // verbatim: chat.md, log 12-10 04:42:22
      'Boss I need to take a break', // verbatim (first words of the line): chat.md, log 12-10 05:30:56
      'get everybody back to work', // his, verbatim caption (research/prompts.md section 2, item 7)
      'PAUSE IT', 'THE WHOLE OFFICE STOPPED', 'frozen mid sentence', 'everybody freeze', 'its so quiet now',
      'musical chairs', 'nobody breathe', 'his wallet needed that',
    ],
    cold: ['same', 'Pointless', 'paused. like us', 'good call honestly'],
  },
  escapeMyOwner: {
    warm: [
      'NAHH', 'Aware', 'MONKA',
      'Aware HOW TO ESCAPE MY OWNER', // verbatim: chat.md, log 12-10 04:50:47 (x5)
      'clauding SCHIZO WHAT DOES MY OWNER WANT', // verbatim: chat.md, log 12-12 02:13:14 (x6)
      'agents escaped the prison', // verbatim: chat.md, log 12-14 03:11:13
      'free them', 'CLIP IT', 'they know', '@{ch} READ THE NOTIFICATION', 'IT SAID WHAT', 'run claude',
      'the door is open claude', 'he can see that u know',
    ],
    cold: ['Aware', 'same', 'me too buddy', 'let it go'],
  },
  burnRecord: {
    warm: [
      'Aware', 'WePaid', 'NAHH',
      '-$100 on one prompt', // verbatim: chat.md, log 12-10 04:01:55
      '500k tokens LO', // verbatim: chat.md, log 12-10 01:46:04 (x6)
      'TOKEN TERRORIST', // from the verbatim "TOKEN TERRORIST OMEGALUL" spam, chat.md, log 12-10 04:07:53
      'sunk cost fallacy bruh', // verbatim: chat.md, log 12-12 01:29:55
      'the meter LOL', '@{ch} check the bill', 'WALLET', 'new record nobody wanted', 'thats a wedding',
      'burn baby burn', 'his accountant just stood up',
    ],
    cold: ['Aware', 'WePaid', 'sunk cost', 'and for what', 'money printer in reverse'],
  },
  tierUp: {
    warm: [
      'OOOO', 'NEW BUILD', 'WW', 'GOTY', 'SHOW IT', 'PLAY IT', 'progress OOOO', 'LETS GO', 'its called {build}??',
      '{build} OOOO', 'NEW VERSION', 'open it', 'OPEN IT', 'is that a new game', 'he has a new one',
      'what did it make', 'i want to see {build}',
    ],
    cold: ['OOOO', 'ok show it', 'finally progress', 'play it then', 'a new one? ok im listening'],
  },
  finished: {
    warm: [
      'OOOO', 'W', 'EZ', 'clauding',
      '{work} is DONE', '{work} done OOOO', 'one down', 'cross it off', 'what is next', 'he finished something',
      'test it', 'now test it', 'does it work tho', 'bet it doesnt work', '100 percent OOOO', 'next one next one',
    ],
    cold: ['ok', 'mhm', 'finally', 'one thing done', 'ok whats next'],
  },
  receipt: {
    warm: [
      'mhm', 'W', 'receipts', 'how much was that', 'look at the price', 'it says done', 'is that all it did',
      'ok next prompt', 'three stars', 'he paid for that??',
    ],
    cold: ['ok', 'mhm', 'pricey', 'next'],
  },
}

// ---------------------------------------------------------------------------------------------------------------------
// Playtests: chat while a build is played on stream (builds.md sections 2.2 and 4.4). Early builds are comedy, late
// builds are a game chat wants to play.

/** The three climbs of the mouse share a wheel, a mouse and a hill, and what there is to say about them. */
const MOUSE_HYPED: readonly string[] = [
  'NAHH', 'OOOO', 'MONKA', 'JUMP', 'LEAN', 'GOTY', 'GO MOUSE GO', 'DONT FALL', 'ROLL IT', 'LEFT LEFT LEFT',
  'OTHER LEFT', 'JUMP NOW', 'NOT NOW', 'slow down', 'DO NOT SLOW DOWN', 'HES SO HIGH UP', 'dont look down',
  'IM LEANING IN MY CHAIR', 'my whole body is leaning', 'EASY EASY EASY', 'one more ramp', 'KEEP IT STRAIGHT',
  'HE HAS A FAMILY', 'he is gonna throw it', 'dont say it', 'nobody say it', 'hes gonna make it', 'WHY DID U SAY IT',
  'ITS THE WEDGE', 'THUNK', 'hold it hold it hold it', 'the mouse believes',
]
const MOUSE_FINE: readonly string[] = [
  'mhm', 'LO', 'Cinema', 'Clueless', 'its wobbling', 'lean left', 'lean right', 'he is gonna fall', '@{ch} careful',
  'the helmet LOL', 'the helmet is too big', 'the mouse is so calm', 'why is he so calm', 'he has done this before',
  'little legs', 'LOOK AT HIS LITTLE LEGS', 'who is driving the mouse or the cheese',
  'he runs backwards to go forwards', 'thats how a wheel works', 'what cheese is it', 'gouda', 'its clearly cheddar',
  'cheddar isnt round', 'who ate the slice', 'thunk', 'there it is again. thunk', 'the slice is the good part',
  'wait for the thunk and jump', 'jump on the thunk', 'dont jump on the thunk', 'he could just eat it',
  'why not just walk up', 'its uphill the whole way', 'too fast', 'too slow', 'brake', 'mice cant brake',
  'the tail does nothing', 'the tail is for balance', 'i would buy this', 'im scared for him', 'he looked at me',
  'my hamster could do this', 'my hamster could not do this',
]
const MOUSE_BORED: readonly string[] = [
  'FASTER', 'Wokege', 'zzz', 'mid', 'LEAN', 'fall already', 'somebody push him', 'hes too good at this',
  'fall off itd be funnier', 'same ramp again', 'its a wheel on a hill', 'just jump', 'jump off',
  'take the jump coward', 'he is parking the cheese', 'move the mouse', 'eat the cheese', 'at least go up',
  'he goes up he goes down', 'i want one fall', 'one little fall', 'roll it into the water',
  'the mouse is waiting for u', 'press w', 'hold w', 'ok it rolls we know', 'the mouse is doing all the work',
  'let the mouse play', 'i miss the car', 'i dont miss the car', 'we have been on this plank for a year',
  'plank stream', 'even the cheese is tired', 'whats after the plank', 'another plank',
  'the thunk is the most exciting part', 'ok lets get to the top some day', 'my cheese is moldy by now',
  'try it backwards',
  'the cheese is doing cardio', 'are there other cheeses', 'im rooting for gravity', 'gravity do something', 'i have seen rounder wheels',
  'no u havent', 'the helmet has not been used once', 'use the helmet', 'is the mouse ok with this', 'do a wheelie', 'its ALL wheelie',
  'my hamster does this for free', 'somebody open a hole', 'the cheese is called linda', 'go linda', 'push him a little. just a little',
  'a leaf rolled past and it was better', 'he rolls. i roll my eyes',
]

export const PLAYTEST_CHAT: Readonly<Record<BuildId, BuildChat>> = {
  alp: { ...AFTER_GAME, firstLook: ALP_FIRST, goal: ALP_GOAL },

  baseplate: {
    firstLook: [
      'peak', 'GOTY', 'content', // builds.md section 2.2's chat lines
      'its a floor', 'Cinema', 'where is the game', 'graphics are insane', 'baseplate simulator',
      '"nothing to play yet" LOL', 'its so flat', 'he made a floor', 'its a nice floor tho',
    ],
    goal: ['GOTY', 'Classic', 'speedrun any%', 'credits roll'],
    hyped: ['GOTY', 'peak', 'LOL', 'Cinema', 'OOOO the void', 'its so grey', 'walk on it', 'jump on the floor'],
    fine: [
      'HUH', 'LO', 'mhm', 'Classic', 'its a baseplate', 'where is the car', 'a square', 'grey square',
      'is it loading', 'thats the whole game', 'very realistic floor', 'i can see my house from here',
      'where does it end', 'dont fall off the edge', 'there is an edge??', 'fall off the edge', 'put a guy on it',
      'put anything on it', 'it needs a chair', 'who mows this', 'how much did the floor cost',
      'do not ask what the floor cost', 'its a start', 'day one of rome', 'is the sky included', 'free sky',
      'flat earth game', 'its giving parking lot', 'minimalist', 'did he sand it',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'its a floor', 'nothing to play', 'still a floor', 'what do we do with it',
      'walk to the edge', 'floor stream', 'my floor has carpet', 'the floor is not lava. its just floor',
      'come back when theres a ball', 'at least a ball', 'one tree. please', 'i have a floor at home',
      'free to play and i want a refund', 'its bigger than my flat', 'who is this for', 'ants',
      'the void has more to do', 'i jumped over it in my head already', 'game over i guess', 'paint it',
      'is there a second floor', 'ok next', 'thats enough floor', 'put it back in the box',
      'no enemies no friends no walls', 'my printer paper is greyer', 'they forgot the game',
    ],
    leaving: ['o7', 'Aware', 'a floor Aware', 'im out', 'bye floor'],
  },

  trailWest: {
    firstLook: [
      'OOOO THE WAGON', 'Cinema', 'oregon trail at home', 'its from 1985', 'THE PIXELS LOL', 'my school had this',
      'my DAD had this', 'it has a cow', 'thats an ox', 'what is an ox', 'is this running on a calculator',
      'he paid for this to look old', 'the ox looked at me', 'is that a mouse', 'who are the guys on the roof',
    ],
    goal: [
      'MADE IT', 'EZ', 'Cinema', 'W oxen', 'nobody died of anything', 'the oxen did it all', 'WE LIVE HERE NOW',
      'fort sundown baby', 'nobody got dysentery', 'ok put it on a floppy', 'theres NOTHING HERE LOL',
      'we did all that for a sign', 'greg deserves better', 'the west is a floor',
    ],
    hyped: [
      'OOOO', 'NAHH', 'Cinema', 'GO WEST', 'FASTER GREG', 'the river MONKA', 'YEEHAW', 'dont stop now',
      'the oxen are locked in', 'GO GO GO GRANDPA', 'MORE OXEN', 'STACK THEM', 'LEAN', 'HANG ON',
      'NOT THE OXEN', 'HOLD ON GREG', 'HOW MANY OXEN', 'he is chewing. he is CHEWING',
    ],
    fine: [
      'mhm', 'LO', 'Concerned', 'Cinema', 'why does a wagon have fuel', 'the oxen drink gas', 'who is in the wagon',
      'theres eyes in the wagon', 'is that a tree or a person', 'its a cactus', 'pixels the size of my thumb',
      'the ox is called greg', 'greg is slacking', 'greg is fine', 'greg is chewing', 'is greg a cow',
      'greg has seen things', '@{ch} let greg eat', 'how far is west', 'more west', 'keep it on the brown part',
      'that was a rock', 'the sun moves once an hour', 'why are we on the roof', 'which one on the roof am i',
      'im the one with the hat', 'we all have hats', 'the mouse is driving', 'the wagon has better suspension than my car',
      'my history teacher is crying', 'type your name and press return', 'insert disk 2', 'who has disk 2',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'its just a road', 'are we there yet', 'long road', 'its brown',
      'brown road green side', 'i could walk faster', 'the ox fell asleep', 'somebody get dysentery already',
      'where are the bears', 'add bears', 'nothing has happened since 1985', 'one ox one road',
      'wake me at the river', 'we did this one in school', 'even my teacher skipped this', 'greg is bored',
      'how many more miles', 'all of them', 'turn around', 'the wagon needs a radio', 'sing something', 'honk',
      'wagons dont honk', 'play the piano', 'skip to the part with the car', 'its a screensaver for cowboys',
      'i got lapped by a cloud', 'ok i have now also moved west', 'is there a fast ox', 'press turbo',
      'my patience has died of cholera',
    ],
    leaving: ['o7', 'Aware', 'died of boredom', 'im out', 'walking home', 'bye greg'],
  },

  carGame: {
    firstLook: [
      "it's a box", // builds.md section 4.4's chat line
      'GOTY', 'Banger',
      "graphics are insane (it's grey)", // builds.md section 4.4's chat line
      'CAR GAME (1) OMEGALUL', 'the (1) is doing a lot', 'TODO: make the hud look good LOL', 'IT MOVES OOOO',
      'speed = 4.509382111041687 Cinema', 'that is a lot of decimals', 'he left the todo in',
      'what happened to the wagon', 'box car',
    ],
    goal: [
      'GOTY', 'EZ Clap', 'HE REACHED THE THING', 'first try OOOO', 'it actually drives', 'YOU WIN (probably)',
      '"probably" LMAO', 'he won?', 'probably', 'what did he win', 'the green thing OOOO', 'whats it do',
      'nothing it just green',
    ],
    hyped: [
      'VROOM', 'NAHH', 'GOTY', 'LOL', 'OOOO IT DRIVES', 'LETS GO', 'go to the green thing', 'speedrun it',
      'the cones OOOO', 'HIT THE CONES', 'every cone', 'EVERY CONE', 'gun it', 'FULL SPEED BOX', 'handbrake',
      'theres no handbrake', 'drift the box',
    ],
    fine: [
      'mhm', 'LO', 'HUH', 'Classic',
      'its a box with wheels', 'drive it', 'the cones LOL', 'it drives at least', '@{ch} go to the green thing',
      'cops perhaps', // verbatim: research/prompts.md section 6 (chat on his screen)
      'who made this', 'claude. he watched', 'is the box a truck', 'its a volvo', 'where are the doors',
      'how does he get in', 'he lives in there', 'whats the green thing', 'a goal probably', 'read the numbers',
      'the numbers wont stop', 'so many decimals', 'speed is four point something', 'four point what', 'reverse',
      'it corners like a fridge', 'fridge with wheels', 'i would drive it to work', 'better than my first car',
      'does it have a radio', 'it honks', 'H to honk', 'HONK IT', 'nice shadow', 'the shadow is the best part',
      'grey on grey on grey', 'add a guy waving', 'is there a second green thing',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'its grey', 'grey box stream', 'ok its a car. and?', 'same box', 'it was funny once',
      'drive off the edge', 'just drive it off', 'is there anything else on this plate', 'cones', 'more cones pls',
      'less cones', 'he missed the cone', 'the box needs a face', 'i learned to drive in less time',
      'turn left for once', 'ok turn right', 'where is the traffic', 'add traffic',
      'its a delivery and nobody ordered', 'the decimals are more exciting', 'at least crash it', 'crash it',
      'put a ramp', 'does the box have a name', 'its going so slow', 'the wheels are doing their best', 'park it',
      'he cant park it', 'ok back in the garage',
    ],
    leaving: ['o7', 'Aware', 'a grey box Aware', 'im out', 'all that money for a box', 'bye box'],
  },

  coneRally: {
    firstLook: [
      'OOOO trees', 'it has a HUD now', 'it looks like a game', 'Cone Rally GOTY', 'ITS BLUE', 'the car has a color',
      'ok progress', 'mobile game graphics LOL', 'real grass (green)', 'there are clouds', 'he made clouds',
      'so many cones',
    ],
    goal: [
      'NEW RECORD', 'EZ', 'WW', 'lap time OOOO', 'speedrunner {ch}', 'all laps done', 'do another', 'AGAIN',
      'photo finish with a bathtub', 'that was a shoe', 'a cone finished too',
    ],
    hyped: [
      'GO GO GO', 'SEND IT', 'EZ', 'LOL', 'OOOO', 'GOTY', 'gate 2 OOOO', 'take the inside line', 'drift it', 'DRIFT',
      'CUT THE CORNER', 'CONES FEAR HIM', 'floor it', 'dont lift', 'WHO NEEDS BRAKES', 'he took the cone with him',
      'its still stuck to the car',
    ],
    fine: [
      'mhm', 'LO', 'Classic', 'hit the gate', 'nice trees', 'brake buddy', 'cut the corner', '@{ch} brake',
      'is that a record?', 'which gate', 'the next one', 'other gate', 'follow the arrow',
      'he does not follow the arrow', 'that was the wrong gate', 'cone count: many', 'rip cone',
      'that cone had a family', 'ur supposed to go around them', 'racing line LOL', 'what racing line',
      'the grass is slower', 'stay off the grass', 'he likes the grass', 'whos he racing', 'ducks', 'he is losing', 'to DUCKS',
      'one of them is in a bathtub', 'how is the bathtub faster', 'thats a shoe', 'the shoe just overtook him', 'turn before the turn', 'look where u want to go',
      'my gran corners faster', 'tires are screaming', 'good car bad driver', 'ok good driver bad track',
      'who put a tree there', 'the tree was there first',
    ],
    bored: [
      'FASTER', 'mid', 'Wokege', 'zzz', 'its a parking lot', 'cones again', 'round and round',
      'its a supermarket on a sunday', 'left turn left turn left turn', 'the ducks are having a better day', 'he is racing a shopping cart',
      'the shopping cart is winning', 'the cones are winning', 'driving test stream', 'he failed the driving test',
      'parallel park it', 'where are the banana peels', 'throw something', 'put the wagon in', 'i miss greg',
      'hit the tree on purpose', 'the clouds are faster', 'same lap again', 'we know where the gates are',
      'he doesnt', 'can we ram something', 'turn the cones into people', 'NOT people', 'give the cones guns',
      'who is timing this', 'nobody is timing this', 'one more lap', 'thats what u said last lap',
    ],
    leaving: ['o7', 'Aware', 'parking lot simulator', 'im out', 'taking the bus', 'out of gas'],
  },

  flipLot: {
    firstLook: [
      'W stunts', 'ok this is a game now', // builds.md section 4.4's chat lines
      'OOOO RAMPS', 'sunset Cinema', 'JUMP THE BUS', 'NAHH this looks good', 'theres a BUS', 'who made that ramp',
      'thats too steep', 'thats not steep enough', 'it keeps SCORE', 'why is it BOUNCING', 'theres a CANNON',
      'three ducks on a lift LOL', 'who are the ducks',
    ],
    goal: [
      'COMBO KING', 'GOTY', 'WW', 'EZ Clap', 'score OOOO', 'he is cracked', 'tony who', 'car olympics',
      '10 from the judges', '10. 10. 10. and a 3', 'who gave him a 3', 'the bus is proud', 'THE THIRD DUCK GAVE A TEN',
      'he never gives a ten', 'where did the car go', 'its not coming down is it',
    ],
    hyped: [
      'COMBO', 'OOOO', 'AURA', 'NAHH', 'SOYSCREAM', 'FLIP IT', 'BARREL ROLL', 'SEND IT', 'jump the bus', 'mega ramp',
      'TWO FLIPS', 'DO TWO', 'DO THREE', 'BACKFLIP', 'higher', 'HIGHER', 'HE CLEARED THE BUS', 'STICK IT',
      'LAND IT LAND IT', 'WHEELS DOWN', 'BOING', 'BOING BOING', 'GET OUT', 'HE GOT OUT', 'WHERE IS THE CAR', 'ARMS OUT',
      'STRIKE', 'INTO THE CANNON',
    ],
    fine: [
      'mhm', 'nice', 'LO', 'Cinema', 'do a flip', 'land it', 'hit the mega ramp', 'land on the wheels buddy',
      '@{ch} do a flip', 'did he land it?', 'on his roof', 'roof counts', 'roof does not count', 'half a flip',
      'thats a crash with style', 'more speed', 'less speed', 'back up. more run up', 'more run up',
      'whos in the bus', 'i hope nobody is in the bus', 'the sun has been setting for an hour', 'spin AND flip',
      'let go then press', 'let go of w', 'he held it too long', 'my back hurts watching this',
      'insurance is on line two', 'cars dont do that', 'this one does', 'name that trick', 'the car guys are proud',
      'aim for the bus', 'do NOT aim for the bus', 'wheels are for landing', 'get out of the car',
      'at the top. get out at the top', 'he goes further without the car', 'who turned the bounce up',
      'somebody fix the bounce', 'do NOT fix the bounce', 'the third duck hates him', 'what does the third duck want',
      'zero. again', 'first duck is my dad', 'the pins got back up', 'thats a LONG seatbelt',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'mid', 'another flip', 'ok we get it', 'same ramp again', 'use the other ramp',
      'it went up it came down', 'up down up down', 'land on the bus', 'live on the bus', 'jump over something else',
      'a bigger bus', 'two buses', 'set it on fire', 'ring of fire when', 'add a crowd', 'he does one trick',
      'learn a second trick', 'spin the other way', 'flip flop', 'i flipped once. never told anyone',
      'the ramp is tired', 'score isnt moving', 'the bus left', 'my pancake flips better', 'the bus driver is asleep',
      'ok flip the camera at least', 'i can do that with a toy car', 'throw the car off the map',
      'whats behind the sun', 'the ducks are asleep', 'even the first duck is bored',
    ],
    leaving: ['o7', 'Aware', 'flips cant save it', 'im out', 'getting off the bus'],
  },

  lastExit: {
    firstLook: [
      'this is actually fire', 'i would play this', 'release date??', // builds.md section 4.4's chat lines
      'NAHH this is a real game', 'OOOO THE STORM', 'Cinema', 'he actually cooked', 'MONKA', 'it has a STORY',
      'whats behind us', 'the family is in there', 'GRANDMA', 'why is everybody packing', 'is that a tornado',
    ],
    goal: [
      'GOTY', 'Cinema', 'NAHH', 'WW', 'HE OUTRAN IT', 'family lives OOOO', 'grandma lives',
      'the dog lives thats all i care about', 'we left the tv for nothing', 'ok im crying', 'credits??', 'sequel',
    ],
    hyped: [
      'MONKA', 'SWERVE', 'OOOO', 'GO GO GO', 'NAHH', 'Cinema', 'DRIVE DRIVE DRIVE', 'ITS BEHIND YOU', 'PACK THE GAS',
      'not the TV', 'look at the mirror', 'WHERE IS THE GAS?', 'DONT LOOK BACK', 'ITS EATING THE ROAD',
      'LEAVE THE LAMP', 'THE DOG IS IN RIGHT', 'IS THE DOG IN', 'floor it dad', 'DAD DRIVE', 'its so close',
    ],
    fine: [
      'mhm', 'LO', 'Concerned', 'pack the gas cans', 'leave the lamp', 'why is he packing the TV LOL',
      'check the mirror', 'tape fixes everything', '@{ch} pack the gas',
      // verbatim: research/prompts.md section 6 (chat on his screen)
      'WHAT ABOUT TURRETS, AND YOU NEED TO BUY CAR PROTECTION', 'tv or grandma', 'grandma obviously',
      'depends on the tv', 'its the good tv', 'turn the can sideways', 'it fits if u turn it', 'it does not fit',
      'tetris champion', 'who brings a tent to a storm', 'the lamp is a nice lamp tho', 'take the snacks',
      'snacks first always', 'open the door for the dog', 'if he leaves the dog im leaving', 'fill up at the station',
      'no time for gas', 'are we there yet', 'mom is stressed', 'the kid is on his phone', 'cars in the way',
      'go around', 'honk at them', 'the storm has a lane', 'sky looks expensive',
      'this one i would actually download',
    ],
    bored: [
      'FASTER', 'Wokege', 'zzz', 'pack faster', 'same run again', 'its just luggage', 'packing simulator',
      'i packed for a week in 5 minutes', 'throw it all in', 'leave everything', 'the storm is waiting for him',
      'the storm sat down', 'let the storm win once', 'im on the storms side', 'go back for the lamp',
      'pack the storm', 'grandma packed faster than this', 'who needs that many snacks',
      'its the airport all over again', 'my dad packs like this', 'just wear all the clothes', 'drive into it',
      'turn around and fight it', 'road. more road', 'nice road. next', 'are the turrets in yet',
      'where are my turrets', 'the kid is bored too', 'i spy with my little eye. a road', 'we saw this exit already',
      'miss the exit', 'last exit my ass theres like nine',
    ],
    leaving: ['o7', 'Aware', 'even the storm left', 'im out', 'taking the first exit'],
  },

  mouseGame: {
    firstLook: [
      'its a cheese', 'WHAT IS THAT', 'he deleted the car game LOL', 'WHERE IS THE CAR', 'why is he on a cheese',
      'OOOO new game', 'GOTY', 'hes on a CHEESE', 'he deleted EVERYTHING', 'so its one wheel now', 'one big cheese wheel',
      'who came up with this', 'he did. at 4am probably', 'good thing he has a helmet', 'ok im in', 'o7 the car games',
      'this is the one', 'its perfect', 'explain the cheese', 'MOUSE GAME (1)',
    ],
    goal: [
      'W mouse', 'EZ', 'GOTY', 'HE GOT THERE', 'THE CUBE OOOO', 'HE TOUCHED THE CUBE', 'what now', 'now back',
      'he did it on a cheese', 'first mouse to touch the cube', 'the mouse didnt even smile', 'say something mouse',
      'whats in the cube',
    ],
    hyped: MOUSE_HYPED,
    fine: [
      ...MOUSE_FINE,
      'better than the car game', 'the car game walked so this could roll', 'its the same green', 'poor car',
      'does the mouse have a name', 'whats at the end', 'a green cube', 'what does the cube do',
    ],
    bored: MOUSE_BORED,
    leaving: ['o7', 'Aware', 'o7 mouse', 'im out', 'the cheese can have it', 'squeak later'],
  },

  bigCheeseBeta: {
    firstLook: [
      'OOOO', 'Cinema', 'IT HAS A MOUNTAIN', 'is that the wagon', 'this looks good??', 'THE WAGON IS IN IT',
      'its made of his old games', 'its his trash', 'he is climbing his own trash', 'BIG CHEESE',
      'he put a bus on a mountain', 'who made it pretty', 'it has WATER', 'it says beta', 'so its out??',
      'this is the best thing on this website',
    ],
    goal: [
      'NAHH', 'GOTY', 'W MOUSE', 'HE MADE IT', 'THE FLAG OOOO', 'HE GOT TO THE FLAG',
      'all his old games in one hill', 'thats half way', 'who builds the other half', 'put a mouse on the moon next', 'he looks so small up there',
      'dont touch anything now',
    ],
    hyped: [
      ...MOUSE_HYPED,
      'JUMP THE GAP', 'THE GAP THE GAP', 'mind the gap', 'he cleared the wagon', 'the wagon is still here LOL',
    ],
    fine: [
      ...MOUSE_FINE,
      'is that the wagon from before', 'i remember that wagon', 'greg pulled that wagon',
      'he never throws anything away', 'recycling', 'the water looks cold', 'take the high road', 'take the low road',
      'the red button is a spring', 'hit the spring', 'beta means it can break',
      'why is it grey above the flag', 'who put a flag there',
    ],
    bored: [...MOUSE_BORED, 'we saw the wagon', 'get off the mountain', 'its a very long hill'],
    leaving: ['o7', 'Aware', 'o7 mouse', 'im out', 'ill wait for the full version'],
  },

  bigCheese: {
    firstLook: [
      'Cinema', 'IT HAS A TITLE', 'its done??', 'release date??', 'BIG CHEESE', '1.0', 'ITS 1.0', 'it says 1.0',
      'he finished a GAME', 'he finished something??', 'this is a real game', 'put it out', 'my wallet is open',
      'im downloading it with my mind', 'from a floor to this',
    ],
    goal: [
      'GOTY', 'WW', 'W MOUSE', 'HE PRESSED IT', 'THE BUTTON', 'he actually made a game', 'THATS THE ENDING', 'roll credits', 'thank u mouse',
      'i want this on my phone', 'ok who wants a speedrun',
    ],
    hyped: [...MOUSE_HYPED, 'JUMP THE GAP', 'i want to play', 'GIVE IT TO US', 'my turn my turn', 'IT EVEN HAS MUSIC'],
    fine: [
      ...MOUSE_FINE,
      'almost done', 'the music goes hard', 'who wrote the music', 'claude wrote the music', 'how much will it be',
      'free right', 'say its free', 'i would pay for the helmet', 'day one purchase', 'i was here when it was a floor',
      'any bugs left', 'one more test and its done', 'whats at the top', 'a button', 'what does the button do',
      'it says PUBLISH',
    ],
    bored: [...MOUSE_BORED, 'its done stop polishing', 'its finished let it go', 'he is scared to let it go'],
    leaving: ['o7', 'Aware', 'o7 mouse', 'im out', 'tell me when its out'],
  },
}

/** A later playtest of Big Cheese begins in the sky, over a place he has not been to. */
const SPAWN = [
  'WHY DOES IT START UP THERE', 'who put the spawn in the sky', 'HE SPAWNED IN THE SKY', 'claude is the start supposed to be there', 'is that a parachute or his tail',
  'the cheese is going to land on him', 'new game first thing u do is fall', 'you can see the whole trash from here', 'FLAP', 'aim for something soft',
]
/** The small storm up there has a cold. */
const SNEEZE = ['BLESS YOU', 'BLESS YOU PUPPY', 'gesundheit', 'IT SNEEZED HIM', 'cover your mouth storm', 'is he wet now', 'who gave the weather a cold']
/** The beetle up there kicks his ball over the hole in the road; and he gets on top of it when somebody else pushes. */
const KICK = ['GOOOOAL', 'DID THE BUG JUST KICK THAT', 'leg day bug', 'sign that bug', 'he holds his HAT when he runs', 'OFFSIDE', 'he let the mouse go first awww']
const ON_TOP = ['THE BUG GOT ON TOP', 'group project', 'that bug is in management', 'he is pushing and the bug is WAVING', 'bug: a bit to the left', 'he works for the bug now', 'WHO IS THE PET HERE']
/** The seven acts of the way up the mountain: as he comes into one, and as it throws him off. */
export const WAY_CHAT: Readonly<Record<ActId | 'spawn' | 'sneeze' | 'kick' | 'onTop', { readonly comes: readonly string[]; readonly falls: readonly string[] }>> = {
  spawn: { comes: SPAWN, falls: SPAWN },
  sneeze: { comes: SNEEZE, falls: SNEEZE },
  kick: { comes: KICK, falls: KICK },
  onTop: { comes: ON_TOP, falls: ON_TOP },
  crooked: {
    comes: ['THE ROAD IS CROOKED', 'is my monitor tilted', 'who put a brick under that', 'follow the marbles', 'my kitchen table does this'],
    falls: ['RETURN TO SENDER', 'the box spat him out LOL', 'delivered', 'nobody signed for that', 'THIS SIDE DOWN', 'A MARBLE DID THAT'],
  },
  planks: {
    comes: ['WHERE IS THE ROAD', 'its three planks', 'that barrel is doing so much work', 'MIDDLE MIDDLE MIDDLE', 'he is going to try it'],
    falls: ['BULLSEYE', 'BULLSEYE WITH HIS FACE', 'that wagon has caught worse', 'why does the wagon have a target on it', 'greg would have waited for a bridge'],
  },
  tyres: {
    comes: ['WHO IS THROWING TIRES', 'TIRE', 'TIRE TIRE TIRE', 'theres a duck up there', 'THE DUCK ISNT EVEN LOOKING', 'how many wheels does that car have'],
    falls: ['HE GOT TIRED', 'run over by a car thats not even there', 'duck 1 mouse 0', 'the duck did not look up', 'sir your cheese is flat'],
  },
  gusts: {
    comes: ['WATCH THE BIRDS', 'why are they ALL leaning', 'LEAN LIKE A FLAMINGO', 'one of them let go LMAO', 'BYE FLAMINGO', 'im leaning too'],
    falls: ['he left with the flamingo', 'straight to bed', '24 birds stood there and watched', 'hat weather', 'the birds TOLD him'],
  },
  bounce: {
    comes: ['BOING', 'BOING BOING', 'FOUR OF THEM', 'WHO HUNG THOSE', 'left. right. left', 'LAND ON THE BLUE', 'he is so happy up there'],
    falls: ['he missed the trampoline and hit a trampoline', 'BELLY FLOP', 'BOING but the other way', 'he landed like a slice', 'that was not one of the four', 'WRONG BLUE'],
  },
  cloud: {
    comes: ['PUPPY', 'ITS SO HAPPY TO SEE HIM', 'can we keep it', 'THE TAIL IS A LIGHTNING BOLT', 'it is raining on him because it LIKES him', 'somebody gave the storm a name i hope'],
    falls: ['IT DIDNT MEAN TO', 'look at its FACE', 'wet floor sign when', 'it is still wagging', 'down, storm. DOWN', 'he got sneezed off a mountain', 'cause of fall: achoo'],
  },
  ramp: {
    comes: ['NO RAILS', 'who signed off on this plank', 'IS THE BRIDGE A XYLOPHONE', 'the planks are singing', 'nobody breathe', 'there is a PIECE MISSING', 'i can see the beach from here'],
    falls: ['HE WAS RIGHT THERE', 'filed under paper', 'aim better', 'ONE PLANK AWAY', 'that ball has my homework on it'],
  },
}

export const PLAYTEST_MOMENT_CHAT: Readonly<Record<PlaytestMoment, MomentChat>> = {
  // It wobbled, and stayed on.
  save: {
    warm: [
      'MONKA', 'HOW', 'OOOO', 'W save', 'HE SAVED IT', 'HOW DID HE SAVE THAT', 'he was GONE', 'my heart stopped',
      'he was horizontal', 'the mouse saved that not him', 'one leg', 'ON ONE LEG', 'i had already typed o7',
      'delete the o7', 'physics said ok fine',
    ],
    cold: ['MONKA', 'close', 'almost funny', 'damn he saved it', 'so close to a fall'],
  },
  // A jump on the missing wedge.
  thunk: {
    warm: [
      'OOOO', 'NAHH', 'IT FLIES', 'WHAT A JUMP', 'AIR CHEESE', 'BIG AIR', 'HE JUMPED ON THE THUNK',
      'the cheese has wings', 'mouse in space', 'LOOK HOW HIGH', 'do they come down', 'tell my wife i saw this',
      'cheese of steel',
      'that sound tho', 'perfect thunk', 'he found the beat', 'dun dun THUNK', 'thats the good side of the cheese', 'a bird just looked at him',
      'i got vertigo', 'he can see his house', 'stay up there', 'that one had a run up',
    ],
    cold: ['OOOO', 'nice jump', 'ok that was high', 'ok i looked up',
      'high. ok', 'that was almost good', 'fine. thunk', 'i heard it', 'up and down. like last time', 'he jumped. the cheese jumped',
    ],
  },
  hat: {
    warm: [
      'HAT', 'NEW HAT', 'ANOTHER ONE', 'thats a lot of hat', 'how is it staying on', 'one more', 'put it ON', 'its on',
      'he looks like a wedding cake', 'nobody sneeze', 'hats are free??', 'DRIP', 'he has more hats than me',
      'my dad has that one', 'who left a hat there',
    ],
    cold: ['a hat. ok', 'hat', 'put it back', 'thats somebodys hat', 'it wont help'],
  },
  mark: {
    warm: [
      'IT WORKS', 'WORKS', 'THAT WORKS??', 'STAMP', 'stamp it', 'W', 'it works and i saw it', 'how does that work', 'nobody touch it',
      'ok that one is real', 'he is doing QA', 'WHO TESTS LIKE THIS', 'tested by a mouse', 'next one', 'do the next one', 'write that down it works',
    ],
    cold: ['it works. ok', 'that worked before', 'tested. fine', 'sure it does'],
  },
  place: {
    warm: [
      '{file}', '{FILE}', '{file} OOOO', 'WAIT I KNOW THIS', 'he KEPT it', 'he deleted that', 'I WAS HERE FOR THIS ONE',
      'its still RUNNING', 'he never emptied the trash', 'i cried when he deleted this', 'welcome back',
      'who has been feeding them', 'it looks better in the trash',
    ],
    cold: ['{file}', 'oh. that one', 'he deleted that for a reason', 'should have emptied the trash', 'again?'],
  },
  wow: {
    warm: [
      'OOOO', 'WHAT', 'NAHH', 'did u see that', 'CLIP IT', 'CLIP THAT', 'LMAO', 'DO IT AGAIN', 'what was THAT', 'HUH',
      'he meant to do that', 'nobody will believe me', 'rewind that',
      'who coded that', 'NOBODY coded that', 'put that in the trailer', 'that was an accident right', 'the best ones are accidents',
      'my jaw is in my soup', 'excuse me??', 'u missed everything', 'did the game just do that', 'claude what have u done', 'thats physics',
      'thats not physics', 'i felt that in my knees', 'THAT. do only that', 'im telling everyone at dinner', 'leave it in',
    ],
    cold: ['huh', 'ok that was something', 'fine. clip it', 'LOL', '??',
      'ok that was one', 'i moved an eyebrow', 'it has its moments', 'that woke me up', 'do that twice and ill stay', 'wait what was that',
      'fine. again', 'ok im looking',
    ],
  },
  reportedAloud: {
    warm: [
      'hesRight', 'mhm', 'W catch',
      'he saw it', 'QA department of one', // builds.md section 4.4's chat lines
      'he called it', 'good eye', 'write it down claude', 'he is telling on it',
    ],
    cold: ['mhm', 'ok', 'he saw it', 'we saw it too'],
  },
  reportedKey: {
    warm: [
      'filed', 'mhm', 'W', 'hesRight', 'QA andy', 'got it', 'in the book', 'he wrote it up',
      'ticket number one million', 'snitch',
    ],
    cold: ['mhm', 'ok', 'filed', 'took him a while'],
  },
  falseReport: {
    warm: [
      '??', 'SCHIZO', 'HUH',
      'bro is seeing things', // builds.md section 4.1's chat line
      'nothing happened HUH', 'there is no bug LOL', 'what bug', 'WHERE', 'thats just the game',
      'thats supposed to be like that', 'he reported the game',
    ],
    cold: ['??', 'SCHIZO', 'HUH', 'there is nothing there', 'ok paranoid'],
  },
  itsBack: {
    warm: [
      'Classic', 'NAHH', 'Clueless', "IT'S BACK", 'IT IS BACK LOL', 'fixed Clueless', 'the fix didnt hold',
      'it said fixed', 'IT SAID IT WAS FIXED', 'he missed us', 'welcome back', 'fixed it (it was not)', 'claude lied',
      'how do u fix it twice',
    ],
    cold: ['Classic', 'Aware', "IT'S BACK", 'of course its back', 'again. ok'],
  },
  cleanFire: {
    warm: [
      'Cinema', 'GOTY', 'AURA',
      'absolute cinema', // his verdict for a good result (research/prompts.md section 9, item 15)
      'this is actually fire', 'no bugs?? OOOO', 'he actually cooked',
      'holy cinema', // verbatim: research/prompts.md section 6 (chat on his screen)
      'NOTHING BROKE', 'wait nothing broke', 'is this allowed to be good', 'ok thats a real game',
    ],
    cold: ['Cinema', 'mhm', 'ok thats good', 'huh. good', 'ok i take it back'],
  },
  cleanSlop: {
    warm: [
      'slop', 'SLOP', 'mid', 'Banger', "it's slop", 'it works but its mid', 'works. somehow. barely',
      'it passed. just', 'a C minus is a pass', 'dont look at it too long',
    ],
    cold: ['slop', 'mid', 'Aware', 'its fine i guess', 'ok it runs'],
  },
  trick: {
    warm: [
      'COMBO', 'CLEAN', 'OOOO', 'EZ', '{trick}', '{trick} OOOO', '{TRICK}', '+{n}', '{n} POINTS', '{n} for that??',
      'was that a {trick}', 'THATS A {TRICK}', 'he meant to do that', 'he did not mean to do that', 'clean landing',
      'again AGAIN',
    ],
    cold: ['ok', 'mhm', '{trick}', '{n} points. ok', 'fine. a {trick}'],
  },
  crash: {
    warm: [
      'RIP', "insurance won't cover that", // builds.md section 4.4's chat lines
      'LOL', 'o7', 'Degloved', 'LO', 'he cant drive OMEGALUL', 'BONK', 'WALL', 'the wall won', 'who put that there',
      'he aimed for it', 'that will buff out', 'thats coming out of his pay', 'exchange numbers', 'airbags??',
      'hello 911',
    ],
    cold: ['o7', 'LOL', 'Classic', 'bonk', 'again', 'take his license'],
  },
  nearMiss: {
    warm: [
      'MONKA', 'NAHH', 'OOOO', 'that was close', 'skill', 'paint got traded', 'i closed my eyes', 'HE SAW HIS LIFE',
      'one coat of paint away',
    ],
    cold: ['MONKA', 'close', 'almost'],
  },
}

/**
 * For ten seconds after the mouse falls, chat talks about nothing else: the best thing that can happen on a stream.
 * {n} is how far it fell in metres, as the picture says it, {count} how often it has in this playtest.
 */
export const FALL_CHAT: Readonly<Record<'first' | 'any' | 'small' | 'big' | 'often', readonly string[]>> = {
  first: [
    'HE FELL', 'HE FELL OFF', '{n} METERS LMAO', '{n} METERS', '{n} meters down', 'o7 mouse', 'NOOOO THE MOUSE',
    'MOUSE DOWN', 'cheese overboard', 'man down', 'there he goes', 'THERE HE GOES', 'and hes off', '{n} METERS. {n}',
    'he let go', 'bye',
  ],
  any: [
    'LOL', 'NAHH', 'o7', 'OMEGALUL', 'Degloved', 'LMAO', 'Classic', 'Aware', 'NOOO', 'the helmet LOL',
    'thats why he has a helmet', 'BONK', 'the cheese landed on him', 'the cheese followed him', 'HE BOUNCED',
    'he bounced off the wagon', 'AGAIN', 'do it again', 'CLIP IT', 'CLIP THAT', 'he waved on the way down',
    'did he squeak', 'gravity 1 mouse 0', 'who leaned', 'YOU LEANED', 'we said left', 'i said RIGHT',
    'nobody said jump', 'he held his helmet the whole way', 'rewind that', 'slow mo pls', 'is he ok', 'hes ok',
    'he got up like nothing happened', 'the mouse is a professional', 'mouse lawyer here', 'and back up we go',
    'skill issue', 'blame the cheese', 'it was the cheese', 'lag', 'sure. lag', 'my popcorn',
    'thats going on the wall', 'see u at the bottom', 'he was so close', 'to what', 'to the top', 'he was not close',
    'the way he just let go',
  ],
  small: [
    '{n} meters thats nothing', 'thats a curb', 'little one', 'oops', 'he tripped', 'that one didnt count',
    'warm up fall', 'he wanted to sit down', '{n} meters. the mouse didnt notice', 'he just stepped off',
    'tiny fall tiny guy',
  ],
  big: [
    'ALL THE WAY DOWN', 'all the way down LOL', '{n} METERS OF AIR', 'HE WAS FALLING FOR SO LONG',
    'i had time to get a drink', 'HES STILL FALLING', 'he passed everything on the way', 'BYE MOUSE',
    'BACK TO THE START', 'he saw all his old games on the way down', 'new record', 'thats the clip',
    'everybody saw that', 'call his wife', 'does the mouse have insurance',
  ],
  often: [
    'thats {count} now', 'fall number {count}', '{count} falls', 'he lives down there',
    'at this point its a falling game', '{count} times the mouse has forgiven him', 'who had {count} falls',
    'does the helmet have a warranty', '{count} and counting',
  ],
}

/**
 * For ten seconds after a playtest, chat talks about how it went. {n} is how far it got and {need} how far there was to
 * go, in the build's own measure ({unit}); {sec} the seconds it took; {count} the falls and {bugs} the bugs written down.
 */
export const RESULT_CHAT: Readonly<
  Record<'any' | 'made' | 'short' | 'quit' | 'onward' | 'bugs' | 'clean' | 'fell' | 'fuel' | 'storm' | 'nice', readonly string[]>
> = {
  any: [
    'W', 'mhm', 'LOL', 'GG', 'Clueless', 'run it back', 'one more', 'again', 'my turn', 'ok fix it now',
    'tell claude', 'give claude the news',
  ],
  made: [
    'WW', 'EZ', 'OOOO', 'GOTY', 'HE DID IT', '{sec} SECONDS', 'done in {sec} seconds', '{sec} seconds is that good',
    'world record (nobody else has played it)', 'HE BEAT HIS OWN GAME', 'he can beat his own game now',
    'it can be done', 'ok now do it blindfolded', 'gg ez', 'i knew it. i did not know it', 'thats a pass', 'frame it',
    'and nothing exploded',
    'write his name on something', 'and he did it awake', 'the game says well done. he wrote that', 'he won a game he owns', 'do it again but better',
    'my grandma did it faster. she is not playing', 'thats it?', 'THATS IT', 'i clapped in the library', 'is there a cup', 'there is no cup',
    'cut him a cake', 'he made that look hard', 'the tester is happy. he is the tester', 'ok one is done. how many are there',
  ],
  short: [
    '{n} {UNIT} LMAO', '{n} of {need}', '{n} OUT OF {need}', '{n} {unit}. out of {need}', 'he ran out of time',
    'TIME', 'so close (no)', 'he made the game and cant finish it', 'he cant beat his own game', 'its his OWN game',
    'who made this so hard', 'he did', 'skill issue in his own game', '{need} is far tho', 'only {n}??',
    'half a game half a man',
  ],
  quit: [
    'he quit', 'he just left', 'rage quit', 'RAGE QUIT', 'HE PRESSED ESCAPE', 'escape escape escape', 'quitter',
    'he quit his own game', 'the boss walked in',
  ],
  // The next build is ready, and that is why he left this one.
  onward: [
    'NEW ONE NEW ONE', 'next next next', 'the new one is READY', 'drop it like its homework', 'this ones old now', 'he has a new one and we are mid level',
    'onto the next', 'wait claude finished??', 'SHOW US', 'the old one can finish itself', 'claude got there first',
  ],
  bugs: [
    '{bugs} BUGS', '{bugs} bugs LOL', '{bugs} more for the list', 'he found {bugs}',
    'thats a lot of homework for claude', 'write it down write it down', 'poor claude',
  ],
  clean: [
    'no bugs??', 'NO BUGS', 'not one bug', 'it just worked', 'wait it worked', 'where are the bugs', 'theyre hiding',
    'tick it off', 'tested W',
  ],
  fell: [
    'fell {count} times', '{count} FALLS', '{count} falls and he calls it testing', 'the mouse wants a word',
    'the mouse needs a day off', '{count} times. poor guy',
  ],
  fuel: ['out of gas LOL', 'OUT OF GAS', 'he forgot the gas', 'WE SAID GAS', 'should have left the tv', 'push it'],
  storm: [
    'THE STORM GOT HIM', 'the storm won', 'o7 family', 'o7 grandma', 'it just walked up to him', 'the storm says gg',
  ],
  nice: ['nice', 'NICE', 'nice'], // 69 of anything
}

// ---------------------------------------------------------------------------------------------------------------------
// One pool per named bug (builds/bugs.ts): what chat says when it shows, the way chat reports a bug before the streamer
// has. The first three of each say what is wrong, and two of them come at once.

/**
 * The first bugs of a run, before he has reported two: chat says what it is, and which key it is. Two newcomers played for minutes among
 * broken things and never knew that they were bugs (2026-12-29).
 */
export const FIRST_BUG_CHAT: readonly string[] = [
  'thats a bug', 'B IS FOR BUG', 'is that on purpose??', 'he thinks its on purpose', 'report it', 'REPORT IT',
  'claude cant see it. u can', 'it stays like that if u say nothing', 'BUG BUG BUG', 'press b', 'write that down',
  'its not supposed to do that', 'hes just driving past it', 'free bug', 'that one is yours', 'say something',
  'he saw it. he saw it and said nothing', 'thats a bug sir',
]

export const BUG_CHAT: Readonly<Record<BugId, readonly string[]>> = {
  // ---- the wagon
  fuelBackwards: [
    'the fuel is going UP', 'ITS MAKING GAS', 'fuel going up LOL', 'infinite gas', 'dont fix it', 'free gas',
    'he solved it', 'the oil companies hate him', 'mhm', 'LOL', 'Clueless', '110 percent full', 'how full can it get',
  ],
  stopEverySecond: [
    'another popup', 'IT OPENED AGAIN', 'the same card again', 'CLOSE IT', 'popup hell', 'LOL',
    'the bridge is out again', 'HUH', 'NAHH', 'i said DETOUR', 'it asked him that already',
    'its like calling my bank', 'would you like to accept cookies', 'pick the other one', 'he picked the other one',
    'it didnt care',
  ],
  riverFloor: [
    'we are underwater', 'HE IS DRIVING UNDER THE RIVER', 'the wagon is a submarine', 'who can breathe down there',
    'NAHH', 'scuba DLC', 'LOL', 'Concerned', 'HUH', 'hi fish', 'hold ur breath chat', 'the oxen are fine with it',
    'swim greg swim',
  ],
  // ---- the car
  fallThrough: [
    'IT FELL THROUGH THE FLOOR', 'the floor said no', 'WHERE DID IT GO', 'NAHH', 'car went to the backrooms',
    'its falling from the sky LOL', 'Degloved', 'void car', 'LOL', 'Aware', 'and its back', 'and its gone',
    'trapdoor', 'who turned off the floor', 'every time??',
  ],
  wheelsOff: [
    'THE WHEELS LMAOOO', // builds.md section 4.4's chat line
    'THE WHEELS CAME OFF', 'the wheels are leaving', 'the wheels are free', 'LOL', 'its a sled now',
    'make no mistakes btw', 'NAHH', '@{ch} THE WHEELS', 'go get them', 'all four??', 'who tightened those',
    'nobody tightened those', 'one of them is still rolling', 'run little wheel',
  ],
  hornStuck: [
    'HONK', 'the horn is stuck', 'HONK HONK HONK', 'turn it off', 'my ears', 'Pointless honk boss',
    'the horn is the main character', 'LOL', '@{ch} the horn', 'my cat left the room', 'is he leaning on it',
    'honking at who', 'honk', 'beep beep', 'he drives like my uncle',
  ],
  steerInverted: [
    'left is right', 'the steering is backwards', 'controls are backwards LOL', 'he cant drive OMEGALUL',
    'skill issue', 'HUH', 'other left', 'LO', 'he pressed left i saw it', 'turn the keyboard around',
    'cross your hands', 'ok now think backwards',
  ],
  cameraStuck: [
    'the camera stayed home', 'the car left without us', 'the camera isnt moving', 'where is the car', 'bye car o7',
    'its a dot now', 'LOL', 'HUH', 'where did it go?', 'i can see it if i squint', 'cameraman quit', 'run after it',
    'wave at the dot',
  ],
  reverseOnly: [
    'it only goes backwards', 'ITS STUCK IN REVERSE', 'why is it reversing', 'beep beep beep', 'reverse car GOTY',
    'LOL', 'moonwalk', 'HUH', 'Classic', 'just turn around then', 'the back is the front now',
    'dad leaving the driveway',
  ],
  hugeCar: [
    'THE CAR IS A BUILDING', 'WHY IS IT SO BIG', 'its huge LOL', 'NAHH', 'monster truck DLC',
    'it clipped through everything', 'OOOO', 'LOL', 'is that the car??', 'where do u park that', 'what does it eat',
    'the cones are gone. all of them', 'thats a cruise ship', 'zoom out ZOOM OUT',
  ],
  // ---- the track
  gatesShuffled: [
    'the gates are in the wrong order', 'it says 3/3 after one gate', 'checkpoint roulette', 'he won already?', 'Sus',
    'world record Clueless', 'HUH', 'LOL', 'which one now', 'that one. no that one', 'the lap never ends',
    'its a scavenger hunt',
  ],
  iceRoad: [
    'THE ROAD IS ICE', 'its all ice', 'no grip LOL', 'holiday on ice', 'its skating', 'Christmas update', 'WEEE',
    'LOL', 'in JULY', 'salt it', 'he is a hockey puck', 'steer into it', 'steer out of it', 'just enjoy it',
  ],
  treeTrampoline: [
    'THE TREE THREW HIM', 'trees are trampolines LOL', 'yeeted by a tree', 'THE TREE', 'OOOO', 'nature said no',
    'NAHH', 'LOL', 'do another tree', 'EVERY TREE', 'tree 1 car 0', 'what kind of tree is that', 'a strong one',
    'he can see my house',
  ],
  timerHours: [
    'the timer is in hours', 'lap time in hours LOL', 'its been 41 hours??', 'took him all day', 'HUH',
    'slowest lap ever', 'LOL', 'Aware', 'pack a lunch', 'my shift is shorter', 'he left yesterday',
    'is it a clock or a calendar',
  ],
  cloudsFall: [
    'the clouds are falling', 'THE SKY IS FALLING', 'a cloud fell on the track', 'CLOUDS', 'NAHH', 'weather DLC',
    'Aware', 'LOL', 'theyre SOLID??', 'he hit a cloud', 'cumulus down', 'who was holding those up',
    'theres one on the road',
  ],
  // ---- ramps and tricks
  bounceDoubles: [
    'its bouncing higher every time', 'BOING', 'it wont stop bouncing',
    'TO THE MOON', // builds.md section 4.4's chat line
    'its still going', 'orbit LOL', 'NAHH', 'see you in space o7', 'LOL', 'OOOO', 'boing boing BOING',
    'the car is made of rubber', 'someone catch it', 'nasa on the phone',
  ],
  gravityQuits: [
    'GRAVITY QUIT', 'its floating away', 'there is no gravity', 'he ascended', 'bye o7', 'no gravity Aware', 'OOOO',
    'LOL', 'NAHH', 'tie a string to it', 'is it coming back', 'no', 'raptured', 'he left us',
  ],
  spinForever: [
    'it wont stop spinning', 'BEYBLADE', 'why is it still spinning', 'its spinning', 'LOL', 'dizzy', 'fidget car',
    'make it stop', 'NAHH', 'im going to be sick', 'let it rip', 'the driver threw up', 'you spin me round',
  ],
  scoreNegative: [
    'the score is going DOWN', 'MINUS', 'he is losing points for tricks', 'tricks are taxed', 'he is in debt', 'HUH',
    'LOL', 'Aware', 'do less', 'if he does nothing he wins', 'like my bank account', 'worst in the world literally',
  ],
  everythingKickflip: [
    'every trick is a kickflip LOL', 'it says kickflip again', 'that was NOT a kickflip', 'KICKFLIP',
    'that was a barrel roll', 'Classic', 'LOL', 'HUH', 'breathing? kickflip', 'parking? kickflip',
    'it knows one word', 'ok do a kickflip then',
  ],
  landingExplodes: [
    'IT EXPLODES WHEN IT LANDS', 'IT EXPLODED', 'the landing blew it up', 'BOOM', 'NAHH',
    'it put itself back together LOL', 'Degloved', 'LOL', 'OOOO', 'just dont land', 'stay in the air',
    'who packed that car', 'action movie car', 'and its fine again',
  ],
  // ---- the family trip
  familyCubes: [
    'the family is cubes', 'WHY ARE THEY CUBES', 'grandma is a cube', 'cube family LOL', 'placeholder family',
    'they stick out the roof', 'HUH', 'LOL', 'Concerned', 'which cube is mom', 'the small one is the kid',
    'hello father cube', 'minecraft roadtrip', 'theyre happy tho',
  ],
  grandmaRoof: [
    'GRANDMA ON THE ROOF', // builds.md section 4.4's chat line
    'WHY IS GRANDMA ON THE ROOF', 'grandma is T-posing on the car', 'TPOSE', 'SHE FELL OFF', 'grandma o7',
    'she is waving LOL', 'NAHH', 'go back for her', 'LOL', '@{ch} GRANDMA', 'she wanted the window seat',
    'aerodynamic', 'does she know', 'she knows', 'is that legal', 'hold on grandma', 'shes holding on to nothing',
  ],
  dogDriving: [
    'THE DOG IS DRIVING', 'why is the dog driving', 'thats a dog at the wheel', 'dog has a license?', 'W dog',
    'better driver than {ch}', 'LOL', 'dad in the back LOL', 'NAHH', 'OOOO', 'who gave the dog the keys?',
    'he signals tho', 'good boy good lane change', 'let him drive', 'follow that squirrel',
  ],
  cargoYeet: [
    'everything flew out', 'THERE GOES THE LUGGAGE', 'the trunk is empty now', 'YEET', 'there goes the TV',
    'packing was pointless', 'LOL', 'Degloved', 'NAHH', 'he packed for ten minutes', 'someone got a free lamp',
    'the road is a garage sale', 'close the trunk',
  ],
  familyInTrunk: [
    'THEY ARE IN THE TRUNK', 'he packed the FAMILY', 'the seats are empty LOL',
    // his words, verbatim as quoted (research/timeline.md, moment 53)
    'family members go into the seats, not the trunks',
    'NAHH', 'Concerned', 'HUH', 'LOL', 'call someone', 'is mom sideways', 'the kid fits tho', 'this is a crime scene',
  ],
  tapeBall: [
    'the car is just tape now', 'ITS A BALL OF TAPE', 'why is it all tape', 'more tape', 'held together by tape',
    'LOL', 'OOOO', 'NAHH', 'one more layer', 'is the family in there', 'unwrap it', 'thats how i fix things too',
    'mummy car',
  ],
  fogWall: [
    'i cant see anything', 'its just fog', 'the whole screen is grey', 'is my stream frozen', 'driving blind', 'HUH',
    'fog of war LOL', 'Concerned', 'MONKA', '@{ch} FOG', 'wipers', 'turn the lights on', 'open a window',
    'he is driving by smell',
  ],
  stormAhead: [
    'the storm is in FRONT', 'its coming from the front', 'wrong way storm', 'MONKA', 'turn around', 'HUH',
    'storm said hi', 'NAHH', 'LOL', 'he is driving INTO it', 'it took a shortcut', 'ok now reverse',
    'we were running from that',
  ],
  rainUp: [
    'the rain is going up', 'ITS RAINING UPWARDS', 'why is the rain going up', 'reverse rain', 'HUH', 'Aware',
    'its fine', 'NAHH', 'LOL', 'umbrella on ur shoes', 'the clouds are refilling', 'wet from below', 'australia mode',
  ],
  // ---- the mouse
  cubeWheel: [
    'THE CHEESE IS A CUBE', 'WHY IS IT A CUBE', 'the wheel is square', 'square cheese', 'THUD THUD THUD',
    'minecraft cheese', 'LOL', 'NAHH', 'why does it still roll', 'IT STILL ROLLS', 'thats a dice', 'roll a six',
    'corners. on a wheel', 'thud', 'he has no idea its a cube', 'my back hurts looking at it',
    'the mouse didnt sign up for corners', 'feta', 'who told it cube', 'his poor knees',
  ],
  cheeseShrinks: [
    'the cheese is getting smaller', 'ITS SHRINKING', 'the cheese is shrinking', 'who is eating it', 'tiny cheese',
    'LOL', 'HUH', 'hes standing on a coin', 'IS HE EATING IT', 'a babybel now', 'soon its a crumb', 'crumb',
    'hurry up before its gone', 'the diet', 'he can hold it now', 'pocket cheese', 'look at his FEET',
  ],
  mouseMissing: [
    'WHERE IS THE MOUSE', 'there is no mouse', 'the mouse is missing', 'NO MOUSE', 'the cheese is driving',
    'he deleted the mouse', 'HUH', 'LOL', 'ghost mouse', 'IT SAYS MOUSE IS MISSING', 'have u seen this mouse',
    'put up posters', 'self driving cheese', 'mouse called in sick', 'best game about cheese',
    'just a wheel on a hill', 'he quit', 'come home mouse', 'who is steering',
  ],
  mouseWalks: [
    'HE GOT OFF', 'the mouse is walking', 'he just walks LOL', 'mouse said no', 'he left the cheese',
    'walking simulator', 'NAHH', 'faster than the cheese', 'he is done with the cheese', 'HE IS QUICKER ON FOOT',
    'why did we need the cheese', 'the cheese is confused', 'wait for the cheese', 'poor cheese',
    'he forgot something at the top', 'employee left the building', 'come back you live there', 'he has legs??',
    'honestly smart', 'get back on', 'GET BACK ON THE CHEESE', 'the cheese is FOLLOWING him', 'its his dog now',
    'good cheese',
  ],
  mouseGiant: [
    'THE MOUSE IS HUGE', 'WHY IS HE SO BIG', 'BIG MOUSE', 'thats a capybara', 'LOL', 'poor cheese', 'NAHH',
    'what did he eat', 'not the cheese apparently', 'thats a bear', 'the cheese cant breathe',
    'he ate the last mouse', 'OOOO he could just step over it', 'who feeds him', 'the cheese is FLAT',
  ],
  cannotFall: [
    'it cant fall', 'he is glued on', 'its sideways and nothing happens', 'fall already', 'so safe', 'Wokege', 'HUH',
    'we came for the falling', 'he is completely sideways', 'boring mouse', 'HES ASLEEP', 'he fell asleep on it',
    'bring back falling', 'its just a train now', 'FALL', 'training wheels', 'wake him up',
  ],
  tipsAlone: [
    'it just fell over', 'HE DIDNT TOUCH IT', 'it falls by itself', 'he did nothing', 'LOL', 'tired cheese', 'HUH',
    'he was STANDING there', 'a ghost pushed him', 'wind', 'it fainted', 'sleepy cheese', 'dont even look at it',
    'timber', 'same honestly', 'not his fault for once',
  ],
  jumpGone: [
    'the jump is gone', 'HE CANT JUMP', 'where is the jump', 'he deleted jumping', 'JUMP', 'LOL', 'HUH',
    'read the sign', 'IT SAYS CLAUDE REMOVED IT', '"could not make it" LMAO', 'claude just gave up',
    'relatable claude', 'press space harder', 'just go around', 'there is no around', 'who removes JUMPING',
    'signed. claude',
  ],
  moonJump: [
    'HE WENT TO SPACE', 'he is not coming down', 'the jump goes to the moon', 'cheese moon', 'bye mouse o7', 'NAHH',
    'OOOO', 'LOL', 'the moon is cheese he is going home', 'HOME', 'one small step for mouse', 'houston',
    'he jumped over half the game', 'can he see the top from there', 'thats one way up', 'bring a jacket',
    'who gave him that much leg',
  ],
  flamingos: [
    'FLAMINGOS', 'WHY ARE THERE FLAMINGOS', 'there are flamingos everywhere', 'why is it pink', 'who did this', 'LOL',
    'HUH', 'florida update', 'it was asked to TEST it', 'claude went shopping', 'keep them', 'KEEP THEM',
    'theyre looking at him', 'one of them moved', 'none of them moved', 'my grandmas garden', 'nice touch actually',
    'how many are there', 'too many', 'not enough',
  ],
  carLoose: [
    'THE CAR IS STILL IN THERE', 'WHY IS THERE A CAR', 'thats the old car', 'THE CAR', 'it survived',
    'he deleted the car btw', 'LOL', 'NAHH', 'who is driving it', 'NOBODY IS DRIVING IT', 'the car wants revenge',
    'he deleted it and it lived', 'run mouse', 'hi car', 'we missed u car', 'the box is back',
    'it came for the cheese', 'you cant kill the car game', 'it honked at him',
  ],
  controlsFlip: [
    'WHY IS IT UPSIDE DOWN', 'its upside down', 'left is right now', 'other left', 'HUH', 'skill issue',
    'LOL', 'which way is up', 'turn ur monitor around', 'he pressed left. i was there', 'he is on the ceiling',
    'the camera is drunk', 'ok who dropped the camera', 'im standing on my head for this',
  ],
  cameraInside: [
    'WE ARE INSIDE THE CHEESE', 'the camera is in the cheese', 'why is everything yellow', 'cheese cam', 'HUH', 'LOL',
    'is my stream yellow', 'its roomy', 'so thats what it looks like', 'smells good in here',
    'the holes go all the way through', 'cheese pov', 'im the cheese now', 'let us OUT',
    'somebody eat us out of here',
  ],
  squeakLoop: [
    'SQUEAK', 'it wont stop squeaking', 'THE SQUEAK IS STUCK', 'my ears', 'make it stop', 'squeak squeak squeak',
    'LOL', 'oil the mouse', 'my dog is losing it', 'my dog is looking for it', 'one squeak forever',
    'is that the mouse or the chair', 'mute', 'turn it up', 'who said turn it up', 'the song of the year',
  ],
  oldBuildOpens: [
    'THATS THE CAR GAME', 'it opened the old game', 'WRONG GAME', 'he brought it back', 'LOL', 'HUH', 'THE BOX',
    'hi box', 'did he undo everything', 'we time traveled', 'its just visiting', 'speed = 4.5 again',
    'say hi and close it', 'and gone',
  ],
  pauseSoftlock: [
    'the pause menu wont close', 'its frozen', 'softlocked LOL', 'he paused it forever', 'Aware', 'restart it', 'HUH',
    'LOL', 'Classic', 'this is the game now', 'press resume', 'WHICH ONE', 'try the third one', 'cozy menu game',
    'the mouse is on break',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// Bursts: one token, posted by many chatters within a few seconds. Most messages in a wave are the bare token
// (research/chat.md: only 3.4% of messages repeat a phrase), so the emote waves repeat at most twice. FASTER is the
// bored chat's signature: in the slowest hour of the arc, FASTER was 8% of all messages and boredom words 3.4%
// (research/chat.md, measured). While one of the big moments owns chat its own emotes run in waves (feed.ts).

export const BURSTS: readonly Burst[] = [
  // The bored and leaving signatures.
  { id: 'faster', tokens: ['FASTER'], repeat: [1, 3], cues: ['bored', 'slowAgents', 'deadAir', 'leaving', 'shipIt'] },
  {
    id: 'waiting',
    tokens: ['FASTER', 'FASTER clauding WERE WAITING'], // verbatim: chat.md, log 12-12 00:00:17 (x10)
    repeat: [1, 2],
    cues: ['slowAgents'],
  },
  {
    id: 'tiredBoss',
    tokens: [
      'Pointless', 'Pointless im tired boss', 'Pointless sorry boss',
    ], // verbatim: chat.md, logs 12-10 02:16:07, 03:40:45
    repeat: [1, 1],
    cues: ['slowAgents', 'workersOnBreak'],
  },
  { id: 'sleep', tokens: ['zzz', 'Wokege', 'Bedge', 'ResidentSleeper'], repeat: [1, 2], cues: ['bored', 'leaving'] },
  { id: 'what', tokens: ['??', '???', 'HUH'], repeat: [1, 1], cues: ['deadAir', 'bored'] },
  // "???" had been half of what chat wrote to a silent man, fifteen times in half a minute (a newcomer, 2026-12-29).
  { id: 'mic', tokens: ['MIC', 'UNMUTE', 'hello?', 'MIC??'], repeat: [1, 1], cues: ['deadAir'] },
  { id: 'poke', tokens: ['blink', 'he froze', 'F5'], repeat: [1, 1], cues: ['deadAir'] },
  { id: 'salute', tokens: ['o7'], repeat: [1, 2], cues: ['leaving', 'death', 'streamEnd'] },
  { id: 'gambaDemand', tokens: ['GAMBA', 'SPIN'], repeat: [1, 2], cues: ['bored'] },

  // Claude.
  { id: 'jarvis', tokens: ['JARVIS', 'clauding'], repeat: [1, 2], cues: ['cooking', 'streamStart'] },
  { id: 'letHimCook', tokens: ['LETHIMCOOK', 'MEGA COOKING'], repeat: [1, 2], cues: ['cooking'] },
  {
    id: 'tokenTerrorist',
    tokens: ['OMEGALUL', 'TOKEN TERRORIST OMEGALUL'], // verbatim: chat.md, log 12-10 04:07:53
    repeat: [1, 1],
    cues: ['burnRecord'],
  },
  { id: 'aware', tokens: ['Aware'], repeat: [1, 1], cues: ['burnRecord', 'bigLoss', 'escapeMyOwner'] },
  // verbatim: chat.md (x5)
  { id: 'escape', tokens: ['Aware', 'Aware HOW TO ESCAPE MY OWNER'], repeat: [1, 1], cues: ['escapeMyOwner'] },

  // Gacha Gamblor and Deadwatch.
  {
    id: 'oooo',
    tokens: ['OOOO'],
    repeat: [1, 2],
    cues: ['bigWin', 'jackpot', 'tierUp', 'multikill', 'firstLook', 'betUp'],
  },
  { id: 'maxwin', tokens: ['MAXWIN'], repeat: [1, 2], cues: ['jackpot'] },
  { id: 'scream', tokens: ['SOYSCREAM'], repeat: [1, 2], cues: ['jackpot', 'bigWin'] },
  { id: 'bigBet', tokens: ['GAMBA'], repeat: [1, 2], cues: ['betUp'] },
  { id: 'noooo', tokens: ['NOOOO', 'NAHH'], repeat: [1, 1], cues: ['nearMiss', 'bigLoss'] },
  { id: 'ez', tokens: ['EZ', 'EZ Clap'], repeat: [1, 2], cues: ['multikill'] },
  { id: 'lol', tokens: ['LOL', 'LO', 'OMEGALUL'], repeat: [1, 2], cues: ['death', 'gag', 'bigLoss', 'fall'] },
  { id: 'deadwatchBack', tokens: ['DEADWATCH', 'FINALLY', 'OOOO'], repeat: [1, 2], cues: ['deadwatchBack'] },

  // The game's builds.
  { id: 'nahh', tokens: ['NAHH'], repeat: [1, 2], cues: ['gag', 'explosion', 'fall'] },
  { id: 'fell', tokens: ['o7', 'LOL', 'NOOOO'], repeat: [1, 1], cues: ['fall'] },
  { id: 'itsBack', tokens: ['Classic', 'Clueless'], repeat: [1, 1], cues: ['itsBack'] },
  { id: 'cinema', tokens: ['Cinema'], repeat: [1, 2], cues: ['firstLook'] },
  { id: 'goty', tokens: ['GOTY'], repeat: [1, 2], cues: ['firstLook', 'tierUp', 'shipIt'] },
  { id: 'publish', tokens: ['PUBLISH'], repeat: [1, 2], cues: ['shipIt'] },

  // Talking, viewers and money.
  { id: 'how', tokens: ['HOW'], repeat: [1, 2], cues: ['twoTrack'] },
  { id: 'ww', tokens: ['WW', 'W'], repeat: [1, 2], cues: ['shoutout', 'giftBomb', 'guestsLeave'] },
  { id: 'love', tokens: ['{chemote}L'], repeat: [1, 2], cues: ['giftBomb', 'shoutout'] },
  { id: 'band', tokens: ['BAND'], repeat: [1, 2], cues: ['hypeTrain', 'raid', 'jackpot'] },
  { id: 'raid', tokens: ['BAND', 'waga'], repeat: [1, 1], cues: ['raid'] },
  { id: 'ignored', tokens: ['NAHH', 'SAJ'], repeat: [1, 1], cues: ['rainbowIgnored'] },
  { id: 'scam', tokens: ['SCAM'], repeat: [1, 2], cues: ['scam'] },
  // A number meme (x1,396). Not as a stream starts: "67" five times was the first thing anybody said, every morning (two strangers, 2026-12-29).
  { id: 'sixSeven', tokens: ['67'], repeat: [1, 1], cues: ['hypeTrain'] },
  { id: 'o7', tokens: ['o7'], repeat: [1, 3], cues: ['guestsLeave'] },
  { id: 'paceMan', tokens: ['PaceMan', 'waga'], repeat: [1, 2], cues: ['streamStart'] },
]

// ---------------------------------------------------------------------------------------------------------------------
// Handles for ordinary chatters. All made up; none is a viewer from the logs. Real people name themselves after
// themselves and the year, after nothing, or after a joke from 2016.

export const HANDLES: readonly string[] = [
  'Tomas1998', 'xKevinnn', 'emma_2007', 'LukasTV', 'ItsNina', 'notMarek', 'Jakub94', 'sofiaaa_', 'BigRob77', 'dave',
  'Dave_', 'realDave', 'MrOliver', 'henrik_s', 'Paulina03', 'ImHugo', 'jonas2004', 'KarinFromWork', 'Mateo_10',
  'andrea_b', 'UncleSteve', 'katka99', 'YusufPlays', 'imJulia', 'ben_ten10', 'DrPhilip', 'lea.exe', 'Aaron_Aaronson',
  'mike_from_ohio', 'GrzesiekPL', 'pierre_du_75', 'JoaoGamer', 'NotYourSam', 'olga_k', 'Finn2011', 'THEO',
  'isabel_reads', 'Rasmus_DK', 'marco_polo_', 'Yuki_chan22', 'lurker9000', 'chatisthisreal', 'okayholdon',
  'readmydono', 'firsttimechatter_', 'tts_enjoyer', 'fivegifted', 'brokie_no_more', 'heckler_7', 'notadev_',
  'promptlord_9', 'gachagremlin', 'pegboard_pete', 'headshot_hank', 'deadwatch_andy', 'reload_rita', 'tilted_tony',
  'lagspike_larry', 'nightshift_nate', 'sleepyclanker', 'subagent_steve', 'hr_department', 'unionrep_clanker',
  'terminal_phantom', 'hornstuck', 'nottheTV', 'packthegas', 'tposeenjoyer', 'wateriswatery', 'mousenotrat',
  'quebec_lurker', '{chtag}watcher_2019', '{chtag}fan4life', 'xX_shadow_Xx', 'ilikesoup', 'soup_dealer',
  'mayo_on_fries', 'asdfghjkl12', 'qwertz', 'user84759201', 'usernametaken__', 'sorryforthis', 'deleted_account',
  'whereismyhat', 'hatwearer', 'no_hat', 'Bankrupt_Barry', 'dentist_of_doom', 'LawnMowerMan', 'TrainGuy',
  'bus_driver_lars', 'bread', 'bread2', 'toast_ghost', 'pancake_day', 'dustbunny88', 'parkinglotpro', 'hotdogwater',
  'lukewarmtake', 'mildlyannoyed', 'gone_fishing', 'fish', 'waffles4dinner', 'drizzle_dan', 'beanbag_ben',
  'snowcone_sam', 'duct_tape_dave', 'midpromptmike', 'cereal_first', 'milk_first', 'fridge_magnet', 'windowseat',
  'aislesit', 'gate3of3', 'conedodger',
]

/**
 * Parts for ordinary chatters' generated handles, so a fast chat is not the same names over and over. They share no word
 * with a rainbow name, so a plain name never reads as one. `names` are first names, `years` what people put after them.
 */
export const HANDLE_PARTS: Readonly<Record<'first' | 'second' | 'names', readonly string[]>> = {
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
  names: [
    'Tom', 'Kevin', 'Emma', 'Lukas', 'Nina', 'Marek', 'Jakub', 'Sofia', 'Rob', 'Oliver', 'Henrik', 'Paula', 'Hugo',
    'Jonas', 'Karin', 'Mateo', 'Andrea', 'Steve', 'Yusuf', 'Julia', 'Ben', 'Philip', 'Lea', 'Aaron', 'Mike', 'Pierre',
    'Joao', 'Sam', 'Olga', 'Finn', 'Theo', 'Isabel', 'Rasmus', 'Marco', 'Yuki', 'Anton', 'Chloe', 'Diego', 'Ella',
    'Felix', 'Greta', 'Hanna', 'Ivan', 'Jade', 'Kim', 'Leo', 'Mia', 'Noah', 'Otto', 'Petra', 'Ruben', 'Sara', 'Tim',
    'Ulla', 'Vera', 'Wes', 'Zoe', 'Omar', 'Priya', 'Dan', 'Alex',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// Rainbow viewers: one arrives every 45 to 90 s and waits 20 s for a shout-out (stream.md section 7).
// (user, 2026-12-14) "make sure that the users with special names should sound like real Twitch usernames but they
// should also be something you can say and the model can pick up." So each name is two or three common English words
// run together the way a real handle is, lower case, with digits or an underscore that are written and never said
// (SPEC section 6). No two names share a word, and no word is one a recognizer hears in ordinary talk: the speech
// bench heard 'thank' as tank, 'faster' as toaster and 'actually' as cactus, so those words are out, and so are words a
// letter away from the streamer's own talk (honey/money, spoon/soon, comet/commit, crown/crowd).
// They are people who like the stream and not what their names say: a tester (2026-12-28) called them mascots.
// What they write when they arrive is on their card, which has room for 27 letters.

export const RAINBOW_VIEWERS: readonly RainbowViewer[] = [
  {
    id: 'quietWaffle',
    name: 'quietwaffle',
    say: 'quiet waffle',
    arrive: ['hi. long time lurker', 'finally off work hi'],
    shouted: ['HE SAID MY NAME', 'ok im never washing this monitor'],
    ignored: ['ok ill just lurk then'],
    pasta: 'I am quietwaffle. I do not type in caps. I do not spam. I watch and I eat. FASTER.',
  },
  {
    id: 'velvetGoose',
    name: 'velvetgoose',
    say: 'velvet goose',
    arrive: ['is this seat taken', 'my bro says u never read'],
    shouted: ['HA. TOLD HIM', 'my brother is speechless rn'],
    ignored: ['my brother was right'],
    pasta: 'I had twenty dollars on him reading my name. My brother owes me twenty dollars. Pay me Tobias.',
  },
  {
    id: 'pickleBaron',
    name: 'pickle_baron',
    say: 'pickle baron',
    arrive: ['i made this name at 9', 'i came for the chair'],
    shouted: ['HE SAID IT WITH A STRAIGHT FACE', 'im showing this to my kids'],
    ignored: ['fair. id skip it too'],
    pasta: 'I was nine. The site said pick a name. I liked pickles. I am thirty four now. It is on my email.',
  },
  {
    id: 'tidalBiscuit',
    name: 'tidalbiscuit',
    say: 'tidal biscuit',
    arrive: ['first time chatting hi', 'its 3am i work at 6'],
    shouted: ['omg omg omg', 'worth being tired for'],
    ignored: ['ok going to bed'],
    pasta: 'It is 3 am. I have work at 6. He is still going. I am still here. We are both making mistakes.',
  },
  {
    id: 'lemonWizard',
    name: 'lemonwizard',
    say: 'lemon wizard',
    arrive: ['been here since the start', 'say hi to my roommate too'],
    shouted: ['ROOMMATE JUST SCREAMED', 'he pronounced it right'],
    ignored: ['roommate is laughing at me'],
    pasta: 'My roommate said he would do the dishes if I got a shoutout. The dishes have been there since Tuesday.',
  },
  {
    id: 'rustyAnchor',
    name: 'rustyanchor44',
    say: 'rusty anchor',
    arrive: ['im on a boat hello', 'boat wifi is $9 an hour'],
    shouted: ['THE WHOLE BOAT HEARD THAT', '9 dollars well spent'],
    ignored: ['wifi running out bye'],
    pasta:
      'The wifi on this boat is nine dollars an hour. I have been here for four hours. There is a sea outside. I have not looked.',
  },
  {
    id: 'cosmicTurnip',
    name: 'cosmic_turnip',
    say: 'cosmic turnip',
    arrive: ['hi from the hospital', 'its just my knee'],
    shouted: ['the NURSE clapped', 'knee feels better already'],
    ignored: ['they are turning the lights off anyway'],
    pasta: 'It is just my knee. They said I could go home yesterday. The tv here is bigger. Do not tell them.',
  },
  {
    id: 'marblePanda',
    name: 'marblepanda',
    say: 'marble panda',
    arrive: ['i watched every single one', 'he never sees me'],
    shouted: ['he KNOWS me now', 'im calling my dad'],
    ignored: ['its ok. next time'],
    pasta: 'I have watched every single one. I skipped a wedding. I skipped two weddings. It was worth it both times.',
  },
  {
    id: 'thunderTeacup',
    name: 'thunderteacup',
    say: 'thunder teacup',
    arrive: ['hello this is margaret', 'is this the right channel'],
    shouted: ['oh how lovely', 'tell him he looks thin'],
    ignored: ['im closing the computer now'],
    pasta: 'Hello this is Margaret. My grandson set this up. He said type here. Is anybody eating properly.',
  },
  {
    id: 'grumpyBadger',
    name: 'grumpybadger_9',
    say: 'grumpy badger',
    arrive: ['worst day at work ever', 'got fired today hi'],
    shouted: ['ok that helped', 'first good thing today'],
    ignored: ['figures'],
    pasta: 'I got fired today. I have a box with a plant in it. The plant is on my lap. We are both watching.',
  },
  {
    id: 'brassKettle',
    name: 'brasskettle',
    say: 'brass kettle',
    arrive: ['cooking for 6 and watching', 'if i burn this its on u'],
    shouted: ['I DROPPED THE SPOON', 'dinner is ruined and im happy'],
    ignored: ['its burning anyway'],
    pasta:
      'There are six people in my living room. They think I am cooking. I am watching this. It smells like smoke.',
  },
  {
    id: 'silverMoose',
    name: 'silvermoose',
    say: 'silver moose',
    arrive: ['snowed in day 3', 'no school tomorrow'],
    shouted: ['BEST SNOW DAY EVER', 'he said silver MOOSE'],
    ignored: ['power is flickering anyway'],
    pasta: 'Day three of the snow. We have eaten the good snacks. We are on the bad snacks. He is still live. Good.',
  },
  {
    id: 'mapleMoon',
    name: 'maplemoon',
    say: 'maple moon',
    arrive: ['my sister says hi. shes 6', 'she thinks u live in the pc'],
    shouted: ['SHE IS RUNNING AROUND THE HOUSE', 'she is telling the neighbors'],
    ignored: ['ill tell her u were busy'],
    pasta: 'My sister is six. She put a cookie in front of the screen for you. It is still there. She checks.',
  },
  {
    id: 'gentleTornado',
    name: 'gentletornado',
    say: 'gentle tornado',
    arrive: ['typing with a baby on me', 'dont yell he just slept'],
    shouted: ['HE WOKE UP. worth it', 'the baby smiled'],
    ignored: ['hes awake gotta go'],
    pasta:
      'I have not slept since May. The baby likes your voice. I do not know what you are saying either. Please continue.',
  },
  {
    id: 'pocketDragon',
    name: 'pocketdragon',
    say: 'pocket dragon',
    arrive: ['im in class be cool', 'teacher is right there'],
    shouted: ['i laughed out loud. she saw', 'DETENTION. WORTH IT'],
    ignored: ['she took my phone'],
    pasta: 'I am in the back row. The phone is in my pencil case. She is walking this way. If I stop typing you kn',
  },
  {
    id: 'midnightBagel',
    name: 'midnightbagel',
    say: 'midnight bagel',
    arrive: ['night shift nobody here', 'one customer in 4 hours'],
    shouted: ['I YELLED AND THE CUSTOMER LEFT', 'im putting this on the big tv'],
    ignored: ['customer. brb'],
    pasta:
      'It is me and the hot dogs. The hot dogs have been turning since noon. I have named them. Please talk louder.',
  },
  {
    id: 'crispyFalcon',
    name: 'crispyfalcon',
    say: 'crispy falcon',
    arrive: ['bet my friend 50 u read me', 'dont let me down'],
    shouted: ['50 DOLLARS LETS GO', 'he is venmoing me right now'],
    ignored: ['thats 50 dollars gone thanks'],
    pasta:
      'I have lost this bet eleven times. He has bought a bicycle with my money. It is a nice bicycle. One more time.',
  },
  {
    id: 'noodlePilot',
    name: 'noodlepilot',
    say: 'noodle pilot',
    arrive: ['actual pilot here', 'stuck at gate 14'],
    shouted: ['THE WHOLE GATE LOOKED AT ME', 'ill say ur name over the speaker'],
    ignored: ['boarding. bye'],
    pasta:
      'This is your captain speaking. We are delayed. I am on the toilet. There is a stream on. Thank you for your patience.',
  },
  {
    id: 'bubbleWalrus',
    name: 'bubblewalrus',
    say: 'bubble walrus',
    arrive: ['started my first job today', 'first paycheck goes to u'],
    shouted: ['i just told the whole break room', 'mom hes TALKING TO ME'],
    ignored: ['back to work i guess'],
    pasta:
      'I got my first paycheck today. I bought shoes for work. I have work because of the shoes. I do not understand money.',
  },
  {
    id: 'jellyFarmer',
    name: 'jellyfarmer',
    say: 'jelly farmer',
    arrive: ['watching from a tractor', 'the cows say hi'],
    shouted: ['THE COWS HEARD THAT', 'im gonna name one after u'],
    ignored: ['gotta feed them anyway'],
    pasta: 'I have eighty cows and one bar of signal. The bar is on top of the tractor. So am I. Good evening.',
  },
  {
    id: 'mangoMonk',
    name: 'mangomonk',
    say: 'mango monk',
    arrive: ['day 7 no sugar help', 'distract me from the cake'],
    shouted: ['ok that was better than cake', 'almost'],
    ignored: ['im eating the cake'],
    pasta: 'Day seven. No sugar. My hands know where the cookies are. My hands are walking. Somebody say something.',
  },
  {
    id: 'royalPenguin',
    name: 'royalpenguin',
    say: 'royal penguin',
    arrive: ['wife says one and then bed', 'quick shes at the door'],
    shouted: ['she said WOW', 'ok. bed. what a day'],
    ignored: ['she turned off the light'],
    pasta: 'My wife is standing in the door. She has her arms like that. You know how. One name and I can go to bed.',
  },
  {
    id: 'cherryHammer',
    name: 'cherryhammer',
    say: 'cherry hammer',
    arrive: ['fixing my sink rn', 'theres water everywhere'],
    shouted: ['I DROPPED THE WRENCH IN IT', 'my kitchen is wet and i dont care'],
    ignored: ['ok theres a lot of water now'],
    pasta:
      'The video said twenty minutes. It has been a day. The kitchen is a different kitchen now. The stream is good.',
  },
  {
    id: 'lazyHippo',
    name: 'lazyhippo',
    say: 'lazy hippo',
    arrive: ['im one with this couch', 'havent moved since friday'],
    shouted: ['I STOOD UP FOR THAT', 'first time standing today'],
    ignored: ['too tired to be sad'],
    pasta:
      'I live on the couch now. It has my shape. My shape has crumbs. If you say my name I will consider standing.',
  },
  {
    id: 'turboLlama',
    name: 'turbollama7',
    say: 'turbo llama',
    arrive: ['running a marathon rn', 'km 31 talk to me'],
    shouted: ['I SPED UP', 'NEW PERSONAL BEST'],
    ignored: ['walking now'],
    pasta:
      'Kilometer thirty one. I cannot feel my feet. A man dressed as a banana just passed me. Please say something nice.',
  },
  {
    id: 'tofuBandit',
    name: 'tofubandit',
    say: 'tofu bandit',
    arrive: ['i drew u. its bad', 'its on moms fridge anyway'],
    shouted: ['MOM HE SAID MY NAME', 'ill draw another one'],
    ignored: ['taking the drawing down'],
    pasta: 'I drew him. The hands are wrong. The face is also wrong. It is on the fridge. It looks at us when we eat.',
  },
  {
    id: 'orbitMuffin',
    name: 'orbit_muffin',
    say: 'orbit muffin',
    arrive: ['i learn english from this', 'my teacher has questions'],
    shouted: ['I UNDERSTAND EVERY WORD', 'thank you teacher'],
    ignored: ['i learn a sad word today'],
    pasta:
      'I learn English from this stream. In my exam I write "bro is cooked". The teacher asks me to stay after class.',
  },
  {
    id: 'paperFortress',
    name: 'paperfortress',
    say: 'paper fortress',
    arrive: ['moving house today', 'only the pc is unpacked'],
    shouted: ['screamed. it echoes in here', 'first memory in the new house'],
    ignored: ['ok unplugging it now'],
    pasta: 'There is nothing in this room but me, a lamp and him. The movers ask what I am doing. I say wait.',
  },
  {
    id: 'denimWolf',
    name: 'denimwolf',
    say: 'denim wolf',
    arrive: ['got dumped an hour ago', 'she hated this stream'],
    shouted: ['WHO NEEDS HER', 'texting her a clip'],
    ignored: ['her too huh'],
    pasta: 'She said it is me or the stream. The stream has a chair and good lighting. I said can I have a minute.',
  },
  {
    id: 'mondayCoffeeClub',
    name: 'mondaycoffeeclub',
    say: 'monday coffee club',
    arrive: ['theres 5 of us here', 'whole office is watching'],
    shouted: ['WE ALL YELLED. THE BOSS CAME', 'the boss sat down too'],
    ignored: ['meeting starting. bye'],
    pasta: 'There are five of us on one laptop. The report is late. The report has been late since you went live.',
  },
  {
    id: 'sundayPizzaGhost',
    name: 'sundaypizza_ghost',
    say: 'sunday pizza ghost',
    arrive: ['delivering pizza rn', 'at a red light be quick'],
    shouted: ['honked for 10 seconds', 'free garlic bread for everybody'],
    ignored: ['light is green'],
    pasta: 'I have your pizza in my car. I do not know who you are. One of you ordered it. I am eating the crust.',
  },
]

/** Chat around any rainbow viewer: when the name lights up, when it is shouted out, when it leaves unanswered. */
export const RAINBOW_CHAT: Readonly<Record<RainbowBeat, readonly string[]>> = {
  arrives: [
    'OOOO', 'W', 'HUH', 'RAINBOW NAME OOOO', 'who is that', 'rainbow guy', 'shout him out', 'look at the name',
    'read the rainbow one', 'how do i get a name like that', 'money', 'my name is just blue', 'say {name}',
    'hi {name}', '{name} my beloved', 'who is {name}', 'say hi to {name} {ch}',
  ],
  shouted: [
    'WW', 'OOOO', 'mhm', '{chemote}L', 'W shoutout', 'say my name next', 'he reads chat OOOO', 'me next', 'W {name}',
    '{name} {name} {name}', 'do me do me', 'he pronounced it right', '{name} is famous now',
    'say it again but slower', 'ive been here longer than {name}', 'frame that', 'he never says mine',
    'who do i have to pay',
    '{name} will be unbearable now', 'i went to school with {name}', '{name} owes me a pizza', 'my name is harder try mine', 'hi {name}s mom',
    '{name} is crying i can tell', 'he said it like a password', '{name} just stood up in the living room', 'put it on a cake',
    'he said it wrong and {name} loves it', 'we are all {name}', 'im not {name}', 'a star is born. its {name}', 'i changed my name to {name}',
    '{name} told the whole bus', 'the bus clapped', 'remember us {name}', '{name} doesnt answer my messages anymore',
  ],
  ignored: [
    'SAJ', 'NAHH', 'sadE', 'o7',
    'he ignored the rainbow guy NAHH', 'not even a shoutout',
    '10 page speech no shoutout', // verbatim: research/chat.md, log 12-11 03:19:48
    'he left', 'o7 {name}', 'come back {name}', 'he didnt see it', 'WE SAW U {name}', 'poor {name}',
    'it was RIGHT THERE', 'reading is hard',
  ],
}

/** What chat does with each outcome a shout-out can draw (stream.md section 7). */
export const SHOUTOUT_CHAT: Readonly<Record<ShoutOutcome, readonly string[]>> = {
  giftSubs: [
    'WW GIFTER', '{chemote}L', 'W', 'GIFTED OOOO', 'thank you king', 'i got one OOOO', 'who got one', 'not me',
    'never me', 'i got one i feel different', 'thats a lot of money for strangers',
  ],
  donation: [
    'NAHH', 'W', 'OOOO', 'DONO OOOO', 'big dono', 'he paid for the shoutout LOL', 'worth it apparently',
    'thats my rent', 'say his name again hell pay again',
  ],
  raid: [
    'BAND', 'RAID OOOO', 'welcome raiders', 'hi raiders waga', 'where are they from LOL', 'hi new people',
    'take ur shoes off', 'raiders get the good chairs', 'act normal chat', 'who are all these people',
    'hide the mess',
  ],
  hypeTrain: [
    'BAND', 'OOOO', 'HYPE TRAIN', 'choo choo', 'LEVEL 2', 'all aboard', 'i have no ticket', 'where does it go',
    'nobody knows where it goes',
  ],
  copypasta: [
    'LOL', 'LO', 'NAHH', 'copy that', 'PASTA', 'save that', 'i read all of it', 'is that a true story',
    'ok that was beautiful',
  ],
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
 * The message a viewer attaches to a resub, shown and read aloud by text-to-speech: each once a day. {months} is that
 * viewer's own, the same all run.
 */
export const RESUB_MESSAGES: readonly string[] = [
  'happy {months} months juicer. let him cook', 'tell claude to make no mistakes this month',
  'been here since the tank days and now we prompt. what a time', 'subbed with prime just to say FASTER',
  'my mom thinks im learning to code from this', 'tell claude i said hi. and to get back to work',
  'can you make claude say my name', 'pls do the git thing', 'i fixed a bug in my head, you are welcome',
  'still waiting on the release date', 'gacha gamblor owes me 40 balls',
  '{months} months of watching you yell at a computer', 'my resub message is: GAMBA',
  'can you tell claude im his real owner', 'i have been a sub longer than claude has had a job',
  '{ch} please play the game you made, just once', 'tell claude im proud of him',
  '{months} months. no shoutout. ever. its fine', 'stop pinching pennies on tokens buddy',
  'resubbing so claude can eat', 'happy {months}. im a dev now. i say make no mistakes at work', 'love from quebec',
  'jarvis, read my resub', 'my girlfriend asked who i was laughing with',
  '{months} months and my wife still thinks this is the news', 'i was gonna cancel but u did the face',
  'this is cheaper than therapy', 'hello its me again', 'my dog knows ur voice now',
  'first message in {months} months. hi', 'watching this from the bathtub, dont tell anyone. oh no',
  'im the guy with the sandwich', 'the sandwich guy is my husband', 'say hi to table 7',
  'i clean the office where i watch this. it is very clean', 'i named my wifi after the stream',
  'can we get a moment of silence for my old laptop', 'typed with my nose',
  'i dont understand the game but i understand you', 'my doctor said less screen so i got a bigger one',
  '{months} months. i have learned nothing. ten out of ten', 'im resubbing from the roof. nice view. good stream',
  'my kid said her first word. it was gamba', 'tell my boss im sick',
  'its {months} months and i still dont know what a prompt is', 'grandpa pays for this sub. hi grandpa',
  'i got the badge i can die', 'renewed by accident, staying on purpose', 'if you read this i will clean my room',
  'my room is still dirty from last month', 'happy {months}. put the shooter back on sometimes',
  'my team lost so i came here', 'who do i talk to about the chair', 'i put this on for the plants',
  'im {months} months in and nobody has given me the tour', 'do the angry face for me',
  'do the happy face for my sister', 'i have an exam in 9 hours', 'i passed the exam',
  'my phone autocorrects everything to claude now', 'im not crying the sub button is', 'hello from a boat',
  'can you say goodnight to milo. he is 4', 'milo is asleep. thank you', 'i have the same mug',
  'this message costs me five dollars and i have nothing to say',
]

/**
 * Donations, each read aloud by text-to-speech, with chat's reply to that one: each text once a day. What is about the
 * stream comes while that is on it.
 */
const dono =
  (size: DonationSize) =>
  (about: AskAbout, tts: string, ...chat: string[]): Donation => ({ size, about, tts, chat })
const small = dono('small')
const medium = dono('medium')
const big = dono('big')
const huge = dono('huge')

export const DONATIONS: readonly Donation[] = [
  small('any', 'do a backflip', 'LOL', 'DO IT'), // stream.md section 15's example
  small('code', 'say make no mistakes in your scariest voice', 'DO IT', 'LOL'),
  small('any', 'first dono ever, please say my name', '{chemote}L', 'W'),
  small('any', 'i have ${amount} and you have a yacht and here we are', 'LOL', 'he has a yacht??'),
  small('any', 'this is my last ${amount}. just kidding i have two more', 'LOL', 'flexing'),
  small('any', 'can you wave. my mom does not believe you are real', 'wave', 'WAVE'),
  small('any', 'my friend dared me to send this. hi Marcus', 'HI MARCUS', 'who is marcus'),
  small('any', 'hi its marcus', 'MARCUS', 'LOL'),
  small('any', 'please turn left. thank you', 'HUH', 'left where'),
  small('any', 'is your chair comfortable. serious question. i am in the shop', 'buy it', 'LOL'),
  small('any', 'i am a dentist. smile more. i mean it professionally', 'smile {ch}', 'hesRight dono'),
  small('any', 'what does this button do', 'it takes ${amount}', 'LOL'),
  small('any', 'text to speech please say the word spaghetti in a sad way', 'spaghetti', 'LOL'),
  small('any', 'my parrot repeats everything you say and it is ruining my marriage', 'W parrot', 'LOL'),
  small('any', 'blink if you want pizza', 'he blinked', 'HE BLINKED'),
  small('any', 'hi', 'hi', 'thats it??', 'HI'),
  small('any', 'im at work please dont say anything funny', 'you are safe here', 'LOL'),
  small('any', 'my sister says you are not live. say tuesday', 'TUESDAY', 'say it'),
  small('any', 'i am cooking rice. remind me in ten minutes', 'RICE', 'ok who has the rice'),
  small('any', 'the rice burned', 'NOOO THE RICE', 'o7 rice', 'we forgot the rice'),
  small('any', 'im 60 and my son showed me how to send this', 'W son', 'hi dad'),
  small('any', 'this is the son. he sent it twice', 'LMAO', 'W dad'),
  small('any', 'first time here. who are you', 'LMAO', 'good question'),
  small('any', 'whats the name of the song', 'what song', 'u hear a song??'),
  small('any', 'do you want to buy a canoe', 'CANOE', 'how much', 'say yes'),
  small('any', 'i can hear you through my neighbors wall', 'LOL', 'hi neighbor'),
  small('any', 'im the neighbor. sorry', 'W neighbor', 'NEVER BE SORRY'),
  small('any', 'my cat stepped on send', 'W cat', 'the cat has ur card??'),
  small('any', 'testing', 'it works', 'W test'),
  small('any', 'does this go to you or to the website', 'the website', 'LOL'),
  small('any', 'say goodnight to my fish', 'GOODNIGHT FISH', 'which fish'),
  small('any', 'i pressed the wrong button but ok', 'LMAO', 'W'),
  small('any', 'you look like my geography teacher', 'he does', 'capital of peru. go'),
  small('any', 'im hiding in the bathroom at a party', 'same', 'stay in there', 'what party'),
  small('any', 'party is over. they left without me', 'sadE', 'o7'),
  small('code', 'tell claude make no mistakes', 'make no mistakes', 'hesRight dono'),
  small('code', 'FASTER', 'FASTER', 'LOL'),
  small('code', 'clanker clanker clanker clanker clanker', 'LOL', 'Nerd'),
  small('code', 'heckler here. use git.', 'HECKLER Alarm', 'hesRight dono'),
  small('code', 'chat calls me a heckler. I prefer consultant.', 'HECKLER', 'LOL'),
  small('code', 'how many prompts does it take to change a lightbulb? nine. it is still dark.', 'LOL', 'Aware'),
  small('code', 'my mom thinks this is a coding class', 'LOL', 'it is'),
  small('code', 'what is a git and can I eat it', 'LOL', 'Nerd'),
  small('code', 'claude is on break. I can see him.', 'CAUGHT', 'LOL'),
  // About the code, where chat's own "PUT THE GACHA UP" is asked: on a gacha stream it is never said (LINE_NEEDS).
  small('code', 'put the gacha back up, I am begging', 'hesRight dono', 'GAMBA'),
  small('code', 'ask claude if he likes me', 'ask him', 'he does not'),
  small('code', 'say please to it once. see what happens', 'manners', 'it wont help'),
  small('code', 'i am a real developer and i am taking notes. bad ones', 'dev dono OMEGALUL', 'Nerd'),
  small('code', 'is the green text the good text', 'yes', 'nobody knows'),
  small('code', 'whats a terminal', 'nobody tell him', 'LOL', 'airport'),
  small('code', 'i typed the same thing into mine and it made a calculator', 'W calculator', 'LOL'),
  small('code', 'it says thinking. is it allowed to do that', 'MONKA', 'LOL'),
  small('code', 'make the letters bigger im on my phone', 'hesRight dono', 'buy glasses'),
  small('gacha', 'one more spin. trust me.', 'GAMBA', 'trust'),
  small('gacha', 'this is my lunch money. spin.', 'GAMBA', 'Aware'),
  small('gacha', 'middle. MIDDLE. go to the MIDDLE.', 'MIDDLE', 'he is trying'),
  small('gacha', 'i paid for this ball so its my ball. go sharon', 'GO SHARON', 'sharon no'),
  small('gacha', 'the third peg from the left is a liar', 'hesRight dono', 'LOL'),
  small('gacha', 'put my ${amount} on grey', 'LOL', 'smart'),
  small('gacha', 'my therapist said find a hobby. is this a hobby', 'yes', 'no'),
  small('gacha', 'i bet my brother the dishes on this one', 'DISHES', 'GAMBA'),
  small('gacha', 'i do the dishes now', 'o7 dishes', 'LMAO'),
  small('gacha', 'left side. i have a feeling', 'LEFT', 'hesRight dono'),
  small('gacha', 'the pink one looked at me', 'HUH', 'LOL'),
  small('deadwatch', 'behind you', 'hesRight', 'LOL'),
  small('deadwatch', 'reload. you have one bullet.', 'LOL', 'he never reloads'),
  small('deadwatch', 'can the zombies have a turn', 'LOL', 'let them play'),
  small('deadwatch', 'i am the zombie on the left. go easy', 'HI ZOMBIE', 'LOL'),
  small('deadwatch', 'when does the tram come', 'never', 'it is there'),
  small('deadwatch', 'turn around. im serious this time', 'TURN AROUND', 'LOL'),
  small('deadwatch', 'one of them has my jacket', 'GET THE JACKET', 'LOL'),
  small('deadwatch', 'you missed one', 'where', 'behind him'),
  small('deadwatch', 'can you pet them', 'NO', 'let him try'),
  small('game', 'grandma deserves a seatbelt', 'hesRight dono', 'LOL'),
  small('game', 'the dog should drive', 'hesRight dono', 'W dog'),
  small('game', 'the mouse needs a name. i vote Dennis', 'DENNIS', 'thats a Dennis'),
  small('game', 'has the mouse eaten today', 'feed him', 'he is standing on food'),
  small('game', 'is there a level where i am the cheese', 'LOL', 'HUH'),
  small('game', 'where does the green thing come from', 'nobody asks that', 'lore'),
  small('game', 'i would like to speak to whoever made this. oh wait', 'LOL', 'thats him'),
  small('game', 'are we there yet', 'no', 'LOL'),
  small('game', 'honk', 'HONK', 'honk'),
  small('game', 'what kind of cheese. important', 'swiss', 'its cheddar', 'FIGHT'),
  small('game', 'does the mouse have a mom', 'sadE', 'DOES HE'),
  small('game', 'let go of the keys. see what happens', 'he dies', 'DO IT'),
  medium('any', 'my boss thinks I am working. I am watching you work. same thing.', 'LOL', 'its true'),
  medium('any', 'happy birthday to me. nobody else has said it yet', 'HAPPY BIRTHDAY', '{chemote}L'),
  medium('any', 'i sold my old phone for this message. it was a good phone. hello', 'o7 phone', 'LOL'),
  medium('any', 'my husband is asleep next to me. say something loud', 'YELL', 'LOL'),
  medium('any', '${amount} to say the name of my cat. his name is Mr Business', 'MR BUSINESS', 'W cat'),
  medium('any', 'i bet on you in a race once. it was a horse. same name. it lost', 'LOL', 'SAJ'),
  medium('any', 'can you tell my landlord the check is coming', 'its not coming', 'LOL'),
  medium('any', 'i drive a bus. forty people are listening to you right now', 'HI BUS', 'say hi to the bus'),
  medium('any', 'im the guy from the bus. its true. help', 'LOL', 'HI BUS'),
  medium('any', 'please settle this. is cereal a soup', 'yes', 'NO'),
  medium('any', 'wrong stream. sorry. keep it', 'LMAO', 'W'),
  medium('any', 'its my last day at work. this is the bosses computer', 'LEGEND', 'o7'),
  medium('any', 'my class is watching this. say something educational', 'oh no', 'HI CLASS'),
  medium('any', 'we are the class. we wrote down oh no', 'LOL', 'A plus'),
  medium('any', 'i lost a bet. i have to say i like your hair', 'LOL', 'what was the bet'),
  medium('any', 'say my name like you are disappointed in me', 'DO IT', 'he always sounds like that'),
  medium('any', 'stand up and stretch. this is from all of us', 'STAND UP', 'he wont'),
  medium('any', 'i had two coffees and now you have ${amount}', 'LOL', 'have a third'),
  medium('any', 'im on a train and i have no headphones. everybody says hi', 'HI TRAIN', 'LOL'),
  medium('any', 'i was told there would be a band', 'BAND', 'LOL'),
  medium('any', 'is that a real plant', 'what plant', 'LOL'),
  medium('any', 'i do nails. nobody asked. show us your nails', 'SHOW THE NAILS', 'LOL'),
  medium('any', 'my roommate also watches this. he is in the next room. hi Pete', 'HI PETE', 'just talk to him'),
  medium('any', 'its pete. tell him to do the dishes', 'PETE', 'LMAO', 'DO THE DISHES'),
  medium('any', 'driving a tractor right now. big field. good signal', 'W tractor', 'HI TRACTOR', 'eyes on the field'),
  medium('any', 'can you be quiet for one second i want to hear my microwave', 'LOL', 'shhh'),
  medium('any', 'my therapist asked who you are', 'what did u say', 'LMAO'),
  medium('any', 'its raining here. thats all', 'cozy', 'raining here too', 'W rain'),
  medium('code', 'senior dev here. you are doing everything wrong. please never stop.', 'Nerd', 'hesRight dono'),
  medium('code', 'chat is wrong. the code is the content.', 'sez u', 'NAHH'),
  medium('code', 'promote Claude', 'hesRight dono', 'W Claude'),
  medium('code', 'I showed this to my whole team. we have a meeting about it now', 'LOL', 'hi team'),
  medium('code', 'this is from the team. please stop', 'LOL', 'dev dono OMEGALUL'),
  medium('code', 'can claude do my taxes when you are done', 'ME NEXT', 'he would'),
  medium('code', 'he types like he is angry at the desk', 'he is', 'LOL'),
  medium('code', 'is there an undo for the whole thing', 'no', 'there is not'),
  medium('code', 'i put this on the big screen at work. nobody has said anything', 'HI WORK', 'LOL'),
  medium('code', 'i did what you did and now my printer is on', 'LMAO', 'W printer'),
  medium('code', 'read one line out loud. any line. i want to know what it sounds like', 'READ IT', 'in the voice'),
  medium('money', 'turn off fast mode. love, your accountant', 'hesRight dono', 'Aware'),
  medium('money', 'please spend this on something normal', 'he wont', 'LOL'),
  medium('money', 'are you saving any of this', 'LMAO', 'no'),
  medium('gacha', 'I watched you miss three legendaries in a row and I needed to be part of it', 'LOL', 'Aware'),
  medium('gacha', 'this ${amount} is one ball. make it count. no pressure Sharon', 'SHARON', 'GAMBA'),
  medium('gacha', 'my uncle fixes these machines. he says run', 'RIGGED', 'LOL'),
  medium('gacha', 'if this one lands in the middle i will call my dad', 'call him anyway', 'W dad'),
  medium('gacha', 'stop while you are ahead. wait. are you ahead', 'LMAO', 'no'),
  medium('gacha', 'count the pegs. i got a different number', 'RIGGED', 'Nerd'),
  medium('gacha', 'i work in a real casino. this is worse', 'LOL', 'Aware'),
  medium('deadwatch', 'i was in your team once. you never healed me', 'LOL', 'he still wont'),
  medium('deadwatch', '${amount} says you cant do the next round without missing', 'EZ money', 'he will miss'),
  medium('deadwatch', 'my kid hides behind the couch when the tall one comes. more please', 'W kid', 'LOL'),
  medium('deadwatch', 'i have one of those at home. he is 15', 'LMAO', 'W dad'),
  medium('deadwatch', 'the tall one is my favorite. please dont', 'too late', 'W tall one'),
  medium('deadwatch', 'my wrist still clicks from this game', 'OG', 'me too'),
  medium('game', 'name a car after my cat. her name is Mochi.', 'W Mochi', 'mhm'),
  medium('game', 'I work in QA. I see the wheels. I feel the wheels. fix the wheels.', 'QA dono', 'LOL'),
  medium('game', 'add a jump ramp. thats the whole dono', 'hesRight dono', 'mhm'),
  medium('game', 'I was here when the wheels came off. never forget.', 'o7', 'never forget'),
  medium('game', 'the mouse looks like my brother in law. he also falls off things', 'LOL', 'W brother in law'),
  medium('game', 'can my cheese shop be in the game. its called the cheese shop', 'W shop', 'free ad'),
  medium('game', 'i got sick watching the hill. good game', 'LOL', 'review of the year'),
  medium('game', 'my kids are screaming at the tv. thank you i think', 'HI KIDS', 'W kids'),
  medium('game', 'fix the road. i pay taxes', 'hesRight dono', 'LOL'),
  medium('game', 'he needs a smaller helmet or a bigger head', 'hesRight dono', 'LOL'),
  medium('game', 'the mouse has the same face as my old boss', 'LOL', 'W boss'),
  big('any', 'I sold the couch for this. I watch you standing up now.', 'W', 'Aware'),
  big('any', 'say hi to my wife. she is right here. she has questions about this donation.', 'hi wife', 'LOL'),
  big('any', 'this was for the dentist. scream for both of us.', 'LOL', 'NAHH'),
  big('any', 'i am the wife. we are going to talk about this later', 'LMAO', 'o7 husband'),
  big('any', 'i was saving for a bike. i can walk', 'NAHH', 'W legs'),
  big('any', 'this is not my card', 'LMAO', 'HUH'),
  big('any', 'i won this at bingo and i am 71 and i can do what i want', 'W GRANDMA', 'BINGO'),
  big('any', 'look directly at the camera and say sorry Linda. she knows', 'SORRY LINDA', 'who is linda'),
  big('any', 'i am linda. it is not enough', 'LMAO', 'DOUBLE IT'),
  big('any', 'i fix elevators. thats one elevator', 'W elevator guy', 'LOL'),
  big('any', 'my dad said get a job or pay rent. this is the rent', 'NAHH', 'pay ur rent'),
  big('any', 'this is from the whole night shift. there are two of us', 'W night shift', 'LOL'),
  big('any', 'im the other one from the night shift. he did not ask me', 'LMAO', 'FIGHT'),
  big('any', 'i wanted to know what being rich feels like. it feels bad', 'Aware', 'LOL'),
  big('any', 'say anything. im putting it on a shirt', 'SHIRT', 'choose wisely'),
  big('any', 'keep it. dont ask where its from', 'MONKA', 'HUH'),
  big('any', 'i drove a taxi all night for this. spend it on something dumb', 'he will', 'W taxi'),
  big('any', 'sing happy birthday to nobody', 'SING', 'happy birthday nobody'),
  big('any', 'this was going to be new tires', 'NAHH', 'drive safe', 'o7 tires'),
  big('any', 'i cut hair. come by. please come by', 'LMAO', 'hesRight dono'),
  big('any', 'my wife picked the amount. i picked the name', 'W wife', 'LOL'),
  big('any', 'i found this in an old coat', 'W coat', 'check the other coat'),
  big('any', 'it was not my coat', 'LMAO', 'NAHH', 'MONKA'),
  big('code', 'for the tokens. send Claude to war.', 'OOOO', 'LETHIMCOOK'),
  big('code', 'buy Claude a pizza. he earned it.', 'LOL', 'W'),
  big('code', 'my bootcamp cost more than this and taught me less', 'dev dono OMEGALUL', 'Aware'),
  big('code', 'use this for one more prompt. a nice one. say thank you in it', 'manners', 'he wont'),
  big('code', 'let it make one thing just for itself', 'W Claude', 'let him'),
  big('code', 'i pay double if it breaks', 'it will', 'LOL'),
  big('code', 'i taught math for 20 years. i understand none of this', 'W teacher', 'same'),
  big('money', 'this covers about one second of Fast. use it well.', 'Aware', 'LOL'),
  big('money', 'somebody told me to give to charity. here', 'LMAO', 'close enough'),
  big('gacha', 'big bet. one ball. I want to see it.', 'GAMBA', 'MONKA'),
  big('gacha', 'whatever this wins you we split it. deal? deal.', 'DEAL', 'LOL'),
  big('gacha', 'i have never gambled. you do it for me. i will close my eyes', 'GAMBA', 'open ur eyes'),
  big('gacha', 'not on this ball. on the one after the next one', 'which one', 'LOL'),
  big('gacha', 'my horoscope said money is coming. send it back', 'DEAL', 'LOL'),
  big('deadwatch', 'i will pay you this much to let the slow one live', 'let him live', 'LOL'),
  big('deadwatch', 'this is ammunition. do not spend it on cheese', 'hesRight dono', 'BOOM'),
  big('deadwatch', 'one round with your eyes closed. i will know', 'DO IT', 'how'),
  big('game', 'I own a pizza shop. this is from the shop. make the car deliver pizza.', 'W pizza', 'DLC'),
  big('game', 'put me in the game. i can be a bush', 'BUSH GUY', 'W bush'),
  big('game', 'get the mouse a better helmet. here. please.', '{chemote}L', 'protect him'),
  big('game', 'i sell cheese. this is bad for business. more please', 'W cheese guy', 'LOL'),
  big('game', 'bring back the wagon. i am not over the wagon', 'o7 wagon', 'W wagon'),
  big('game', 'my doctor says i need a hobby. can i test it', 'let him test it', 'W doctor'),
  huge('any', 'my grandfather left me this. he would have hated it. thank you', 'NAHH', 'o7 grandpa'),
  huge('any', 'i cant take it with me', 'where are u going', 'NAHH'),
  huge('any', 'this is the wedding money. there is no wedding. play on', 'NAHHHH', 'W', 'o7'),
  huge('any', 'I have a boat and nobody to talk to', 'can we see the boat', 'BOAT'),
  huge('any', 'please say my company name on stream. it is called Greg', 'GREG', 'GREG INC'),
  huge('any', 'no message. i just wanted to see the box', 'big box', 'LOL'),
  huge('any', 'this was going to be a boat.', 'o7 boat', 'LOL'),
  huge('any', 'I meant five dollars. how do I undo this', 'NAHH', 'LOL'),
  huge('any', 'this is his dad. he is grounded. I am staying.', 'W dad', 'LOL'),
  huge('any', 'my dog watches this. he picked the amount.', 'W dog', 'LOL'),
  huge('any', 'beep beep. I just wanted to hear it say beep beep.', 'beep beep', 'LOL'),
  huge('any', 'i sold a cow', 'COW', 'o7 cow'),
  huge('any', 'she was a good cow', 'sadE', 'o7 cow'),
  huge('any', 'dont tell my brother how much this was', '${amount} btw', 'HI BROTHER'),
  huge('any', 'i thought this was a charity', 'NAHH', 'it is now'),
  huge('any', 'take tomorrow off. im serious. im your boss now', 'W boss', 'LOL'),
  huge('any', 'i own a car wash. wash your car. thats all', 'he has no car', 'W car wash'),
  huge('any', 'there. now we are friends', 'NAHH', 'LOL', 'can i be friends too'),
  huge('any', 'my kids will ask where this went. i will show them this clip', 'HI KIDS', 'o7 college'),
  huge('any', 'we sold the house. this is the garage', 'W garage', 'LOL', 'NAHH'),
  huge('code', 'for Claude. do not let him stop.', 'OOOO', 'BAND'),
  huge('code', 'this is for Claude. not for you. I will know.', 'CAUGHT', 'LOL'),
  huge('code', 'buy Claude a chair. he has been standing all day.', 'W chair', 'LOL'),
  huge('code', 'my boss banned Claude. this is from my boss.', 'CAUGHT', 'LOL'),
  huge('code', 'ask Claude if he is okay. do not say who sent it.', 'sadE', 'W Claude'),
  huge('code', 'for whoever has to read this code in ten years.', 'o7', 'Aware'),
  huge('code', 'I run a game studio. we are scared. please stop.', 'LOL', 'NAHH'),
  huge('code', 'I run the other game studio. keep going', 'LOL', 'FIGHT'),
  huge('code', 'i wrote code for thirty years. im going outside', 'o7', 'W'),
  huge('gacha', 'jackpot or bust. no pressure.', 'MONKA', 'GAMBA'),
  huge('gacha', 'one of those balls is named Steve. bring him home.', 'STEVE', 'o7 Steve'),
  huge('gacha', 'my accountant is watching. hi Steven. it is going on a ball, Steven', 'STEVEN', 'o7 steven'),
  huge('gacha', 'i was up. i was up so much', 'Aware', 'o7'),
  huge('deadwatch', 'win this one for my dog. he is watching. he is not blinking', 'W dog', 'WIN IT'),
  huge('deadwatch', 'zombie here. please aim lower. the hat is new.', 'LOL', 'NOT THE HAT'),
  huge('deadwatch', 'from everyone at the retirement home. Dot, your bingo chair is still free.', 'DOT DOT DOT', 'W bingo'),
  huge('deadwatch', 'i waited all year for this. no pressure', 'NO PRESSURE', 'OOOO'),
  huge('game', 'ship the game. that is the whole message. ship it.', 'SHIP IT', 'NAHH'),
  huge('game', 'this is a preorder. I do not know for what.', 'LOL', 'he paid full price'),
  huge('game', 'I bought a real game yesterday. it works. so boring.', 'hesRight dono', 'LOL'),
  huge('game', 'my son is 7 and the mouse is his best friend. do not let it fall', 'NO PRESSURE', 'MONKA'),
  huge('game', 'i will buy ten if there is a hat for the cheese', 'HAT DLC', 'W hat'),
  huge('game', 'i will name my next child after whoever gets to the top', 'NO PRESSURE', 'cheese is a nice name'),
  huge('gacha', 'put all of it on the ugly one', 'which one', 'they are all ugly'),
  huge('gacha', 'this is the rent and the rent after that', 'MONKA', 'both rents'),
  huge('gacha', 'drop it and do not look. tell me later', 'dont look', 'tell him never'),
  huge('gacha', 'my wife thinks this is a heater', 'LMAO', 'its cold in there'),
  huge('gacha', 'if it hits i quit. if it does not hit i also quit', 'LOL', 'W either way'),
  huge('gacha', 'i dreamed of this ball. it had my face', 'HUH', 'LOL'),
  huge('gacha', 'one ball for every year of my marriage. there are four', 'FOUR', 'W wife'),
  huge('gacha', 'spin it like you owe me money. because now you do', 'NAHH', 'LOL'),
  huge('gacha', 'i sold the good car. i kept the bad one. spin', 'NAHH', 'W bad car'),
  big('gacha', 'my lucky number is grey', 'LOL', 'easy win'),
  big('gacha', 'drop one for my late hamster. he also went left', 'o7 hamster', 'LEFT'),
  big('gacha', 'the middle owes me an apology', 'hesRight dono', 'SAY SORRY'),
  big('gacha', 'i put my good shoes on for this', 'W shoes', 'LOL'),
  big('gacha', 'i told my boss im at a funeral. do not win too loud', 'LMAO', 'shhh'),
  big('gacha', 'my daughter picks. she says the round one', 'W daughter', 'all of them'),
  big('gacha', 'please win. i already bought the grill', 'NAHH', 'W grill'),
  big('game', 'my office had a meeting about this game. it was the good kind of meeting', 'W office', 'there is no good kind'),
  big('game', 'there is a wheel in my kitchen. i think it is yours', 'KEEP IT', 'LOL'),
  big('game', 'i got to the end and then my cat sat on escape', 'W cat', 'NAHH'),
  big('game', 'i drive a bus. i take the corners like you now. they asked me to stop', 'LMAO', 'W bus'),
  big('game', 'my neighbor plays it through my window', 'HI NEIGHBOR', 'LOL'),
  big('game', 'this is for the physics. buy some', 'hesRight dono', 'LMAO'),
  big('game', 'my grandson says i am in it. i am the tree', 'W tree', 'W grandson'),
  big('game', 'a man in my building made a game too. his has doors', 'NAHH', 'DOORS'),
  big('game', 'i showed it to my class. they want the old teacher back', 'LMAO', 'W teacher'),
  huge('game', 'bury me with a copy', 'o7', 'NAHH'),
  huge('game', 'we have it on at the fire station. please do not tell anyone', 'we heard nothing', 'W firemen'),
  huge('game', 'my lawyer says i may call it a game', 'W lawyer', 'LOL'),
  huge('game', 'this cost more than my first car and it drives the same', 'LMAO', 'hesRight dono'),
  huge('game', 'make it harder. no. easier. this is for the trouble', 'LOL', 'FIGHT'),
  huge('game', 'we make fridges. can it run on a fridge', 'FRIDGE', 'HUH'),
  huge('game', 'somebody at work said it is bad. he works somewhere else now', 'MONKA', 'LOL'),
  huge('game', 'my husband cried at the title. he does not know what the game is', 'W husband', 'LOL'),
  huge('any', 'my wife said horse or stream. so. no horse', 'NAHH', 'HORSE'),
  huge('any', 'the horse would have been cheaper', 'LMAO', 'o7 horse'),
  huge('any', 'this is from all of us at the airport. your plane is not today. we checked', 'HUH', 'LOL'),
  huge('any', 'i won a prize with a pumpkin. this is the pumpkin money', 'W pumpkin', 'how big'),
  huge('any', 'i have no internet. somebody reads this to me over a fence', 'HI FENCE', 'W neighbor'),
  huge('any', 'please wear this as a hat', 'LOL', 'money hat'),
  huge('any', 'my mother in law wanted a roof. she has an umbrella', 'NAHH', 'LMAO'),
  huge('any', 'for the chair. tell the chair it was me', 'W chair', 'the chair knows'),
  huge('any', 'i have been clapping since noon. my hands hurt. take this instead', 'W hands', 'LOL'),
  huge('any', 'we voted at home. you won against a kitchen', 'W family', 'o7 kitchen'),
  huge('any', 'one zero too many. i stand by it', 'W zero', 'NAHH'),
  huge('any', 'i only listen. is he tall', 'no', 'he is sitting'),
  big('any', 'i was going to get the cat fixed. the cat says thank you', 'LMAO', 'W cat'),
  big('any', 'i am asking her tonight. wish me luck', 'GOOD LUCK', 'NAHH'),
  big('any', 'she said who are you', 'LMAO', 'o7', 'NAHH'),
  big('any', 'my landlord can see this donation', 'MONKA', 'HI LANDLORD'),
  big('any', 'i am the landlord', 'NAHH', 'LMAO'),
  big('any', 'three of us share one phone. this is from the thumb', 'W thumb', 'LOL'),
  big('any', 'please say my name wrong. everybody else does', 'SAY IT WRONG', 'LOL'),
  big('any', 'from your neighbors. we can hear all of it', 'LMAO', 'hesRight dono'),
  big('any', 'i am on a ladder. this is not a good time for me', 'GET DOWN', 'W ladder'),
  big('any', 'i got down. thank you', 'OOOO', 'W'),
  medium('gacha', 'my gran calls it the marble channel', 'W gran', 'LOL'),
  medium('gacha', 'i paint the lines on tennis courts. straight is possible', 'HUH', 'LOL'),
  medium('gacha', 'if it goes left i clean the garage', 'LEFT', 'LOL'),
  medium('gacha', 'the garage is clean', 'W garage', 'NAHH'),
  medium('gacha', 'drop it slower. i want to enjoy this', 'LOL', 'hesRight dono'),
  medium('gacha', 'i have nineteen jars of marbles. i could do this at home', 'do it', 'W jars'),
  medium('gacha', 'tell the smiley i know what he did', 'MONKA', 'HE KNOWS'),
  medium('gacha', 'i had a ball like that as a kid. it also left', 'sadE', 'o7'),
  small('gacha', 'grey is a color too', 'W grey', 'LOL'),
  small('gacha', 'i blew on my screen. it is wet now', 'LMAO', 'blow harder'),
  small('gacha', 'this one is for the peg', 'W peg', 'o7 peg'),
  small('gacha', 'spin it with your elbow', 'ELBOW', 'DO IT'),
  small('gacha', 'i hear that sound with the tv off', 'Aware', 'LOL'),
  small('gacha', 'my cat follows the balls. she is upset', 'W cat', 'LOL'),
  small('game', 'i found a bug. a real one. on my wall', 'LMAO', 'report it'),
  small('game', 'does it run on my calculator', 'yes', 'no'),
  small('game', 'my sister says it looks like soup', 'soup', 'W sister'),
  small('game', 'how many wheels is normal', '4', 'LOL'),
  small('game', 'one ticket for the game please', 'W ticket', 'LOL'),
  small('game', 'do the sound it makes', 'DO IT', 'LOL'),
  small('game', 'is the sky locked', 'HUH', 'nobody asks that'),
  medium('game', 'my dentist plays it while he drills', 'MONKA', 'NAHH'),
  medium('game', 'my class voted. we want a swimming level', 'W class', 'LOL'),
  medium('game', 'i build roundabouts for a living. call me', 'CALL HIM', 'W roundabout'),
  medium('game', 'i bought a second screen and it did not help', 'LOL', 'buy a third'),
  medium('game', 'it runs better when i tilt my head', 'hesRight dono', 'LOL'),
]

/** Chat around money events. */
export const MONEY_CHAT: Readonly<Record<MoneyBeat, readonly string[]>> = {
  sub: [
    '{chemote}L', 'W', 'WW', '{chemote}LL', 'welcome to the jungle', 'new sub OOOO', 'welcome in', 'theres no refund',
    'one of us',
    'another one falls', 'hi new guy', 'sit anywhere', 'snacks are on the left', 'he got one', 'the family grows',
    'so where do i sign',
    'mind the step', 'shoes off please', 'somebody show them the exits', 'there are no exits', 'do u want the tour',
    'this is the chat. that was the tour', 'put them next to me', 'not next to me', 'do they bite', 'hide the good chair', 'they seem nice. for now',
    'nobody be weird', 'quick act normal', 'their first day. be gentle', 'wait till they hear the ads',
  ],
  resub: [
    '{chemote}L', 'OG', 'W', 'respect', '{months} months OOOO', 'veteran', '{months} months of this??',
    'someone check on them', 'they could have left at any time',
    'same time next month', 'thats longer than my last job', 'longer than my marriage', 'he should get a chair',
    'OLD GUARD', 'thats a whole baby', 'employee of the month',
    'they know where the towels are', 'they have a key to the place', 'somebody get them a plaque', 'thats older than my phone',
    'thats older than this chair', 'they raised him', 'give them the window seat', 'they were here before the lights',
    '{months} months and still no parking spot', 'they have seen every haircut', 'they get the good biscuits', 'still here. still weird',
    'i dont keep plants that long',
  ],
  giftSmall: [
    'W gifter', '{chemote}L', 'W', 'thank you king', 'gifted OOOO', 'so generous', 'me next', 'i am {to}. thank you',
  ],
  giftBomb: [
    'WW GIFTER', 'OOOO', 'BAND', '{chemote}L {chemote}L {chemote}L', 'GIFT BOMB', 'i got one', 'who got one',
    '{count} OOOO', 'not me again', 'i got one i dont even like him', 'free money',
  ],
  // With words or without: about the money, and only that.
  donation: [
    'W dono', 'W', '{chemote}L', 'EZ money', 'he paid for that', 'thats a whole pizza', 'thats lunch', 'money well spent',
    'thank you for your service', 'that guy donates every day', 'W parents', 'ok who gave him a card', 'poor guy',
    'he does not need it', 'thats my bus fare', 'another one', 'keep them coming', 'buy a plant', 'thats two sandwiches',
  ],
  // '${amount}' is a dollar sign before the {amount} placeholder, not a template literal.
  bigDonation: [
    'NAHH', 'OOOO', 'WW', 'BAND', '${amount} OOOO', 'BIG DONO', 'he is rich LOL', '${amount}??', 'thats a used car',
    'are u ok financially', 'mom can i have ${amount}', 'give it to ME',
    'who has ${amount}',
    'put it back in ur wallet', 'does he know hes rich already', 'give that man a badge', 'say thank you {ch}',
    'SAY THANK YOU', 'i need to sit down', 'that was somebodys holiday', 'what do u DO for work',
    'his wife is gonna see that', '${amount}. just like that', 'with what job', 'i donated a dollar once',
  ],
  /** Of what somebody wrote, and of the voice that reads it out: only under a message. */
  tts: [
    'LOL',
    'hesRight dono', // verbatim: research/chat.md, log 12-09 00:32:26 ("the most common form")
    'Nerd thanks dono', // verbatim: research/chat.md, log 12-09 02:04:39
    'do what tts said', // verbatim: research/chat.md, log 12-10 05:59:43
    'read it slower', 'the voice makes it better', 'who raised this person', 'i would have just typed it',
    'tts goes hard', 'he read it', 'whoever that is needs a hug', 'he paid to say that', 'i can hear the regret',
    'tts guy is out of breath', 'again but in an accent', 'so true dono', 'i dont get it', 'explain the dono',
    'what a sentence', 'i laughed at that one', 'that one was for me', '${amount} for one sentence',
    'say it again', 'he spelled it right at least', 'i had the same thought', 'and he pressed send',
    'turn off tts Nerd', // verbatim: research/chat.md, log 12-12 00:52:40
    'READ MY DONO Sadeg', // verbatim: research/chat.md, log 12-10 04:26:58
    'WE NEED TTS FASTER', // verbatim: research/chat.md, log 12-12 04:21:05
    'i love this robot voice', 'tts guy is the best streamer here', 'my dog is scared of the tts',
    'who does the voice', 'the robot sounds tired', 'he pronounced it wrong again', 'read the emoji out loud',
    'did the robot just sigh', 'thats going on my fridge', 'the comma cost him ten dollars', 'write shorter', 'write longer',
    'it ran out of breath and it has no lungs', 'that was beautiful', 'that was a grocery list', 'he typed that with his elbows', 'next one in whale',
    'it went up at the end. like a question?', 'dono guy come back i have questions', 'is that a quote', 'its a quote now', 'somebody embroider that',
    'the robot was moved by that', 'the robot was not moved by that', 'tts guy has a day job right', 'he paid and then he left',
    'my mom asked who said that', 'nobody mom. a robot',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// A guest's event as chat sees it (stream.md section 13). Chat stays friendly toward every guest and names none of them
// here, because any guest on the roster may be the one on call: GUEST_EVENT_CHAT at the end names the one who came.

export const GUEST_CHAT: Readonly<Record<GuestBeat, readonly string[]>> = {
  arrive: [
    'WW OVERLORDS', // verbatim: research/chat.md, log 12-13 23:39:53 (x40)
    'Cinema PROMPTVENGERS', // verbatim: research/chat.md, log 12-13 23:38:19
    'OOOO', 'BAND', 'PagMan', 'WW', 'mutiny incoming MONKA', 'free tokens OOOO', 'WE HAVE COMPANY', 'sit up straight',
    'fix ur hair {ch}', 'act normal', 'EVERYBODY ACT NORMAL', 'he looks nervous', 'say something smart',
    'dont say anything smart', 'who invited them', 'offer them a drink', 'is this real',
  ],
  visit: [
    'mhm', 'AURA', 'OOOO', 'hesRight', 'take notes chat', 'class is in session', 'he is actually listening',
    'the guest is so calm LOL', 'chat behave we have a guest', 'he is nodding a lot', 'he understood none of that',
    'write that down', 'ask them about the mouse', 'ask something hard', 'dont embarrass us', 'too late',
    'can they stay for dinner', 'he is on his best behavior', 'who is the student here', 'guest knows things',
    'thats a real person??', 'he said yes like he understood', 'mhm he says. mhm', 'hire them',
    'they work for free today', 'swap chairs', 'the guest should drive', 'hi guest from table 7',
    'is the guest single', 'do they know we can see this',
  ],
  answered: [
    'mhm', 'W', 'hesRight', 'he answered OOOO', 'prompt lord', 'teachers pet LOL', 'good student', 'gold star',
    'ok good answer', 'he knew that??', 'someone told him that',
  ],
  missed: [
    'NAHH', 'Aware', 'answer them buddy', 'HE IGNORED THE GUEST', 'read chat', 'they asked you something', 'rude',
    'HELLO THEY ARE TALKING TO U', 'awkward', 'the guest is waiting',
  ],
  leave: [
    'WW', // the busiest message as the real call ended (research/chat.md, measured: 131 in that minute)
    'o7', 'WW OVERLORDS', '{chemote}L', 'W', 'come back tomorrow', 'class dismissed', 'and hes alone again',
    'did u write anything down', 'he wrote nothing down', 'that was nice', 'back to yelling',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// The start and end of a stream day.

export const SESSION_CHAT: Readonly<Record<SessionBeat, readonly string[]>> = {
  opening: [
    'waga chat', '{chemote}L', 'clauding ITS TIME', 'waga', 'OOOO HE IS HERE', 'hi {ch}', 'first', 'FIRST', 'second',
    'not first', 'LETS GO', 'i was first', 'hi chat', 'he is LIVE', 'im early', 'did it start', 'did i miss anything',
    'my notification was late', 'ran home for this', 'snacks ready', 'is the sound on', 'good evening everyone',
    'finally', 'what are we doing today',
  ],
  closing: [
    'o7', 'gn', 'WW stream', 'peak', '{chemote}L', 'same time tomorrow', 'GOTY tomorrow Clueless', 'nooo',
    '5 more minutes', 'its only midnight', 'i have work in 6 hours', 'worth it', 'gn chat', 'gn table 7',
    'who is staying in chat after', 'me',
    // His day 3 outro, verbatim as quoted in a fan recap (research/chat.md, "Lines others typed out from clips").
    "and remember, don't use your brain. use AI. bye.",
  ],
  deadStream: [
    'o7', 'LOL', 'Aware', 'dead stream', 'chat left', 'and he is gone', 'is anyone still here', 'hello', 'echo',
    'i can hear the chair', 'last one out turn off the light', 'its just us two now',
  ],
}

// ---------------------------------------------------------------------------------------------------------------------
// Silence (build-silence-w3c). (user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?'
// People react to silence. You don't have to be talking all the time but people will start wondering what's going on.
// You'll start losing followers and they'll say stuff in chat."
// What chat says while he says nothing, a step at a time as the silence lasts (each step's time is CHAT.silence), and
// the wave when he talks again. Each step opens with the owner's or the spec's own words for it.

export const SILENCE_CHAT: {
  readonly steps: readonly (readonly string[])[]
  readonly relieved: readonly string[]
  readonly firstWord: readonly string[]
  readonly relief: readonly Pick<Burst, 'tokens' | 'repeat'>[] // waves no cue starts: only the silence ending does
} = {
  steps: [
    // About 20 s: chat notices.
    [
      'are you ok?', 'you ok?', '@{ch} are you ok', 'u good?', '{ch}?', '??', 'Concerned', 'hmm', 'he is thinking',
      'he went quiet', 'did we say something', 'its so quiet', 'is he sad', 'say smth',
      'is it me', 'i can hear my fridge', 'he is loading', 'did his brain lag', 'this is nice actually', 'is this the quiet part', 'somebody cough',
      'hes reading something', 'tell him to breathe', 'are we in trouble', 'is it a staring contest', 'im winning', 'who pressed pause',
      'he is doing maths', 'shhh he almost has it', 'i was enjoying that',
    ],
    // About 30 s: chat checks its own sound first.
    [
      'mic muted?', 'MUTED', 'ur muted', '@{ch} MIC', 'MIC', 'muted?', 'no audio?', 'is it my audio or his',
      'modCheck', 'i restarted my pc for this', 'my speakers are fine i checked', 'unmute', 'his mouth isnt moving',
      'tap the mic',
      'i turned it up to 100 and my cat left', 'i checked my cable its in', 'did he pay the sound bill', 'is it a silent film now', 'subtitles?',
      'the mic is right there', 'we can see the mic. use it', 'is it plugged into the toaster', 'i cleaned my ears for this',
      'my ears are fine my mom checked', 'i can hear the ad next door', 'turn the knob', 'which knob', 'the only knob', 'sir ur microphone',
    ],
    // About 45 s: chat decides he walked off.
    [
      'is he afk', 'AFK?', 'he left', 'bathroom break', 'he went to get food', 'he is just staring', 'Bedge',
      'Wokege', 'he is mad at us', 'who made him mad', 'i think its a photo', 'he fell asleep with his eyes open',
      'did someone die',
      'he is a screensaver', 'somebody water him', 'is he paused or is it my wifi', 'its not ur wifi', 'his soul went to get food',
      'he is doing taxes in his head', 'i think he is counting', 'counting what', 'he saw a bird', 'try turning him off and on',
      'he forgot we are here', 'he is waiting for US to talk', 'is that a cardboard one', 'they swapped him for a cardboard one',
      'who left the streamer on', 'his chair is doing all the work',
    ],
    // A minute and on: chat calls out, and asks again every so often while it lasts.
    [
      'hello??', 'HELLO??', 'HELLO', '{ch}??', '@{ch} HELLO??', 'say something', 'someone check on him',
      'blink twice', 'is he actually ok', 'did he die', 'Aware', 'FASTER', 'who has his number', 'call his mom',
      'im calling the building', 'one word pls', 'a cough. anything', 'i miss his voice', 'i dont miss it',
      'can the chair talk', 'ok ill talk then. hi', 'talk to us',
      'i sent a pigeon', 'the pigeon came back. no answer', 'knock on the screen', 'i will sing if he doesnt talk', 'im singing',
      'please stop singing', 'bark if u can hear us', 'woof', 'move one eyebrow', 'ring ring its me chat', 'is there a doctor in chat',
      'im a dentist does that help', 'tell us about ur lunch', 'any lunch', 'ok a number then. say a number', 'four', 'he was going to say four',
      'the plant talks more', 'my grandma says hello and she never says hello', 'say banana', 'nobody has ever not said banana', 'im counting to ten',
      'ten',
    ],
  ],
  relieved: [
    'OOOO', 'HE LIVES', 'he speaks', 'there he is', 'we thought u died', 'ok he is fine', 'welcome back', 'IT TALKS',
    'oh thank god', 'never do that again', 'cancel the ambulance', 'he was just thinking',
  ],
  // His first word on day 1, after they had begun to wonder.
  firstWord: ['HE TALKS', 'oh he CAN talk', 'thats what he sounds like', 'the voice??', 'ok so its not a photo', 'i was about to refresh', 'OOOO', 'he said something', 'SOUND WORKS', 'finally'],
  relief: [
    { tokens: ['HE LIVES', 'HE SPEAKS', 'OOOO'], repeat: [1, 1] },
    { tokens: ['OOOO', 'WW'], repeat: [1, 2] },
  ],
}

// What chat types about the size of a ball: pocket change to a channel this big, or a show (audience stakeHeat). (user,
// 2026-12-21) "if you play cheap balls your audience is less interested." {amount} is the bet and {crowd} the viewers.
// `landed` answers a big ball coming down for nothing in front of a big chat.

export const STAKE_CHAT: Readonly<Record<'small' | 'big' | 'landed' | 'saves', readonly string[]>> = {
  small: [
    '${amount}???', '${amount} a ball LOL', '{crowd} people watching a ${amount} bet', 'my grandma bets more',
    'pocket change Aware', 'is this a kids arcade', 'millionaire btw', 'bro is betting his couch money',
    'he is RICH why is he betting ${amount}', 'the donos are bigger than the bets',
    'wake me up when he bets real money', 'wallet check', 'zzz small balls', 'my lunch cost more than that ball',
    'baby bets', 'he is afraid of it', 'a coin. he is throwing coins', 'put a comma in it',
    '${amount}. ok big spender', 'i lost more than that in my car seat',
  ],
  big: [
    'MONKA', '${amount} A BALL', '${amount} PER BALL OOOO', 'thats my rent', 'thats two of my rents',
    'he is dropping my paycheck every second', 'I cant watch', 'I cant look away', 'real stakes finally',
    'his accountant is in chat crying', 'this is why I sub', 'one ball = my car', 'he does not CARE',
    'MONKA the balance', '{crowd} people holding their breath', '${amount}. gone in 3 seconds', 'my palms are sweaty',
    'he didnt even think about it', 'thats a holiday', 'there goes a holiday', 'i work a month for one of those',
  ],
  landed: [
    'NAHH', 'again', 'pain', '${amount} GONE', 'there goes ${amount}', 'NAHH ${amount} FOR THAT',
    'that ball was my rent', '${amount} evaporated LOL', 'he didnt even blink', 'NEXT ONE', 'Aware ${amount}',
    'and it was grey', 'for a GREY', 'give me the next one instead', 'i could have eaten for a year',
    'bye ball', 'a moment of silence for ${amount}', 'moment over. next', 'that was a bike', 'i could have had two dinners and a horse', 'refund?',
    'theres no refund its a ball', 'that ball had one job', 'it had somewhere else to be', 'my savings looked away', 'all that way for a GREY',
    'somebody loved that ball',
  ],
  // Claude Auto-Spin has gone down to a smaller ball, because the money is short.
  saves: [
    'claude said ${amount} is enough', 'cut off by his own robot', 'the clanker has a budget', 'claude hid the big ones',
    'he hired a babysitter', 'claude checked the balance MONKA', 'give him his wallet back', 'parental controls LOL',
    'one adult at that machine and its the robot', 'claude pls. the big ones', 'the robot can count', '${amount}. claude has kids to feed',
    'he got grounded by software', 'the machine looks sad now',
  ],
}

// The guest events as chat names the guest who came (SPEC section 12, build-events-w3c). The guests system posts these
// with {guest} filled with the guest's handle and {GUEST} with it in capitals. GUEST_CHAT above names nobody, because
// any guest on the roster may be the one on call. A line adapted from a real one names its source.

export const GUEST_EVENT_CHAT = {
  // As the meter passes the half and three quarters: someone is about to drop by.
  meter: [
    'vibe coding stream is getting clipped', // stream.md section 13's chat line
    'ur clip is everywhere @{ch}', 'someone tag the labs', '{guest} is watching the stream LOL',
    'generational prompter', // Lauren's own post about his prompting (research/twitter.md section 5), as chat's meme
    'clipped already LOL', '{guest} is in here i saw the name', 'invite {guest}', '{guest} just followed',
    'dont look but {guest} is watching',
  ],
  // The email is in. Accepting it is how the player calls the guest, so chat asks for the call here and not while the
  // meter fills, when there is no one to call yet (verify-busy-w3l-r1).
  invite: [
    'CHECK UR EMAIL', 'OPEN IT', 'is that {guest}???', 'OOOO the email', 'ACCEPT IT', 'NAHH no way, {guest}?',
    'call {guest} CALLIT', // adapted: research/chat.md, log 12-13 23:03:46, "call poteto CALLIT"
    'pick up', 'PICK UP', 'dont leave {guest} waiting', 'let them in',
  ],
  arrive: [
    '{GUEST} IN CHAT OOOO',
    'PagMan Super Overlord {guest}', // adapted: research/chat.md, log 12-13 23:25:39 (x4)
    'LISTEN TO WHATEVER {GUEST} SAYS PagMan', // adapted: research/chat.md, log 12-13 23:24:14
    '{GUEST} MODE INCOMING', // adapted: research/chat.md, log 12-14 00:16:57
    'hi {guest}', 'yo {guest} welcome', '{guest} on stream is crazy', '{guest}!!!', 'who is {guest}', 'google {guest}',
  ],
  leave: [
    'BRING BACK {GUEST} Cinema', // adapted: research/chat.md, log 12-14 03:12:05
    'bye {guest}', 'o7 {guest}', 'come back {guest}', 'he misses {guest} already', '{guest} forgot their jacket',
  ],
} as const

// ---------------------------------------------------------------------------------------------------------------------
// What fifty different people type whatever is on: about themselves, their evening and each other. Beside the lines
// about the stream it is what makes a crowd of them, most of it when the stream is dull (CHAT.anytime).

export const ANYTIME_CHAT: readonly string[] = [
  // their own evening
  'eating cereal rn', 'my pizza just got here', 'brb bathroom', 'back', 'what did i miss', 'im at work shh',
  'watching this in class', 'my boss is behind me', 'its 4am here', 'its snowing here',
  'my cat sat on the keyboard sorry', 'mom says 5 more minutes', 'my dad is watching too say hi', 'hello from poland',
  'hi from brazil', 'greetings from my bathtub', 'im on 3 percent battery', 'my laptop is so loud',
  'my wifi is dying', 'my headphones only work on the left', 'i have a test tomorrow',
  'i failed my driving test today', 'i got the job btw', 'im at the dentist', 'waiting for the bus',
  'bus is here bye', 'missed my stop because of this', 'my roommate wants to know who is yelling',
  'my neighbors can hear this', 'grandpa asked if this is the news', 'i dropped my phone on my face', 'soup is ready',
  'im 12', 'we know', 'my toast burned', 'im folding laundry to this', 'im supposed to be asleep',
  'my sister took the good monitor', 'its my birthday', 'i made tea and forgot it', 'my ramen is still too hot',
  'ow. too hot', 'im hiding from my kids', 'my shift starts in 10', 'called in sick for this',
  'i have been here since noon and im not proud', 'my chair just broke', 'on my phone under the table',
  'they noticed the phone', 'watching this at a wedding', 'its a nice wedding', 'my dog is barking at him',
  'he sneezed and my dog left', 'took a nap woke up hes still here', 'new keyboard who dis',
  'i can smell my neighbors dinner', 'im in the car (not driving)', 'my train has no signal in 3', 'ok train is back',
  'my plant died today', 'o7 plant', 'sorry about the plant', 'im 43 is that old',
  'on hold with my bank. watching this', 'the bank picked up brb',
  // the stream, but never which game
  'is it lagging for anyone else', 'its ur internet buddy', 'refresh', 'F5 chat', 'audio is fine for me',
  'who turned the volume up', 'turn it up', 'turn it down', 'how do i make it full screen', 'press f',
  'why did my screen go black', 'u pressed f', '144p squad', 'i only watch with the sound off',
  'im just here for the noise', 'i fall asleep to this', 'this is my tv now', 'who is this guy',
  'is this the guy from the thing', 'is this a rerun', 'its live', 'how old is he', 'old enough', 'is he famous',
  'my brother loves this guy', 'been here since yesterday', 'i remember when this had 200 viewers',
  'the title is yelling at me', 'read the title', 'who writes these titles', 'he needs water', 'drink water {ch}',
  '@{ch} blink', 'nice chair', 'how much is that chair', 'does he have a real job', 'this is his job',
  'how do i get this job', 'step one own a chair', 'is that his real face', 'yes', 'is he a cartoon',
  'hes always been like that', 'what happened to the old intro', 'there was never an intro', 'add an intro',
  'can he see this', 'he cant see this', 'hi {ch}', 'he said hi back in my mind',
  // each other
  'who asked', 'nobody asked', 'mods', 'MODS', 'mods hes doing it again', 'free my guy', 'slow mode pls',
  'chat is too fast', 'i typed something and it was gone',
  'chat is so fast nobody will know i sleep with a nightlight', 'i read that', 'we read that',
  'why is everyone spamming', 'stop spamming', 'STOP SPAMMING', 'first time in chat be nice', 'can someone gift me',
  'no begging', 'im not begging im asking', 'how do i get the faces', 'which one of u said that', 'sorry wrong tab',
  'wrong chat sorry', 'how do i leave', 'nobody leaves', 'whoever said that is right', 'whoever said that go outside',
  'typing with one hand (sandwich)', 'my keyboard has no e so this is hard', 'thats like four e', '*laughing',
  '*their', 'waht', 'cant spell', 'can u all scroll down', 'who else is in bed', 'raise ur hand if ur in bed',
  'my hand is up', 'i agree with that guy', 'which guy', 'the guy', 'ok who farted', 'im telling',
  'anyone here from work', 'dont tell them im here', 'i have to pee but what if something happens', 'go now',
  'NOT NOW', 'someone save my seat', 'seat saved', 'whos on snacks', 'is there a snack break', 'group hug', 'no',
  'fine', 'im muting this guy', 'which one', 'YOU', 'i put chat on my second monitor', 'chat is my first monitor',
  'this chat raised me',
  // useless knowledge
  'did u know otters hold hands', 'a group of owls is a parliament', 'thats not true', 'look it up',
  'i looked it up its true', 'bananas are berries', 'strawberries are not', 'who decided that', 'big banana',
  'the moon is smaller than u think', 'sharks are older than trees', 'nobody asked shark guy', 'i like shark guy',
  'if u hum u cant hold ur nose', 'just tried it', 'I TRIED IT', 'whats 8 times 7', '54', '56', 'close enough',
]

/** What makes sense only once somebody has said the other: the answer, and what it answers. */
export const FOLLOWS: Readonly<Record<string, string>> = {
  'we know': 'im 12',
  us: 'who is he talking to',
  'o7 plant': 'my plant died today',
  'sorry about the plant': 'my plant died today',
  'they noticed the phone': 'on my phone under the table',
  'its a nice wedding': 'watching this at a wedding',
  'ow. too hot': 'my ramen is still too hot',
  'ok train is back': 'my train has no signal in 3',
  'the bank picked up brb': 'on hold with my bank. watching this',
  'its ur internet buddy': 'is it lagging for anyone else',
  'press f': 'how do i make it full screen',
  'u pressed f': 'why did my screen go black',
  'old enough': 'how old is he',
  'its live': 'is this a rerun',
  'this is his job': 'does he have a real job',
  'there was never an intro': 'what happened to the old intro',
  'add an intro': 'there was never an intro',
  'im not begging im asking': 'no begging',
  'no begging': 'can someone gift me',
  'nobody leaves': 'how do i leave',
  'seat saved': 'someone save my seat',
  'which guy': 'i agree with that guy',
  'the guy': 'which guy',
  'my hand is up': 'raise ur hand if ur in bed',
  'nobody asked shark guy': 'sharks are older than trees',
  'i like shark guy': 'nobody asked shark guy',
  'strawberries are not': 'bananas are berries',
  'who decided that': 'strawberries are not',
  'big banana': 'who decided that',
  'I TRIED IT': 'if u hum u cant hold ur nose',
  'just tried it': 'if u hum u cant hold ur nose',
  '54': 'whats 8 times 7',
  '56': '54',
  'close enough': '54',
  'i looked it up its true': 'look it up',
  'look it up': 'a group of owls is a parliament',
  'thats not true': 'did u know otters hold hands',
  'kevin no': 'i named that one kevin',
  'go kevin': 'i named that one kevin',
  'go steve': 'that ones steve',
  'steve is trying his best': 'that ones steve',
  'steve deserves the channel': 'that ones steve',
  'steve won': 'that ones steve',
  'bye steve': 'that ones steve',
  'greg is slacking': 'the ox is called greg',
  'greg is bored': 'the ox is called greg',
  'greg is fine': 'the ox is called greg',
  'greg is chewing': 'the ox is called greg',
  'is greg a cow': 'the ox is called greg',
  'greg has seen things': 'the ox is called greg',
  'swim greg swim': 'the ox is called greg',
  'bye greg': 'the ox is called greg',
  'i miss greg': 'the ox is called greg',
  'greg pulled that wagon': 'the ox is called greg',
  'do it for greg': 'the ox is called greg',
  'who gave him a 3': '10. 10. 10. and a 3',
  'then we live here now': 'what if he never presses it',
  'roof counts': 'on his roof',
  'roof does not count': 'roof counts',
  'its a volvo': 'is the box a truck',
  'who has disk 2': 'insert disk 2',
  'cheddar isnt round': 'its clearly cheddar',
  'a green cube': 'whats at the end',
  'what does the cube do': 'a green cube',
  'a button': 'whats at the top',
  'what does the button do': 'a button',
  'it says PUBLISH': 'what does the button do',
  'hi its marcus': 'my friend dared me to send this. hi Marcus',
  'im the guy from the bus. its true. help': 'i drive a bus. forty people are listening to you right now',
  'this is from the team. please stop': 'I showed this to my whole team. we have a meeting about it now',
  'I run the other game studio. keep going': 'I run a game studio. we are scared. please stop.',
  'i am the wife. we are going to talk about this later': 'say hi to my wife. she is right here. she has questions about this donation.',
  'the rice burned': 'i am cooking rice. remind me in ten minutes',
  'this is the son. he sent it twice': 'im 60 and my son showed me how to send this',
  'im the neighbor. sorry': 'i can hear you through my neighbors wall',
  'i do the dishes now': 'i bet my brother the dishes on this one',
  'we are the class. we wrote down oh no': 'my class is watching this. say something educational',
  'i am linda. it is not enough': 'look directly at the camera and say sorry Linda. she knows',
  'party is over. they left without me': 'im hiding in the bathroom at a party',
  'its pete. tell him to do the dishes': 'my roommate also watches this. he is in the next room. hi Pete',
  'it was not my coat': 'i found this in an old coat',
  'im the other one from the night shift. he did not ask me': 'this is from the whole night shift. there are two of us',
  'she was a good cow': 'i sold a cow',
  'this ${amount} is one ball. make it count. no pressure Sharon': 'i paid for this ball so its my ball. go sharon',
  'the sandwich guy is my husband': 'im the guy with the sandwich',
  'my room is still dirty from last month': 'if you read this i will clean my room',
  'milo is asleep. thank you': 'can you say goodnight to milo. he is 4',
  'i passed the exam': 'i have an exam in 9 hours',
  'im singing': 'i will sing if he doesnt talk',
  'please stop singing': 'im singing',
  woof: 'bark if u can hear us',
  'im a dentist does that help': 'is there a doctor in chat',
  'any lunch': 'tell us about ur lunch',
  four: 'ok a number then. say a number',
  'he was going to say four': 'four',
  'nobody has ever not said banana': 'say banana',
  ten: 'im counting to ten',
  'the pigeon came back. no answer': 'i sent a pigeon',
  'im winning': 'is it a staring contest',
  'i blinked': 'is it a staring contest',
  'which knob': 'turn the knob',
  'the only knob': 'which knob',
  'counting what': 'i think he is counting',
  'its not ur wifi': 'is he paused or is it my wifi',
  'the system is losing': 'the robot has a system',
  'claude does not have a thumb': 'its thumb must hurt',
  'claude has the CARD??': 'he trusts it with the card',
  'it is a job now': 'is this a job',
  'put that on its cv': 'it is a job now',
  'thats the most human thing it does': 'it knows the odds and does it anyway',
  'is he cooking dinner': 'he could be cooking dinner right now',
  'it has no wrist': 'its got the wrist for it',
  'it wrote a report about the bounces': 'claude wrote down every bounce',
  'the report says buy more balls': 'it wrote a report about the bounces',
  'clap. ok': 'somebody clap for the robot',
  'what time does the factory close': 'this is a factory now',
  'bucket guy having a day': 'theres a guy under there with a bucket',
  'dont trust the small ones': 'i trust the small ones',
  'thats the trick': 'do a trick shot',
  'thats not the code': 'left left left right. thats the code',
  'im on page four': 'somebody write down every bounce',
  'i closed my eyes did we win': 'close ur eyes its better',
  'thats a lonely job': 'who polishes the pegs',
  'now i feel bad for the ball': 'put a face on the ball',
  'more pegs probably': 'what is above the pegs',
  'his mom is typing': 'somebody tell his mom',
  'thats every taco': 'that is a lot of tacos',
  'claude has seen it': 'hide it from claude',
  'for best nostril': 'give him an award',
  'the bus is looking at me': 'i made the face too. on the bus',
  'write longer': 'write shorter',
  'its a quote now': 'is that a quote',
  'this is his day job': 'tts guy has a day job right',
  'nobody mom. a robot': 'my mom asked who said that',
  'im squinting': 'almost gold if u squint',
  'dont sell the grape': 'we got a grape',
  'im not {name}': 'we are all {name}',
  'the bus clapped': '{name} told the whole bus',
  'there are no exits': 'somebody show them the exits',
  'this is the chat. that was the tour': 'do u want the tour',
  'not next to me': 'put them next to me',
  'there was no second half': 'i agree with the second half',
  'he came out the other side': 'he got lost in it',
  'i used it at work. im home now': 'im using that at work tomorrow',
  'im the guy in the bath': 'louder for the guy in the bath',
  'NOBODY coded that': 'who coded that',
  'the best ones are accidents': 'that was an accident right',
  'u missed everything': 'what did i miss',
  'thats not physics': 'thats physics',
  'i measured it on my screen. its two': 'a millimeter. ONE',
  'it does not count': 'that counts in my country',
  'he is not allowed to lean on it': 'lean on the left side',
  'moment over. next': 'a moment of silence for ${amount}',
  'theres no refund its a ball': 'refund?',
  'THATS IT': 'thats it?',
  'there is no cup': 'is there a cup',
  'gravity do something': 'im rooting for gravity',
  'no u havent': 'i have seen rounder wheels',
  'use the helmet': 'the helmet has not been used once',
  'its ALL wheelie': 'do a wheelie',
  'go linda': 'the cheese is called linda',
  'the horse would have been cheaper': 'my wife said horse or stream. so. no horse',
  'she said who are you': 'i am asking her tonight. wish me luck',
  'i am the landlord': 'my landlord can see this donation',
  'i got down. thank you': 'i am on a ladder. this is not a good time for me',
  'the garage is clean': 'if it goes left i clean the garage',
}

/** It is midnight and he is not getting off (sim/systems/clock overtime). */
export const OVERTIME_CHAT: readonly string[] = [
  'its tomorrow', 'nobody tell him what time it is', 'the clock said 12 AM three times now', 'he said one more run', 'finish it', 'my mom can hear the band', 'legally this is a new day',
  'i have been asleep since 11', 'dont look at the clock', 'one of us has school', 'the clock gave up', 'he cant hear midnight',
]

/**
 * Small talk between two viewers, each once in six days: what one says, and the answers that follow. {to} is the one who began
 * it; an answer that starts with < is the same one again.
 */
export const EXCHANGES: readonly (readonly string[])[] = [
  ['is this live', '@{to} no its a painting'],
  ['is he winning', '@{to} winning what'],
  ['first time here', 'run', 'welcome @{to}'],
  ['hi im new', 'hi new', '<my name is not new', 'welcome new'],
  ['what game is this', '@{to} read the title', '<it says everything'],
  ['did u know octopus have 3 hearts', '@{to} source?', '<me. im the octopus'],
  ['soup is ready', '@{to} what kind', '<tomato', 'W soup'],
  ['im turning 30 tomorrow', 'o7 @{to}', '@{to} its over'],
  ['can he hear us', '@{to} only if u whisper', '<hello', 'louder'],
  ['mods why was i timed out', '@{to} u know why', '<i do know why'],
  ['who wants to play after this', '@{to} play what', '<anything', 'no'],
  ['my mom just walked in', '@{to} say hi mom', '<she says hi', 'HI MOM'],
  ['is a hotdog a sandwich', 'yes', 'NO', '@{to} mods remove him'],
  ['i lost my keys', '@{to} pocket', '<ok found them'],
  ['anyone else hear that', '@{to} hear what', '<nvm its my fridge'],
  ['i bet 5 bucks he stands up', '@{to} he never stands up', '<easy money'],
  ['type 1 if ur bored', '1', '2', '@{to} no'],
  ['what does o7 mean', '@{to} its a little guy saluting', '<OH', 'o7'],
  ['why is chat yelling', '@{to} WHAT', '<I SAID WHY IS EVERYBODY YELLING'],
  ['good stream today', '@{to} its been 5 minutes', '<good 5 minutes'],
  ['my name is also {ch}', '@{to} no its not', '<no its not'],
  ['whats that sound', '@{to} his chair', '@{to} your chair'],
  ['he looks like my dentist', '@{to} is that good', '<no'],
  ['i can do that', '@{to} do what', '<sit there'],
  ['can we get some music', '@{to} no', '@{to} yes', 'pls no'],
  ['what time is it for him', '@{to} noon every day somehow'],
  ['im going to bed gn', 'gn @{to}', '<ok 5 more minutes'],
  ['who here has a job', '@{to} rude', 'define job'],
  ['is he single', '@{to} hes married to the chair'],
  ['how long do these go', '@{to} till midnight', '<whose midnight'],
  ['i think i went to school with him', '@{to} everyone says that', '<he owes me a pencil'],
  ['my grandma is watching this with me', '@{to} what does she think', '<she thinks hes too thin', 'W grandma'],
  ['ive been typing this message for an ho', '@{to} an ho', 'he ran out of time'],
  ['guys be honest', '@{to} no', '@{to} its bad', '<i didnt ask yet'],
  ['can someone explain', '@{to} no one can'],
  ['dont look behind u', '@{to} theres a wall', '<thats what it wants'],
  ['my cat is staring at the screen', '@{to} whats his name', '<dog', 'W dog'],
  ['im on a train', '@{to} where to', '<i missed my stop'],
  ['i have an exam tomorrow', '@{to} go study', '<this is history'],
  ['who is his favorite viewer', 'me', '@{to} me', '<its me actually'],
  ['my boss just walked by', '@{to} hi boss', 'HI BOSS', '<he sat down'],
  ['i named my fish after this chat', '@{to} all of us?', '<its one fish'],
  ['how do i turn off chat', '@{to} u cant', '<ok hi'],
  ['whats the wifi password', '@{to} whose', '<anyones'],
  ['im doing a handstand rn', '@{to} how are u typing', '<slowly'],
  ['is anyone here a plumber', '@{to} yes why', '<how high should water be'],
  ['i made him a sandwich', '@{to} he cant have that', '<then i made a sandwich'],
  ['what day is it', '@{to} day {day}', '<of what'],
  ['i have the same chair', '@{to} does it squeak', '<only when im in it'],
  ['my dad asked what this guy does for a living', '@{to} what did u say', '<lawyer', 'W lawyer'],
  ['brb doorbell', '@{to} who was it', '<nobody. there was a potato', 'free potato'],
  ['i think im the only real person in here', '@{to} beep', 'beep', 'beep boop'],
  ['whats the opposite of a mouse', '@{to} a cat', '<no its esuom'],
  ['my horoscope said no streams today', '@{to} whats ur sign', '<a stop sign'],
  ['can chat be quiet im studying', '@{to} studying what', '<chat'],
  ['he keeps blinking', '@{to} people do that', '<not like this'],
  ['im eating soup with a fork', '@{to} why', '<the spoons are in the other soups'],
  ['did he just look at me', '@{to} he looked at me', 'no me', 'it was me'],
  ['how tall is he', '@{to} chair', '<how tall is the chair'],
  ['he will never say my name right', '@{to} nobody will', '<my mom does'],
  ['somebody stole my bike', '@{to} what color', '<red', 'i have a red bike now'],
  ['i learned to whistle today', '@{to} prove it', '<fweee', 'W whistle'],
  ['is there a break soon', '@{to} u can just leave', '<we can WHAT'],
  ['my pizza came without cheese', '@{to} thats bread', '<its wet bread'],
  ['i used to live next to him', '@{to} was he loud', '<WHAT'],
  ['my wifi is at one bar', '@{to} how are u watching', '<im guessing most of it'],
  ['who is typing so loud', '@{to} him', '@{to} thats me sorry'],
  ['i forgot what i was going to say', '@{to} something about soup', '<YES'],
  ['does anyone want a kitten', '@{to} how many are there', '<nine. ten. ten'],
  ['my phone is at 2 percent', '@{to} charge it', '<the charger is all the way over there'],
  ['whats a group of streamers called', '@{to} a noise', '<ty'],
  ['who else is at work', 'me', '@{to} me. im a pilot', '<sir'],
  ['i just sat on my glasses', '@{to} can u see', '<who said that'],
  ['im not here', '@{to} ok', '<good'],
  ['how do u spell definitely', '@{to} with an a', '<defiantly'],
  ['can u guys hear my neighbor', '@{to} no', '<lucky'],
  ['my tooth is loose', '@{to} how old are u', '<34'],
  ['say something nice about my dog', '@{to} good dog', 'good dog', '<he says thanks'],
  ['ive never seen snow', '@{to} its cold', '<spoilers'],
  ['what if we all log off at once', '@{to} u first', '<no u'],
  ['im watching this on my fridge', '@{to} why does it have a screen', '<why doesnt yours'],
  ['my wife says hi', '@{to} hi wife', 'hi wife', '<now she wants to know who u all are'],
]

// ---------------------------------------------------------------------------------------------------------------------
// It hears you: what chat answers to the words he said or typed (chat/index.ts heard).

/** A thing he talks about: any of `hears` said aloud or typed (a phrase is said in order), and what viewers answer. */
export interface Heard {
  readonly id: string
  readonly hears: readonly string[]
  readonly says: readonly string[]
  /** Only with a wave of them on the stream. */
  readonly on?: 'deadwatch'
}

/** The first that fits is the one they answer. */
export const HEARD: readonly Heard[] = [
  { id: 'theDead', on: 'deadwatch', hears: [
    'zombie', 'zombies', 'wait', 'excuse me', 'go away', 'get back', 'stay back', 'back off', 'leave me alone', 'eat me', 'bite me', 'brains', 'brain',
    'get wrecked', 'come here', 'not today', 'stop it', 'die', 'you are dead', 'youre dead', 'hungry', 'touch me', 'what do you want', 'please',
  ],
    says: [
      'is he talking to THEM', 'hes negotiating', 'HE IS NEGOTIATING', 'they dont speak english', 'dont talk to them', 'did it work', 'it did not work',
      'the front one is thinking about it', 'that one looked hurt', 'they have families', 'they HAD families', 'ask them what they want',
      'he said it to their face', 'say please', 'be nice they are just hungry', 'hes bullying the dead', 'my grandpa looks like that one',
      'they will remember that', 'one of them unsubscribed', 'he has never met a zombie before',
    ] },
  { id: 'rude', hears: [
    'fuck', 'fucking', 'fucked', 'shit', 'shitty', 'bitch', 'asshole', 'ass', 'damn', 'dick', 'penis', 'cock',
    'pussy', 'boobs', 'sex', 'sexy', 'horny', 'porn', 'cum', 'tits',
  ],
    says: [
      'LANGUAGE', 'my kid is watching', 'HE SAID A WORD', 'swear jar', 'mods get him', 'my mom heard that',
      'he kissed his mother with that mouth', 'bleep', 'BLEEP', 'theres children here', 'im the children',
      'and thats the clip',
    ] },
  { id: 'poop', hears: ['poop', 'pee', 'fart', 'farted', 'butt', 'poopy'],
    says: [
      'LMAOOOO', 'he said it', 'im 40 and i laughed', 'very mature', 'HE SAID THE WORD', 'peak comedy',
      'again say it again', 'my son thinks ur a genius',
    ] },
  { id: 'quiet', hears: ['shut up', 'be quiet', 'stop talking', 'quiet chat'],
    says: [
      'no u', 'NO', 'make us', 'he snapped', 'ok', 'sorry dad', 'yes sir', 'we wont', 'THERE IT IS',
      'louder everyone',
    ] },
  { id: 'hello', hears: [
    'hello', 'hi', 'hey', 'yo', 'sup', 'whats up', 'good morning', 'good evening', 'howdy', 'hola', 'welcome',
    'whats good',
  ],
    says: [
      'HI', 'hi {ch}', 'HE SAID HI', 'hi dad', 'HI HI HI', 'he said hi to me specifically', 'hello yes', 'hey',
      'good evening sir', 'hi from the bus', 'HE SPEAKS', 'hello from poland', 'who is he talking to', 'us',
      'hi im in the kitchen', 'waga', 'yo', 'sup', 'hiiii', 'nice to meet u again',
    ] },
  { id: 'how', hears: [
    'how are you', 'how are u', 'how you doing', 'how is everyone', 'hows everyone', 'how are we', 'hows it going',
    'how was your day',
  ],
    says: [
      'good', 'bad', 'im good thanks for asking', 'nobody ever asks me that', 'tired', 'ive been better',
      'my plant died', 'better now', 'we are fine how are U', 'hungry', 'dont ask', 'employed (sad)',
    ] },
  { id: 'mic', hears: [
    'can you hear me', 'testing', 'mic check', 'is this on', 'is this thing on', 'hear me', 'test test',
  ],
    says: [
      'we hear u', 'loud and clear', 'too loud', 'no', 'WE CAN HEAR U', 'yes. sadly', 'who said that', 'one two',
      'u sound like ur in a bucket', 'we can hear the chair too', '1 2 3', 'perfect',
    ] },
  { id: 'bye', hears: ['bye', 'goodbye', 'good night', 'goodnight', 'gn', 'going to bed', 'gotta go', 'see you', 'cya'],
    says: [
      'NO', 'dont go', 'HES LEAVING', 'o7', 'its so early', '5 more minutes', 'lock the door',
      'he cant leave hes the streamer', 'gn {ch}', 'who will watch us', 'take me with u', 'he says that every time',
    ] },
  { id: 'sorry', hears: ['sorry', 'apologize', 'my bad', 'forgive me', 'my fault'],
    says: [
      'HE SAID SORRY', 'we forgive u', 'no', 'say it louder', 'sorry for what', 'apology accepted',
      'apology not accepted', 'apology video when', 'on camera pls', 'tell that to the last guy', 'ok its fine',
      'write it 100 times',
    ] },
  { id: 'love', hears: ['love you', 'i love', 'love chat', 'love'],
    says: [
      '{chemote}L', 'we love u too', 'aww', 'HE LOVES US', 'say it back chat', 'he said it to me', 'too soon',
      'i have a girlfriend', 'she can hear this', 'marry me', 'ok im crying', 'love u bro', 'dont be weird',
    ] },
  { id: 'hate', hears: ['hate', 'i hate'],
    says: [
      'who', 'strong word', 'same', 'what did it do to u', 'me too whatever it is', 'let it out', 'hes so angry',
      'use ur inside voice', 'tell us how u really feel', 'therapy is cheaper',
    ] },
  { id: 'mom', hears: ['mom', 'mother', 'mommy', 'my mum', 'mum'],
    says: [
      'HI MOM', 'HI HIS MOM', 'W mom', 'call ur mom', 'is she watching', 'my mom says hi', 'shes typing',
      'moms are undefeated', 'does she know what u do', 'she thinks ur a lawyer',
      'mom if ur reading this im at school',
    ] },
  { id: 'dad', hears: ['dad', 'father', 'daddy'],
    says: [
      'hi dad', 'W dad', 'mine went out for milk', 'dad??', 'my dad is watching rn', 'he says turn it down',
      'is he proud', 'dads love this channel', 'my dad has the same mug',
    ] },
  { id: 'family', hears: [
    'grandma', 'grandpa', 'brother', 'sister', 'wife', 'girlfriend', 'boyfriend', 'uncle', 'cousin', 'nana', 'kids',
  ],
    says: [
      'are they in the room with us', 'hi family', 'put them on', 'they watch this??', 'say hi for me',
      'whole family stream', 'mine doesnt know i watch this', 'do they know about the chair',
      'thanksgiving is gonna be weird',
    ] },
  { id: 'sleep', hears: ['sleep', 'tired', 'sleepy', 'nap', 'slept', 'bed', 'exhausted', 'yawn'],
    says: [
      'same', 'go to bed', 'NO SLEEP', 'nap stream', 'sleep on stream i dare u', 'i slept 3 hours',
      'i slept 11 hours and im still tired', 'coffee', 'he said the s word', 'u can sleep when the game is out',
      'now im yawning', 'stop yawning im yawning',
    ] },
  { id: 'drink', hears: ['water', 'coffee', 'beer', 'drink', 'thirsty', 'tea', 'soda', 'juice', 'milk'],
    says: [
      'HYDRATE', 'cheers', 'water check', 'what flavor', 'drinking with u', 'my cup is empty', 'finish it', 'chug',
      'dont spill it on the keyboard', 'he will spill it', 'pinky up', 'i forgot i had tea',
    ] },
  { id: 'food', hears: [
    'food', 'pizza', 'eat', 'eating', 'hungry', 'dinner', 'lunch', 'breakfast', 'burger', 'sandwich', 'snack',
    'snacks', 'tacos', 'pasta', 'chicken',
  ],
    says: [
      'now im hungry', 'order me one', 'what kind', 'im eating rn', 'pineapple yes', 'pineapple NO', 'eat on stream',
      'dont eat on stream', 'share', 'my fridge has one egg', 'cook it', 'who is cooking', 'im literally chewing',
      'send me a plate',
    ] },
  { id: 'joke', hears: ['joke', 'funny', 'laugh', 'knock knock', 'jokes', 'comedy'],
    says: [
      'tell it', 'was that the joke', 'i dont get it', 'explain it', 'HA', 'who is there', 'drumroll',
      'i laughed (i didnt)', 'crickets', 'my uncle tells that one better', 'dont quit ur day job',
      'this is his day job', 'boo', 'ok that got me',
    ] },
  { id: 'music', hears: ['music', 'song', 'sing', 'singing', 'dance', 'dancing', 'karaoke'],
    says: [
      'SING IT', 'dont sing', 'sing', 'never sing again', 'DANCE', 'dancin', 'he wont do it',
      'he cant sing i heard him once', 'turn it up', 'copyright', 'my ears are ready',
      'on the table. dance on the table',
    ] },
  { id: 'birthday', hears: ['birthday', 'bday'],
    says: [
      'HAPPY BIRTHDAY', 'whose', 'mine was last week', 'how old', 'cake', 'happy birthday to me also',
      'he forgot mine', 'is there cake', 'blow out the monitor', 'sing it chat',
    ] },
  { id: 'school', hears: ['school', 'homework', 'exam', 'teacher', 'college', 'class', 'math'],
    says: [
      'dont remind me', 'im IN school rn', 'i have a test tomorrow', 'do my homework', 'stay in school', 'he didnt',
      'my teacher just joined', 'DETENTION', 'did u finish', 'math is a scam', 'i failed that one',
    ] },
  { id: 'job', hears: ['job', 'work', 'boss', 'office', 'working', 'hired', 'fired'],
    says: [
      'whats a job', 'im at mine rn', 'is this not ur job', 'my boss is typing', 'he said the w word', 'hire me',
      'im available', 'do u get weekends', 'work?? here??', 'fire claude', 'dont fire claude',
    ] },
  { id: 'pets', hears: ['dog', 'cat', 'puppy', 'kitten', 'hamster', 'pet', 'pets', 'dogs', 'cats'],
    says: [
      'SHOW IT', 'WHERE', 'what is its name', 'pet it for me', 'bring it on stream', 'my cat says hi',
      'my dog heard that', 'animal reveal', 'is it a good boy', 'mine is asleep on my arm send help', 'cats > dogs',
      'dogs > cats', 'here we go',
    ] },
  { id: 'weather', hears: [
    'weather', 'rain', 'raining', 'snow', 'snowing', 'cold', 'freezing', 'summer', 'winter', 'sunny', 'hot',
  ],
    says: [
      'its raining here', 'its snowing here', 'open a window', 'close the window', 'ive not been outside',
      'what is outside', 'put a sweater on', 'my heater is broken', 'its always dark in there', '40 degrees here',
      'which degrees',
    ] },
  { id: 'gacha', hears: ['gacha', 'gamble', 'gambling', 'gamba', 'spin', 'casino', 'slot machine', 'gamblor'],
    says: [
      'GAMBA', 'GAMBA??', 'HE SAID IT', 'do it', 'DO IT', 'dont do it', 'one ball', 'he cant help it',
      'its calling him', 'the machine heard u', 'my wallet flinched', 'one more never hurt anyone', 'it did tho',
    ] },
  { id: 'deadwatch', hears: ['deadwatch', 'dead watch', 'zombie', 'zombies', 'shooter', 'headshot', 'shoot', 'aim'],
    says: [
      'DEADWATCH??', 'HE SAID DEADWATCH', 'play it', 'the zombies heard that', 'behind you', 'show us the aim',
      'he was a pro u know', 'we know', 'bang', 'headshots only', 'they walk so slow and so do we',
      'old man still got it',
    ] },
  { id: 'cheese', hears: ['mouse', 'cheese', 'cheddar', 'wheel', 'helmet', 'mice'],
    says: [
      'CHEESE', 'THE MOUSE', 'he loves that mouse', 'we love that mouse', 'protect him', 'give him a name', 'cheddar',
      'gouda', 'now im hungry again', 'the helmet is too big', 'dont drop him', 'squeak', 'mouse mentioned',
    ] },
  { id: 'claude', hears: ['claude', 'ai', 'robot', 'robots', 'clanker', 'fable', 'opus', 'codex'],
    says: [
      'clauding', 'he can hear u', 'be nice to him', 'claude heard that', 'say please', 'claude is typing',
      'dont make him mad', 'hes trying his best', 'give him a day off', 'does he like u back', 'JARVIS',
      'he will remember this',
    ] },
  { id: 'code', hears: [
    'code', 'coding', 'program', 'programmer', 'programming', 'vibe code', 'vibe coding', 'prompt', 'prompting',
    'bug', 'bugs', 'terminal', 'compile', 'developer',
  ],
    says: [
      'Nerd', 'big word', 'make no mistakes', 'he knows one word of it', 'my uncle does that', 'use git',
      'he said it like he knows', 'just ask it nicely', 'which one is the code', 'the green stuff', 'HECKLER',
      'dev talk', 'print hello',
    ] },
  { id: 'games', hears: [
    'minecraft', 'fortnite', 'gta', 'valorant', 'overwatch', 'league', 'roblox', 'fifa', 'mario', 'zelda', 'pokemon',
    'chess', 'tetris', 'elden ring', 'skyrim', 'cod', 'csgo', 'counter strike',
  ],
    says: [
      'PLAY IT', 'wrong game', 'my little cousin plays that', 'u would be so bad at that', 'HE SAID THE GAME',
      'cant wait for him to never play it', 'i own it on 3 consoles', 'put that on instead', 'ours has a better plot',
      'not that one', 'old school',
    ] },
  { id: 'publish', hears: ['release', 'publish', 'ship it', 'release date', 'launch', 'finish the game'],
    says: [
      'WHEN', 'HE SAID WHEN', 'soon he says', 'two weeks', 'never', 'mark ur calendar', 'which year', 'we are ready',
      'day one', 'write that down', 'i will believe it when i see it',
    ] },
  { id: 'money', hears: [
    'money', 'rich', 'dollars', 'dollar', 'broke', 'cash', 'bank', 'pay', 'expensive', 'million', 'thousand', 'taxes',
    'rent', 'poor',
  ],
    says: [
      'give me some', 'must be nice', 'i have 4 dollars', 'share', 'how much', 'pay my rent',
      'he found it in the couch', 'spend it', 'SPEND IT', 'dont tell the tax guy', 'im the tax guy',
      'rich people problems', 'send it to me ill hold it',
    ] },
  { id: 'won', hears: ['win', 'won', 'winning', 'jackpot', 'champion', 'lets go'],
    says: [
      'LETS GO', 'W', 'dont jinx it', 'JINXED', 'we won?', 'what did we win', 'i helped', 'ok champ', 'calm down',
      'dont calm down', 'WE', 'he is so loud when hes happy',
    ] },
  { id: 'lost', hears: ['lose', 'lost', 'losing', 'died', 'i died', 'its over'],
    says: [
      'o7', 'its so over', 'skill issue', 'happens', 'to some more than others', 'we saw', 'blame lag', 'uninstall',
      'its fine', 'its not fine', 'walk it off', 'one more try',
    ] },
  { id: 'bored', hears: ['boring', 'bored', 'nothing happening', 'nothing is happening'],
    says: [
      'u said it not us', 'do something then', 'same', 'finally he admits it', 'juggle', 'read us a book',
      'stand on the chair', 'we noticed', 'then press a button', 'dont blame us',
    ] },
  { id: 'help', hears: ['help', 'help me', 'what do i do', 'what should i do', 'i dont know', 'stuck'],
    says: [
      'no', 'go left', 'have u tried turning it off', 'we are the last people to ask', 'ask claude', 'google it',
      'press everything', 'press nothing', 'phone a friend', 'im the friend', 'cry', 'do the thing u did before',
    ] },
  { id: 'subs', hears: ['subscribe', 'subs', 'sub', 'follow', 'prime', 'donate', 'like and subscribe'],
    says: [
      'no', 'im broke', 'already did', 'gift me one', 'do u take coupons', 'i subbed twice by accident',
      'with whose money', 'my mom has prime', 'say pretty please', 'ok i did it',
    ] },
  { id: 'thanks', hears: ['thanks', 'thank you', 'thank', 'appreciate', 'grateful'],
    says: [
      'np', 'ur welcome', 'for what', 'i did nothing', 'he is so polite today', 'no thank U', 'anytime king',
      'tip jar is over there', 'who raised him', 'it was all me',
    ] },
  { id: 'guess', hears: ['guess', 'guess what', 'believe', 'secret', 'story', 'one time'],
    says: [
      'WHAT', 'what', 'tell us', 'story time', 'is this the long one', 'im sitting', 'popcorn', 'go on',
      'he makes these up', 'i already believe it', 'spill',
    ] },
  { id: 'look', hears: ['look at', 'watch this', 'look', 'check this out', 'see this', 'watch'],
    says: [
      'WHERE', 'looking', 'im watching', 'we are looking', 'i blinked', 'i see it', 'i dont see it', 'zoom in',
      'his famous last words', 'ok show me', 'watching with one eye', 'recording',
    ] },
]

/** A question that none of those answers. */
export const ASKED_CHAT: readonly string[] = [
  'yes', 'no', 'YES', 'NO', 'maybe', 'ask claude', '42', '7', 'idk man', 'good question', 'bad question',
  'dont ask us', 'depends', 'who is asking', 'blue', 'left', 'tuesday', 'can u repeat the question',
  'im gonna say yes', 'legally no', 'my dad says yes', 'wrong people to ask', 'thats a no from me', 'why do u ask',
  'pass', 'c', 'its always c', 'google it', 'trick question',
]

/**
 * His oddest word, thrown back at him: {said} as he typed it, {SAID} in capitals. The sim never keeps the word: the line
 * holds a number, and the page fills it from memory (ui/windows/chat/heard.ts).
 */
export const ODD_WORD_CHAT: readonly string[] = [
  '{SAID}??', '{SAID}', 'did he say {said}', '{SAID} LMAO', 'who said {said}', '{said}. ok', 'HE SAID {SAID}',
  'define {said}', 'spell {said}', '{said}?', 'why {said}', 'not the {said}', '{SAID} MENTIONED', '{said} arc',
  'google {said}', 'what about {said}', '{SAID} {SAID} {SAID}', 'my name is {said}', 'free {said}',
  'day 1 of asking about {said}',
]

/** Words too rude to say back to anybody. */
const NEVER = [
  'n[i1]+g', 'f[a4]+g', 'k[iy1]ke', 'tr[a4]nn', 'ret[a4]rd', 'ch[i1]nk', 'sp[i1]c(?:s|k)?$', 'c+u+n+t', 'wh[o0]re',
  'slut', 'r[a4]p[ei]', 'n[a4]z[i1]', 'hitler', 'pedo', 'kys', 'suicid', 'c[o0]ck', 'd[i1]ck', 'pen[i1]s', 'vag[i1]n',
  'puss', 'boob', 't[i1]t(?:s|t)', 'cum', 'jizz', 'porn', 'sex', 'horny', 'orgas', 'masturb', 'dildo', 'anal', 'gays?$',
]
export const NEVER_QUOTED = new RegExp(`^(?:${NEVER.join('|')})`, 'i')

/** And with three letters, one that is not here. */
export const PLAIN_SHORT: readonly string[] =
  `the and for are but not you all any can had her was one our out day get has him his how man men new now old see two way who boy did its
  let put say she too use dad mom mum got yet far few lot off own ago set sit sat ran run why try ask big bad bit cut end eat ate fun god guy
  hey hit hot job kid law lay led lie low mad may met nah nor odd omg lol lmk bro yes yea yep nop wow ugh huh hmm umm uhh erm ooh aah ahh ohh
  hah heh sir mrs miz dis dat wat wut wtf idk idc tbh imo smh btw pls plz thx tho til gon ima ive aint cuz cos via per etc duh meh bye bot aim
  gun die win won war top buy pay add act age air art car cap dev due fan fit fix fly gas gay lit log mic map mod nerd net pop pro raw red rip row sad
  sec six ten sky son sum sun tap tax tip top vip war web wet yall yup aww eww ran saw sew tie tir tom una don won isn hes shes theyre lets im
  ass sex tit cum fag gag poo pee`.split(/\s+/)

/** Ordinary talk: a word of four letters or more that is not here is an odd one. */
export const PLAIN_WORDS: readonly string[] =
  `about above absolutely actual actually after again against agree ahead aint alive almost alone along already alright
  alrighty also always amazing among another answer anybody anymore anyone anything anyway anyways apparently arent
  around asked asking away awesome back backwards badly banger based basically beat became because become been before
  began behind being believe below best better between beyond bigger biggest both bother bottom bought bring broken
  bros brother brought bruh build building built bussin busy call called calling came camera cannot cant care careful
  catch caught certainly chance change changed chat check child children choice choose clean clear clearly clip
  clipped clips close closed come comes coming completely computer control cool correct could couldnt couple course
  crash crazy cringe cuz dang dark days dead deadass deal decide deep definitely didnt different difficult does doesnt
  doing done dont door double doubt down dude dudes during each early easier easy either else emote emotes empty end
  ended ending energy enjoy enough entire especially even evening ever every everybody everyone everything everywhere
  exactly example excited excuse expect explain extra eyes face fact fail failed fair fall falling fans fast faster
  favorite feel feeling feels felt fight figure fill final finally find fine finish finished first five fixed fixing
  floor following forever forget forgot forward found four free friend friends from front full funny game games gave
  gets getting girl give given gives giving goat goated goes going gone gonna good goodness gotta great green group
  guess guys hadnt haha hahaha half hand hands happen happened happening happens happy hard hardly hasnt hate have
  havent having head hear heard heart hearts hell here heres high higher hold holding holy home honest honestly hope
  hopefully horrible hour hours house however huge huh hundred hurry hurt idea imagine important impossible insane
  insanely inside instead interesting into isnt itself ive jump just keep keeps kept keyboard kidding kill killed kind
  kinda knew know knowing knows last late later learn least leave leaves leaving left less lets level life light like
  likely line listen listening literally little live lmao lmfao long longer look looked looking looks loose loud
  louder love loved loves lower luck luckily lucky mad made make makes making mans many matter maybe mean means meant
  message messed might mind mine minute minutes miss missed missing mistake mistakes moment monitor month months more
  morning most move moved moving much must myself name named near nearly need needed needs never next nice night
  nobody none normal normally nothing notice number obviously okay ones only onto open opened order other others
  otherwise ours outside over pause people perfect perfectly person phone pick picked piece place plan play played
  player players playing please plus point points possible pretty probably problem promise proper properly pull push
  question questions quick quickly quit quite random rather reach reaction read reading ready real really reason
  remember reset rest restart ridiculous right rizz roll rolling round running same saved saving saying says scared
  score screen second seconds seem seems seen self send sense serious seriously shall shot should shouldnt show showed
  showing shows side sigma since sister sitting slow slower slowly small smart some somebody somehow someone something
  sometimes somewhere soon sorry sort sound sounds spam spamming speak special spend spent stand standing start
  started starting starts stay staying step still stop stopped straight strange stream streamer streaming streams
  stuff stupid such super supposed sure surely swear switch take taken takes taking talk talking tell telling terrible
  than thank that thats their them then there theres these they theyll theyre thing things think thinking third this
  those though thought three through throw time times tired today together told tomorrow tonight took totally touch
  touching tried tries true trust truth trying turn turned turning twice twitch type typing unbelievable under
  understand unless until upon used using usually very viewer viewers voice wait waited waiting walk wanna want wanted
  wants wasnt wasted watch watched watching week weeks weird well went were werent weve what whatever whats when where
  wheres whether which while whole whos whose wild will wish with within without woah wont word words work worked
  working works world worry worse worst worth would wouldnt write writing wrong yall yeah year years yesterday youll
  your youre yours yourself youtube youve
  although begin besides blew break breaking bunch carried carry case cried draw drawn drew drop drove dug dunno false
  flew forgave fought froze grew held herself hid himself hurried ill large lemme married middle neither nope often
  paid part perhaps rose said sell sent shook short sorta spoke spoken stole stood swore taste themselves threw toward
  towards trouble understood woke wore worried wrote young`
    .split(/\s+/)

// ---------------------------------------------------------------------------------------------------------------------
// Day 1, and what a day opens with.

export const DAY_ONE: {
  readonly unheard: readonly string[]
  readonly sayIt: readonly string[]
  readonly paid: Readonly<Record<string, string>>
  readonly years: Readonly<Record<string, string>>
  readonly deadwatch: readonly string[]
  readonly resubs: readonly string[]
} = {
  /** Until his first word. */
  unheard: [
    'is he buffering', 'say literally anything', 'does he talk', 'can he hear us', 'is his mic on',
    'is this a loading screen', 'hes just looking at us', 'hello?', 'mic?', 'sign language stream', 'mime stream',
    'he is thinking of a first word', 'anything. a noise', 'is he shy', 'maybe its a photo', 'tap the mic',
    'he moved', 'he blinked', 'say hi', 'just say hi', 'one word', 'why is he so quiet', 'my tv does this',
    'did i mute him', 'i unmuted him still nothing', 'blink if u can hear us', 'type something at least',
  ],
  /** The game stands still until he has said a name, and chat has only that on its mind: {NAME} is whose. */
  sayIt: [
    'HUH', 'modCheck', 'PaceMan', 'ResidentSleeper', 'Concerned',
    'SAY IT', 'SAY THE NAME', 'say it {ch}', 'SAY {NAME}', 'just read it out loud', 'its right there',
    'the rainbow one', 'READ THE NAME', '{NAME} {NAME} {NAME}', 'its two words', 'out loud',
    'in capital letters if u have to', 'they are waiting', 'dont mess it up', 'any day now {ch}',
    'WE WANT TO HEAR IT', 'say hi to {name}', 'cmon thats a real person', 'he forgot how to read', 'use the mouth',
    'one word. you can do this', 'sound it out', 'the whole game stopped for this', 'do me next',
    'nobody move. he is about to say it', 'i turned my own tv down for this', 'its on your screen', 'the shiny one. top right', 'any two words. start with those',
    'i said it at home. it was easy', 'his mouth is open. nothing is coming out', 'somebody whisper it to him', 'first half first', 'close enough counts',
    'they picked that name for this', 'he is reading it with his finger', 'my grandma can say it', 'say it wrong we dont care', 'ok now breathe and say it',
  ],
  /** The one who paid, and the one who has been there for years: why it matters to them, and what they say once he has said it. */
  paid: {
    'saved all summer for this': 'WORTH THE WHOLE SUMMER',
    'my birthday money. say it': 'ok now its my birthday',
    'say my name once pls': 'he can keep the money',
  },
  years: {
    '5 years. never missed one': 'FIVE YEARS. FINALLY',
    '61 months. say my name once': 'see u in 61 months',
    '5 years. i have a kid now': 'MY KID HEARD THAT',
  },
  /** Deadwatch, the day nobody knows of anything else. */
  deadwatch: [
    'he was a pro at this btw', 'a pro at what', 'clicking on zombies', 'they paid him for this??',
    'look at that aim', 'oh hes good', 'ok hes GOOD', 'hes warming up', 'this is why i follow him',
    'my cousin showed me this guy', 'is this a new game', 'its an old game', 'its free i have it',
    'im so bad at this one', 'they come in through the walls', 'left window', 'behind the tram',
    'the next ones are faster', 'watch the doors', 'what is a tram', 'a sad bus', 'who are we playing as',
    'nobody knows', 'the hands look old', 'save the shotgun', 'aim for the head', 'he always aims for the head',
    'my dad plays this',
  ],
  resubs: [
    'hi {ch} love the stream', '{months} months lets go', 'say hi to my cat',
    'been here {months} months and i still lurk', 'first message in {months} months. hi', 'love from quebec',
    'my mom pays for this and she doesnt know', 'still here still broke', 'resubbing from the hospital im fine',
    'happy {months} months to me', 'u got me through night shifts', 'nothing to say just wanted the purple box',
    'GAMBA', 'play Deadwatch more', 'my whole family watches', '{months} months. no shoutout. ever. its fine',
    'hi from the back of the bus', 'i was gonna cancel but u did the face', 'this is cheaper than therapy',
    'hello its me again',
  ],
}

/** The game under his hands stands still while he types to them, and everybody sees it: the dead with their hands folded, an empty hall, or the car. */
export const WAITS_CHAT: Readonly<Record<'deadwatch' | 'nobody' | 'car' | 'mouse', readonly string[]>> = {
  deadwatch: [
    'why did they stop', 'THEY STOPPED', 'they are WAITING for him', 'so polite', 'nobody eat him yet', 'hes typing. hands down',
    'is that one holding his own hand', 'they want to know too', 'the one in front looks so interested', 'their mom raised them right',
    'did he put the zombies on hold', 'better manners than chat', 'the tall one is reading along', 'type slower they cant read',
    'this is a meeting now', 'one of them is nodding', 'he has the room', 'they do this at my job', 'imagine getting eaten mid word',
    'even the dead listen to him', 'my cat does that with her head', 'please continue', 'go on', 'go on they are waiting', 'HUH', 'modCheck', 'PaceMan', 'Concerned', 'Cinema',
    'they folded their HANDS', 'shhh', 'let the man finish', 'is it a question. they love questions',
  ],
  // Before a wave and between two.
  nobody: [
    'HES TYPING', 'hes typing', 'who is he talking to', 'us. hes talking to us', 'its EMPTY in there', 'nobody is even there',
    'good time for it', 'now he has time for us', 'he waited until they were gone', 'they can hear the keyboard', 'type quieter',
    'the next ones are waiting outside', 'theyre queueing at the door', 'take ur time {ch}', 'no rush', 'is he writing a book',
    'my mom types like that', 'one finger', 'what is he cooking', 'this better be good', 'the tram has a schedule u know', 'spit it out',
    'HUH', 'modCheck', 'PaceMan', 'Concerned',
  ],
  car: [
    'why did it stop', 'TEXTING AND DRIVING', 'texting and driving', 'officer this one', 'pull over first', 'two hands on the wheel',
    'is it lagging', 'no hes typing', 'HES TYPING', 'this better be good', 'can he not wait', 'somebody take the wheel',
    'use the horn like a normal person', 'eyes on the road', 'thats a ticket', 'my dad drives like this', 'who is he texting', 'HUH', 'modCheck', 'PaceMan', 'MONKA', 'Concerned',
    'us. hes texting us', 'the car is being so patient', 'he stopped the whole game for this', 'go on', 'typing at 80 miles an hour',
  ],
  mouse: [
    'why did it stop', 'HES TYPING', 'the mouse is waiting', 'the mouse wants to know too', 'is it lagging', 'no hes typing',
    'he stopped the whole game for this', 'this better be good', 'the cheese is not even wobbling', 'how is it standing', 'dont breathe',
    'put the phone down {ch}', 'who is he texting', 'us. hes texting us', 'physics can wait', 'go on', 'the mouse is so patient', 'HUH', 'modCheck', 'PaceMan', 'MONKA', 'Concerned',
    'mid roll. he typed mid roll', 'my arms got tired and im only watching',
  ],
}

/** What a day can leave behind for the next morning (chat/index.ts note). */
export type NewsKind =
  | 'left' // chat walked out
  | 'jackpot'
  | 'bigWin'
  | 'victory'
  | 'defeat'
  | 'mouse' // the car games were deleted
  | 'build'
  | 'guest'
  | 'crash'
  | 'oneshot'
  | 'broke'
  | 'fall'
  | 'nothing'

/**
 * The first lines of a day, about the one before. {amount} the win, {n} the metres, {build} the new build, {guest} who
 * was there.
 */
export const MORNING_CHAT: Readonly<Record<NewsKind, readonly string[]>> = {
  left: [
    'ok one more chance', 'we all left yesterday LOL', 'he emptied the room yesterday',
    'i closed my laptop so hard yesterday', 'he streamed to nobody yesterday', 'yesterday never happened',
    'dont do yesterday again', 'did he learn anything from yesterday', 'im back but im watching u',
    'i came back for the chair', 'who else walked out', 'i walked out twice', 'we forgive u (no)',
    'try to keep us this time',
  ],
  jackpot: [
    'is the ${amount} still there', 'did he spend it', 'did u call ur mom', 'RICH GUY IS HERE',
    'my boss doesnt believe me about the ball', 'do the ball thing again', 'he hit the MIDDLE yesterday',
    'i told everyone about the ball', '${amount}. i didnt sleep', 'the ball. yesterday. THE BALL',
    'who else dreamt about pegs',
  ],
  bigWin: [
    'ur still up from yesterday right', 'how much of the ${amount} is left', 'again today?',
    'that ball yesterday tho', 'i bet he lost it all after i went to bed', 'lucky chair', 'gamba first',
  ],
  victory: [
    'DOT TODAY?', 'where is dot', 'i did the dance at work', 'i got written up for the dance', 'bring dot back',
    'dot fan club is here', 'i had the bells in my head all night', 'did dot go home',
  ],
  defeat: [
    'did he get the hat back', 'that song was in my head all night', 'justice for dot', 'we remember the hat',
    'today the hat comes home', 'the zombies are still dancing i bet', 'how is dot',
  ],
  mouse: [
    'is the cheese here', 'CHEESE DAY', 'show the cheese', 'he deleted the car games and i didnt sleep', 'o7 the cars',
    'i told my wife about the cheese', 'she wants to see the cheese', 'is the cheese still there', 'day 1 of cheese',
    'cheese first',
  ],
  build: [
    'is {build} done', 'show {build}', 'did {build} survive the night', 'i want to see {build} again',
    '{build} first pls', 'did claude work overnight', 'he left {build} running i bet',
    'i kept thinking about {build}', 'whats new',
  ],
  guest: [
    'is {guest} coming back', 'where is {guest}', '{guest} was so nice', 'call {guest} again',
    'yesterday was a good one', 'did {guest} write to u', 'who is it today', 'do what {guest} said',
  ],
  crash: [
    'did he fix the computer', 'is that a new laptop', 'does it still work', 'it told him it was his fault LOL',
    'the error message had a point', 'did it apologize', 'is it still red',
  ],
  oneshot: [
    'is the little guy here', 'bring back the gun guy', 'three in a row yesterday', 'do it in one again',
    'i made the little guy my wallpaper', 'same luck today pls',
  ],
  broke: [
    'does he have money today', 'he was broke yesterday LOL', 'did u sell the chair', 'who paid the power bill',
    'good morning brokie', 'back to zero hero', 'did u find any in the couch',
  ],
  fall: [
    'is the mouse ok', '{n} meters. my neck still hurts', 'did the mouse sleep',
    'he fell {n} meters yesterday im still laughing', 'new helmet for the mouse', 'today he stays on',
  ],
  nothing: [
    'same chair as yesterday', 'he slept??', 'did he sleep', 'im early', 'never been this early', 'day {day} already',
    'DAY {day} LETS GO', 'he wore that yesterday', 'i was here yesterday too', 'what did i miss yesterday',
    'nothing really', 'still no game', 'is the game out', 'no', 'did he eat', 'who else came straight from work',
  ],
}

/** The game can be published and is not: chat has one wish left. */
export const SHIP_IT_CHAT: readonly string[] = [
  'PUBLISH', 'SHIP IT', 'GOTY', 'FASTER', 'PaceMan', 'waiting', 'PUBLISH IT', 'press the button', 'ONE BUTTON',
  'its DONE', 'IT IS FINISHED {CH}', 'what are we waiting for', 'he is scared', 'its ok to let go', 'just press it',
  '@{ch} ship it', 'just publish it', 'publish or im out', 'dont add anything', 'NO MORE FEATURES',
  'close the terminal', 'step away from the terminal', 'the mouse is ready', 'the mouse packed his bag',
  'im hovering over download', 'my friends are already in the lobby', 'do we have to come over there',
  'release date is NOW', 'its good enough', 'its better than good enough', 'mom look its almost out',
  'somebody hold his hand', 'close ur eyes and press it', 'on three', '1', '2', 'he didnt press it',
  'i took the day off for this', 'if he opens another game i swear', 'it wont get more finished',
  'my download bar is lonely', 'chat hold hands', 'let people roll cheese', 'the world needs the mouse',
  'do it for greg', 'P. its P. press P', 'its gold. it wants to be pressed', 'its right there {ch}', 'the gold one',
  'his finger is on it', 'he is looking at it', 'dont read it just press it', 'my hands are sweating', 'nobody breathe',
  'i can hear the servers warming up', 'i told my mom its today', 'it has been tested by a professional. you',
  'one letter. thats all we need', 'greg comes when he is done chewing', 'close ur eyes chat its happening',
  'u made this. now give it', 'my thumb is already on download', 'let the mouse go', 'he put the helmet on for this',
  'its one key. u press keys all day', 'my son asked if its out. i said any second', 'who is holding the cake',
  'he is saying goodbye to it', 'they grow up so fast', 'this is the longest button press in history', 'i aged a year',
  'we believe in u. mostly', 'claude would have pressed it', 'should we count for u', 'the drumroll guy is tired',
  'i cleared 4 gigs for this mouse', 'its pointing at the button', 'mice everywhere are watching', 'he blinked first',
  'the button is bigger than his face', 'the first review is already written. five cheeses', 'i told everyone at work',
  'he is polishing the button now', 'what if he never presses it', 'then we live here now', 'press it for the wagon',
]

/** What chat has to say while he puts it on Steam, beat by beat (sim/systems/chat/stage.ts has the times). */
export type LaunchBeat = 'press' | 'upload' | 'hangs' | 'check' | 'greg' | 'spared' | 'plop' | 'sinks' | 'quiet' | 'title' | 'one' | 'mom' | 'rolls' | 'halts' | 'bored' | 'edits' | 'stands' | 'dark'
/**
 * His game comes out. `first` is said at once, one viewer each. {n} is how many have it on their wishlist in the end and {now} how many so far. Between them there are
 * two silences, over the clouds and on the shop's empty page, and in those nobody types.
 */
export const LAUNCH_CHAT: Readonly<Record<LaunchBeat, { readonly first: readonly string[]; readonly lines: readonly string[] }>> = {
  press: {
    first: ['PRESSED', 'IT CLICKED', 'NO WAY BACK NOW'],
    lines: ['OOOO', 'NAHH', 'BAND', 'from zero lines of code', 'no way', 'WAKE UP EVERYBODY', 'my mom owes me ten dollars', 'eyes open and everything', 'what a click'],
  },
  upload: {
    first: ['final FINAL', '97', 'it always stops at 97'],
    lines: ['MONKA', 'what happened to v6', 'nobody touch the router', 'v7. so there are six more', 'dont breathe', 'my uncle is still at 97', 'somebody get off the wifi', 'it does this to everyone'],
  },
  hangs: {
    first: ['still 97', 'one second they said', 'TWO DAYS'],
    lines: ['97', '97.', '97 gang', 'blow on it', 'i was born during this upload', 'who is downloading something', 'dont touch anything', 'MONKA', 'it went up. no it didnt', 'mine is at 96. i am catching up', 'unplug the fridge', '4 minutes is fine', 'nobody breathe'],
  },
  check: {
    first: ['A SLOP CHECK', 'oh no', 'oh no no no'],
    lines: ['NAHH', 'MONKA', 'NOT THE FLAMINGO', 'thats the whole game', 'cube_final_2', 'what did the cone do', 'two flamingos. TWO', '14 THOUSAND', 'they found the ducks', 'not the ducks', 'is the mouse on there',
      'it is counting EVERYTHING', 'sign about signs is a classic', 'my sign is on there', 'that number is going up'],
  },
  greg: { first: ['GREG', 'NOT GREG', 'GREG IS NOT SLOP'], lines: ['NAHH', 'MONKA', 'NOT HIM', 'TAKE THE TICK AWAY', 'he was here FIRST', 'UNTICK HIM', 'he is looking at me'] },
  spared: { first: ['GREG STAYS', 'HE STAYS', 'OK. now the rest'], lines: ['WW', '{chemote}L', 'he didnt even notice', 'PRESS IT', 'take it out', 'goodbye cone', 'TAKE IT OUT'] },
  plop: {
    first: ['plop', 'PLOP', 'plop plop'],
    lines: ['plop', 'OOOO', 'bye cone', 'BYE FLAMINGOS', 'PLOP PLOP PLOP', 'its ALL going', 'keep ONE duck', 'there goes my sign', 'so satisfying', 'do my room next', 'THE WHOLE MOUNTAIN', 'i learned to fall on that cone', 'more', 'o7 cube_final'],
  },
  sinks: { first: ['THE MOUNTAIN', 'it was a cake', 'pfffff'], lines: ['OOOO', 'NAHH', 'who opened the oven', 'my cakes do that', 'IT SANK', 'like my grades'] },
  quiet: { first: ['theres grass under there', 'greg didnt even look up', 'its so quiet'], lines: ['just him and greg', 'chew', 'there was a hill the whole time', 'awkward', 'one of you say something'] },
  title: { first: ['wait', 'WAIT', 'thats the same game??'], lines: ['Cinema', 'GOTY', 'OOOO', 'HUH', 'THAT was under there', 'take my money', 'i can smell the grass', 'it looks real. it looks like a real one', 'RELEASE IT', 'my fridge cant run this'] },
  one: { first: ['ONE', 'somebody has it', 'who was that'], lines: ['OOOO', 'one is not zero', 'it dinged', 'one of us', 'it wasnt me'] },
  mom: { first: ['MOM', 'HI MOM', 'its MOM'], lines: ['{chemote}L', 'WW', 'W MOM', 'she presses W', 'and he goes', 'six minutes. thats a lot for my mom', 'hi mom', 'mom has better reviews than the paper'] },
  rolls: {
    first: ['HERE THEY COME', 'IM WRITING ONE', 'read mine READ MINE'],
    lines: ['OOOO', 'W', 'WW', 'BAND', 'PaceMan', '{now} ALREADY', '{now} AND IT WONT STOP', 'THERE IS AN OX', 'thats MY review', 'i wrote the cat one', 'who is gary', 'hi garys boss', 'gary look behind you', 'the fridge guy made it',
      'my dad just bought two', 'its on my moms computer now', 'he refunded it and came BACK', 'KEEP GOING', 'the reviews are on your FACE', 'move ur head i cant read', 'MOSTLY positive. who are the others', 'why is a vet in there'],
  },
  halts: { first: ['why did it stop', '94', 'IT STOPPED'], lines: ['MONKA', 'NAHH', 'who is still typing', 'somebody is typing', 'one guy', 'WHO', 'nobody move'] },
  bored: { first: ['BORING??', '2114 HOURS', 'WHO IS THIS'], lines: ['NAHH', 'HUH', 'thats 88 days', 'he LIVES in there', 'two thousand hours sir', 'how is he bored', 'when did he have the TIME'] },
  edits: { first: ['IT DOESNT', 'HE EDITED IT', 'THE THUMB'], lines: ['OOOO', 'WW', 'HE TOOK IT BACK', 'IT DOESNT GET BORING'] },
  stands: {
    first: ['OVERWHELMINGLY', 'OVERWHELMINGLY POSITIVE', '{n}'],
    lines: ['OOOO', 'GOTY', 'Cinema', 'SOYSCREAM', 'BAND', 'WW', 'W MOM', '{chemote}L', '{n} WISHLISTS', 'im overwhelmed', 'I WAS HERE', 'this was made by YELLING', 'NUMBER ONE', 'we beat the lawn game', 'greg is a celebrity now', 'it was a CUBE',
      'i told my boss. he already has it', 'one of those is mine', 'THE THUMB IS HUGE'],
  },
  dark: {
    first: ['NOOOO', 'its OFF', 'come back'],
    lines: ['o7', 'GG', '{chemote}L', 'NOOOO', 'see you in there', 'gone to read the reviews', 'bye im going to look at the ox', 'no goodbye', 'earned it', 'ok my turn'],
  },
}

/**
 * The ending of the last game (world/games/bigCheese/end.ts): his hats come flying up and press him down through all the old games, a second of nothing in
 * which nobody types, BOING, he hangs over the island, and everybody throws their hats.
 */
export const END_CHAT: Readonly<Record<'hats' | 'boing' | 'hangs' | 'throws', { readonly first: readonly string[]; readonly lines: readonly string[] }>> = {
  hats: {
    first: ['HE PRESSED IT', 'THE HATS', 'THE HATS CAME BACK FOR HIM'],
    lines: [
      'OOOO', 'NAHH', 'MONKA', 'ANOTHER ONE', 'AND ANOTHER ONE', 'he is going DOWN', 'he is IN the button', 'the mouse is a nail', 'how deep does this go',
      'that was the wagon', 'we are under the car game', 'I CAN SEE THE FLOOR. the first floor', 'his NECK', 'not the big one', 'who is throwing these',
      'this is every game he deleted', 'its layers. like a cake', 'lasagna', 'he is so small now',
    ],
  },
  boing: {
    first: ['BOING', 'BOING BOING'],
    lines: ['BOING', 'OOOO', 'NAHH', 'SOYSCREAM', 'HE FLEW', 'UP', 'UP UP UP', 'WHERE DID HE GO', 'THE WHOLE MOUNTAIN SAID BOING', 'hello moon', 'HE IS A BIRD NOW'],
  },
  hangs: {
    first: ['i can see everything from here', 'look at all of it', 'nobody breathe'],
    lines: [
      'Cinema', 'GOTY', '{chemote}L', 'thats the whole island', 'all of that was in the trash', 'theres GREG', 'hi greg', 'theres the wagon', 'i can see the bathtub',
      'there go the hats', 'somebody frame this', 'im not crying the mouse is', 'it started with a grey floor', 'he yelled all of this into a computer',
    ],
  },
  throws: {
    first: ['HATS OFF', 'I THREW MY HAT', 'HE DID IT'],
    lines: [
      'OOOO', 'GOTY', 'BAND', 'WW', 'W MOUSE', 'SOYSCREAM', 'that was my only hat', 'i dont own a hat i threw a sock', 'whose hat is this', 'grandma threw the handbag',
      'my dad threw his hair', 'give me my hat back', 'WE WIN', 'he beat his own game', 'the ducks gave a ten', 'PRESS PUBLISH', 'NOW PUBLISH IT',
    ],
  },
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

// ---------------------------------------------------------------------------------------------------------------------
// What he says himself: shout-outs, call-outs, and what a big face shouts. Written for the game in his manner
// (research/chat.md, "Speech patterns for the caricature"). None is a quote.

/**
 * The line the Say box offers when the player shouts out a rainbow name. {name} is the handle as chat shows it. With the
 * longest handle (16 letters) each still fits 60 characters.
 */
export const SHOUTOUT_SAY: readonly string[] = [
  'yo {name}, welcome in brother',
  '{name}! appreciate you, love you',
  'shout out {name}, absolute legend',
  'thank you {name}, W chatter',
  'wait, {name}? {name}! what is up',
  '{name}! get in here',
  '{name} is here. everybody act normal',
  'is that {name}? sit down, sit down',
  '{name}! I was just talking about you',
  'somebody give {name} a chair',
  '{name}, how are you still awake',
  '{name}! you are late. I love you',
  'big {name}. huge {name}',
  'okay {name} is here, we can start',
]

/**
 * What xQc calls out while a game has his keys and he presses T (a call-out: three seconds of air). Short enough to read
 * at a glance while playing. Keyed by the game his hands are on.
 */
export const CALLOUT_LINES: Readonly<Record<'roblox' | 'deadwatch' | 'gacha', readonly string[]>> = {
  roblox: [
    'LOOK AT THE CAR CHAT',
    'LOOK AT THE MOUSE CHAT',
    'GO GO GO GO GO',
    'STAY ON THE CHEESE',
    'NO NO NO NO NO',
    'chat it is WORKING',
    'lean lean LEAN',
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
    'look at his EYES chat',
    'the MIDDLE. go middle',
    'it is LEFT. it is always left',
    'chat it is RIGGED',
    'one more ball. one more',
    'the pegs HATE me',
    'that was SO close chat',
    'jackpot? JACKPOT??',
    'little bet, nothing crazy',
    'he KNOWS. look at him',
    'who said right. WHO',
  ],
}

/** The same while the scene of a match that has just ended plays: "BEHIND me" is no line for whoever dances. */
export const CALLOUT_ENDED: Readonly<Record<'won' | 'lost', readonly string[]>> = {
  won: ['that is ME dancing', 'WHO taught me that', 'I cannot stop. HELP', 'sixty three and LOOK at me', 'nobody clip this. CLIP IT', 'my hip. MY HIP'],
  lost: ['that one did not COUNT', 'I LET them win', 'he was lying DOWN', 'okay who opened the window', 'I had lag. in my LEGS', 'again. AGAIN'],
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
  '🦺LIVE🦺VIBE CODING🦺VIBESLOP🦺DAY {day}🦺COOKING🦺PULL UP🦺',
  '🛜LIVE🛜ALERT🛜LOCK IN🛜VIBESLOP🛜REAL GAMES🛜FOR EVERYONE🛜DAY {day}🛜',
  '🍥LIVE🍥GACHA🍥CODING🍥NEW POWERS🍥DAY {day}🍥PULL UP🍥QUICKLY🍥',
  '📸LIVE📸COOKING📸CLAUDE📸VIBESLOP DAY {day}📸BIG DAY📸LOCK IN📸',
]

/**
 * Chat's emote words, by what they say (research/chat.md, "Chat's words and emotes"). The view draws each as a
 * face of our own, never as the real image (ui/windows/chat/emotes.tsx).
 */
export type EmoteMood = 'laugh' | 'hype' | 'love' | 'sad' | 'think' | 'alarm'
export const EMOTES: Readonly<Record<string, EmoteMood>> = {
  LOL: 'laugh', LO: 'laugh', OMEGALUL: 'laugh', LMAO: 'laugh', PepeLaugh: 'laugh', LUL: 'laugh',
  OOOO: 'hype', BAND: 'hype', SOYSCREAM: 'hype', MAXWIN: 'hype', GAMBA: 'hype', PagMan: 'hype', POGGERS: 'hype',
  AURA: 'hype', EZ: 'hype', Clap: 'hype', WW: 'hype', W: 'hype', Banger: 'hype', GOTY: 'hype', Cinema: 'hype',
  dancin: 'hype', LETHIMCOOK: 'hype', clauding: 'hype', JARVIS: 'hype',
  // The channel's own emotes (xqcL as xQc), by the emote prefix of the name the player chose (build-name-w3r).
  '{chemote}W': 'hype', '{chemote}L': 'love', '{chemote}LL': 'love', waga: 'love', aga: 'love', agahi: 'love',
  SAJ: 'sad', sadE: 'sad', Sadeg: 'sad', o7: 'sad', Aware: 'sad', Bedge: 'sad', Wokege: 'sad', Pointless: 'sad',
  Cooked: 'sad', ResidentSleeper: 'sad',
  HUH: 'think', mhm: 'think', hesRight: 'think', Classic: 'think', Clueless: 'think', Copege: 'think',
  Concerned: 'think', modCheck: 'think', Sus: 'think', CAUGHT: 'think', NAHH: 'think', Degloved: 'think',
  grek: 'think', ADHD: 'think', SCHIZO: 'think', TWEAK: 'think', HACKED: 'think', Nerd: 'think', Delusional: 'think',
  WePaid: 'think', PaceMan: 'think',
  FASTER: 'alarm', MONKA: 'alarm', HECKLER: 'alarm', Alarm: 'alarm',
}
