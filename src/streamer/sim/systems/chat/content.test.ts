// Chat's written content holds to the owner's rules: rainbow names anyone can say, ids from the code that exists, the
// guests named as the owner asked, and Say lines that fit the Say box.
import { describe, expect, it } from 'vitest'
import * as content from '../../../content/chat'
import {
  ASKS,
  BUILD_BY_TIER,
  HANDLES,
  HANDLE_PARTS,
  RAINBOW_VIEWERS,
  REACTION_WORDS,
  SAY_LINES,
  SHOUTOUT_SAY,
} from '../../../content/chat'
import { TIERS } from '../../../builds/ladder'
import { SENSES } from '../senses'
import { matchWords, namesViewer } from './match'

/** Words a recognizer hears in ordinary talk or that the game listens for: never part of a rainbow name. */
const NEVER = new Set([
  // the speech spike and bench: "chat" and "shadow" are heard everywhere; thank/tank, faster/toaster, actually/cactus
  'chat', 'shadow', 'tank', 'toaster', 'cactus', 'sleep', 'sleepy', 'frog', 'sock',
  // cue words and exclamations
  'shout', 'thank', 'thanks', 'welcome', 'love', 'hello', 'gift', 'raid', 'king', 'queen', 'legend', 'yes', 'yeah',
  'what',
  // the game's own words
  'spin', 'jackpot', 'agent', 'prompt', 'island', 'car', 'grandma', 'potato', 'poteto', 'swarm', 'code', 'game',
  'gacha', 'deadwatch', 'ball', 'bet', 'claude', 'roblox', 'build', 'bug', 'juice', 'cook', 'stream',
])

/** What a streamer says all day, beyond the game's own lines: no rainbow name's word may be one letter off. */
const TALK = [
  'money', 'soon', 'commit', 'crowd', 'night', 'danger', 'honey', 'funny', 'sorry', 'fire', 'fired', 'hire', 'worker',
  'company', 'budget', 'dollar', 'dollars', 'level', 'stage', 'tier', 'broken', 'crash', 'again', 'today', 'tomorrow',
  'people', 'everyone', 'nobody', 'actually', 'literally', 'honestly', 'crazy', 'insane', 'great', 'good', 'nice',
  'okay', 'wait', 'hold', 'guys', 'brother', 'buddy', 'dude', 'listen', 'look', 'watch', 'please', 'never', 'always',
  'maybe', 'right', 'wrong', 'better', 'worse', 'faster', 'slower', 'bigger', 'little', 'first', 'last', 'time',
  'merge', 'deploy', 'ship', 'test', 'push', 'agents', 'tokens', 'workers', 'judge', 'planner', 'tester', 'cards',
  'harness', 'fast', 'mode', 'legendary', 'epic', 'common', 'middle', 'pegs', 'balls', 'drop', 'aim', 'reload', 'shoot',
  'headshot', 'cover', 'enemy', 'track', 'wheels', 'trail', 'storm', 'family', 'trunk', 'fuel', 'road', 'cones',
  'flip', 'trick', 'kickflip', 'gravity', 'horn', 'camera', 'inbox', 'email', 'sponsor', 'subs', 'donation', 'raiders',
  'viewers', 'chatter', 'clip', 'clipped', 'content', 'vibes', 'cooking', 'locked', 'back', 'over', 'done', 'loading',
]

/**
 * The dictionary words a rainbow name may be made of. Every word here was looked up in Webster's Second, the word list
 * macOS ships, where this check read it until 2026-12-18. The list is kept here because a test must give the same
 * answer on every machine: Debian's `american-english` has no "turbo", so the same names failed there. To add a name,
 * look its words up in a dictionary first, then add them here.
 */
const DICTIONARY = [
  'anchor', 'badger', 'bagel', 'bandit', 'baron', 'biscuit', 'brass', 'bubble', 'cherry', 'club', 'coffee', 'cosmic',
  'crispy', 'denim', 'dragon', 'falcon', 'farmer', 'fortress', 'gentle', 'ghost', 'goose', 'grumpy', 'hammer',
  'hippo', 'jelly', 'kettle', 'lazy', 'lemon', 'llama', 'mango', 'maple', 'marble', 'midnight', 'monday', 'monk',
  'moon', 'moose', 'muffin', 'noodle', 'orbit', 'panda', 'paper', 'penguin', 'pickle', 'pilot', 'pizza', 'pocket',
  'quiet', 'royal', 'rusty', 'silver', 'sunday', 'teacup', 'thunder', 'tidal', 'tofu', 'tornado', 'turbo', 'turnip',
  'velvet', 'waffle', 'walrus', 'wizard', 'wolf',
]

const words = (say: string): string[] => say.split(' ')

describe('rainbow names', () => {
  // (user, 2026-12-14) "make sure that the users with special names should sound like real Twitch usernames but they
  // should also be something you can say and the model can pick up."
  it('are two or three common words run together, lower case, digits and underscores written, never said', () => {
    for (const v of RAINBOW_VIEWERS) {
      expect(v.name, v.id).toMatch(/^[a-z]+(?:_?[a-z]+)*(?:_?\d{1,3})?$/)
      expect(v.say, v.id).toMatch(/^[a-z]+(?: [a-z]+){1,2}$/)
      expect(v.name.replace(/[_\d]/g, ''), v.id).toBe(v.say.replace(/ /g, ''))
      for (const w of words(v.say)) {
        expect(w.length, `${v.id}: ${w}`).toBeGreaterThanOrEqual(4)
        expect(w.length, `${v.id}: ${w}`).toBeLessThanOrEqual(8)
        expect(NEVER.has(w), `${v.id}: ${w}`).toBe(false)
      }
    }
  })

  it('use only words in the dictionary', () => {
    const dict = new Set(DICTIONARY)
    const missing = RAINBOW_VIEWERS.flatMap((v) => words(v.say)).filter((w) => !dict.has(w))
    expect(missing).toEqual([])
  })

  it('share no word, so two names never answer to the same word', () => {
    const all = RAINBOW_VIEWERS.flatMap((v) => matchWords(v.say))
    expect(all.length).toBe(new Set(all).size)
    const ids = RAINBOW_VIEWERS.map((v) => v.id)
    expect(ids.length).toBe(new Set(ids).size)
  })

  it('share no word with ordinary chatters, so a plain name never reads as a rainbow one', () => {
    const names = new Set(RAINBOW_VIEWERS.flatMap((v) => words(v.say)))
    const plain = [...HANDLE_PARTS.first, ...HANDLE_PARTS.second, ...HANDLES.flatMap((h) => h.split(/[_\d]+/))]
    expect(plain.filter((w) => names.has(w))).toEqual([])
  })

  it('answer to their spoken form and their handle typed, and never to a word of ordinary talk', () => {
    const talk = new Set(
      [
        ...TALK,
        ...Object.values(SAY_LINES).flat(),
        ...SHOUTOUT_SAY,
        ...REACTION_WORDS.happy,
        ...REACTION_WORDS.frustrated,
        ...ASKS.flatMap((a) => a.replies),
      ].flatMap(matchWords),
    )
    for (const v of RAINBOW_VIEWERS) {
      expect(namesViewer(matchWords(v.say), v.say), v.id).toBe(true)
      expect(namesViewer(matchWords(v.name), v.say), v.id).toBe(true)
      const fires = [...talk].filter((w) => namesViewer([w], v.say))
      expect(fires, v.id).toEqual([])
    }
  })
})

describe('the rest of chat', () => {
  it('names builds by the builds module, tier by tier', () => {
    expect(BUILD_BY_TIER).toEqual(TIERS.map((t) => t.build))
  })

  // (user, 2026-12-14) "It shouldn't just say 'the OpenAI guy.'" SPEC 2: the guests are poteto and trq212.
  it('never calls a guest "the OpenAI guy"', () => {
    const text = JSON.stringify(Object.values(content))
    expect(text).not.toMatch(/openai guy/i)
  })

  it('has Say lines that fit the Say box, shout-outs included with the longest name', () => {
    const longest = RAINBOW_VIEWERS.reduce((a, v) => (v.name.length > a.length ? v.name : a), '')
    for (const line of Object.values(SAY_LINES).flat())
      expect(line.length, line).toBeLessThanOrEqual(SENSES.sayMaxChars)
    for (const line of SHOUTOUT_SAY) {
      expect(line).toContain('{name}')
      expect(line.replaceAll('{name}', longest).length, line).toBeLessThanOrEqual(SENSES.sayMaxChars)
    }
  })

  it('gives every ask three replies, and every reply key a line', () => {
    for (const a of ASKS) {
      expect(a.replies.length, a.id).toBe(3)
      expect(a.keywords.length, a.id).toBeGreaterThan(0)
      if (a.kind === 'demand') expect(a.wants, a.id).toBeDefined()
    }
  })
})
