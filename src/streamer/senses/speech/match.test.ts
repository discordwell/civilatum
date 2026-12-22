import { describe, expect, it } from 'vitest'
import { oneDeadwatch } from '../../deadwatch/name'
import { NAMES, TALK, TEMPLATES } from './corpus'
import { HEARD } from './heard.fixture'
import {
  createSpotter,
  DEFAULT_TOPICS,
  droppedFront,
  findNames,
  nameKeys,
  phrasesFor,
  spokenForms,
  topicOf,
  words,
} from './match'
import type { SpokenName } from './types'

const keys = nameKeys(NAMES)
/** The names a line shouts out: matches with a cue word near, as the sense fires them. */
const shoutedIn = (text: string): string[] =>
  findNames(words(text), keys)
    .filter((m) => m.cue)
    .map((m) => m.id)

describe('the name matcher', () => {
  it('hears each of the 20 names, read aloud, in every shout-out sentence, and no other name', () => {
    for (const n of NAMES)
      for (const [before, after] of TEMPLATES) expect(shoutedIn(`${before} ${n.say} ${after}`)).toEqual([n.id])
  })

  it('hears 39 of the 40 shout-outs as the on-device engine wrote them, given the names as phrases', () => {
    const shouts = HEARD.filter((h) => h.kind === 'name')
    expect(shouts).toHaveLength(40)
    const missed = shouts.filter((h) => !shoutedIn(h.phrased).includes(h.id!)).map((h) => h.phrased)
    // The engine wrote 'Nyonyo' as two other words; nothing left in the line sounds like the name.
    expect(missed).toEqual(['Nyan Isle Ramirez appreciate you man welcome in'])
  })

  it('reads the odd spellings the engine writes: digits, run-together words, and sound-alikes', () => {
    expect(shoutedIn('Big Love 2 noobslayer 69 for the raid')).toEqual(['noob'])
    expect(shoutedIn('Thanks for the five gifted zyxquin')).toEqual(['zyx'])
    expect(shoutedIn("What's up vexxaroth how are you doing")).toEqual(['vex'])
    expect(shoutedIn("What's up Vexareth how are you doing")).toEqual(['vex'])
    expect(shoutedIn('Yo shout out to qwerty uiop thank you for the sub')).toEqual(['qwer'])
    expect(shoutedIn("What's a frost byte how are you doing")).toEqual(['frost'])
  })

  it('hears no name in the 28 lines of talk, as written or as the engine heard them', () => {
    const talk = HEARD.filter((h) => h.kind === 'talk')
    expect(talk).toHaveLength(28)
    for (const line of [...TALK.map((t) => t.text), ...talk.flatMap((h) => [h.plain, h.phrased])])
      expect(shoutedIn(line), line).toEqual([])
  })

  it('never hears a name other than the one said, in any of the 136 heard lines', () => {
    for (const h of HEARD)
      for (const line of [h.plain, h.phrased])
        expect(shoutedIn(line).filter((id) => id !== h.id), line).toEqual([])
  })
})

describe('the cue-word rule', () => {
  it('counts a name only with a cue word within five words of it', () => {
    expect(shoutedIn('there is a weird shadow on my camera')).toEqual([])
    expect(shoutedIn('lord of the rings is the best movie ever')).toEqual([])
    expect(shoutedIn('I watched glitch wizard play yesterday')).toEqual([])
    expect(shoutedIn('glitch wizard is back, thank you')).toEqual(['glitch'])
    expect(shoutedIn('hey I watched glitch wizard play')).toEqual(['glitch'])
    // The cue must be one of the five words on either side: four words between is near, five is not.
    expect(shoutedIn('thanks a lot my friend glitch wizard')).toEqual(['glitch'])
    expect(shoutedIn('glitch wizard is my good friend, thanks')).toEqual(['glitch'])
    expect(shoutedIn('thanks a lot my good friend glitch wizard')).toEqual([])
  })

  it('takes the engine’s “Whatsapp” for the cue “what’s up”', () => {
    // An interim result as Chrome's on-device engine wrote it; the final said "What's up", 1.8 s later.
    expect(shoutedIn('Whatsapp omega lol larry how are you doing')).toEqual(['omega'])
  })

  it('fires a name once per result and at most once per four seconds', () => {
    const spotter = createSpotter()
    spotter.setNames(NAMES)
    const say = (slot: string, text: string, at: number) => spotter.spot(slot, words(text), false, at).map((s) => s.id)
    expect(say('1:0', 'yo shout out to', 0)).toEqual([])
    expect(say('1:0', 'yo shout out to sleepy panda', 300)).toEqual(['panda'])
    // The same result growing, and a new result within four seconds: quiet.
    expect(say('1:0', 'yo shout out to sleepy panda thank you', 600)).toEqual([])
    expect(say('1:1', 'thanks again sleepy panda', 4000)).toEqual([])
    // Another name is not held up by the first.
    expect(say('1:1', 'thanks again sleepy panda and taco tuesday', 4100)).toEqual(['taco'])
    expect(say('1:2', 'love you sleepy panda', 4300)).toEqual(['panda'])
  })

  it('keeps a cue word the engine dropped from the front of an interim, and fires on the interim', () => {
    // Chrome 158's interims for "yo shout out to Captain Crunchwrap thanks for the sub" in two runs (verify-speech-r2
    // clean1, and this round's clip run): stuck on "Yo sh" for 1.1-1.5 s, then rewritten from a later word, the cue
    // gone. The shout-out waited for the final or for "thanks", up to 2 s.
    for (const interims of [
      ['Yo', 'Yo sh', 'Captain Crunch', 'Captain Crunchwar'],
      ['Yo', 'Yo sh', 'To captain', 'To captain crunch', 'To captain crunchw'],
    ]) {
      const spotter = createSpotter()
      spotter.setNames(NAMES)
      const fired = interims.map((text, i) => spotter.spot('0:5', words(text), false, i * 120).map((s) => s.id))
      expect(fired.flat(), interims.join(' / ')).toEqual(['crunch'])
      expect(fired.findIndex((ids) => ids.length > 0)).toBe(interims.findIndex((t) => /crunch/i.test(t)))
    }
  })

  it('still needs a cue word when the engine drops words from the front', () => {
    const spotter = createSpotter()
    spotter.setNames(NAMES)
    for (const [i, text] of ['I keep', 'I keep seeing', 'seeing my own shadow on the camera'].entries())
      expect(spotter.spot('0:2', words(text), false, i * 120)).toEqual([])
    // The same first word heard again is not a word dropped: Chrome wrote "Shout", then "Shadow", then "Shout out"
    // for "shout out to Dave my guy".
    for (const [i, text] of ['Shout', 'Shadow', 'Shout out'].entries())
      expect(spotter.spot('0:7', words(text), false, 1000 + i * 120), text).toEqual([])
    // Words dropped from one result never lend a cue to another.
    spotter.spot('0:3', words('thank you so'), false, 500)
    spotter.spot('0:3', words('much for coming'), false, 600)
    expect(spotter.spot('0:4', words('dave is here'), false, 700)).toEqual([])
  })

  it('does not start the cooldown on a match without a cue word', () => {
    const spotter = createSpotter()
    spotter.setNames(NAMES)
    expect(spotter.spot('1:0', words('sleepy panda is here'), true, 0)).toEqual([])
    expect(spotter.spot('1:1', words('welcome sleepy panda'), false, 1000).map((s) => s.id)).toEqual(['panda'])
  })
})

describe('rainbow names', () => {
  // SPEC 6, from the owner: a rainbow name is two or three common words run together, with digits never spoken.
  const rainbow: SpokenName[] = [
    { id: 'waffle', display: 'quietwaffle', say: 'quiet waffle', rainbow: true },
    { id: 'click', display: 'grandmaster_click44', say: 'grandmaster click', rainbow: true },
    { id: 'dave', display: 'Dave', say: 'Dave' },
  ]
  const shouted = (text: string) => {
    const spotter = createSpotter()
    spotter.setNames(rainbow)
    return spotter.spot('1:0', words(text), false, 0).map((s) => s.id)
  }

  it('fire with no cue word, on either word alone, and on a near miss', () => {
    expect(shouted('quiet waffle is in the chat')).toEqual(['waffle'])
    expect(shouted('waffle, good to see you')).toEqual(['waffle'])
    expect(shouted('oh look it is grandmaster')).toEqual(['click'])
    expect(shouted('quite waffel')).toEqual(['waffle'])
    expect(shouted('grand master clique')).toEqual(['click'])
  })

  it('do not fire on everyday words that only look like one word of the name', () => {
    // False hits the bench found with 20 rainbow names on screen and a looser rule for single words.
    const spotter = createSpotter()
    spotter.setNames([
      { id: 'tank', display: 'biscuittank', say: 'biscuit tank', rainbow: true },
      { id: 'pete', display: 'ToasterPete', say: 'toaster pete', rainbow: true },
      { id: 'frog', display: 'frogduke', say: 'frog duke', rainbow: true },
      { id: 'beaver', display: 'DiscoBeaver', say: 'disco beaver', rainbow: true },
      { id: 'ranger', display: 'jellyranger', say: 'jelly ranger', rainbow: true },
    ])
    const lines = [
      'thank you for the donation, appreciate it',
      'yo shout out to bagel bandit thank you for the sub',
      'Claude, make the cars drive faster and fix the bug on the island',
      'my arm is sore from the gym yesterday',
      'lord of the rings is the best movie ever',
      'the jackpot odds on this banner are actually criminal',
    ]
    lines.forEach((line, i) => expect(spotter.spot(`1:${i}`, words(line), true, i * 10_000), line).toEqual([]))
    expect(spotter.spot('1:9', words('biscuit tank in the house'), true, 90_000).map((x) => x.id)).toEqual(['tank'])
  })

  it('leave the other names to the cue-word rule, and never fire on the digits of a handle', () => {
    expect(shouted('dave is in the chat')).toEqual([])
    expect(shouted('yo dave')).toEqual(['dave'])
    expect(shouted('I have forty four problems')).toEqual([])
  })
})

describe('words dropped from the front of an interim', () => {
  it('are the old words before the new hypothesis picks up, and none when a word only grows or comes back', () => {
    const drop = (a: string, b: string) => droppedFront(words(a), words(b))
    expect(drop('Yo sh', 'To captain')).toEqual(['yo', 'sh'])
    expect(drop('yo shout out to', 'to captain')).toEqual(['yo', 'shout', 'out'])
    expect(drop('rel', 'relo')).toEqual([])
    expect(drop('yos', 'yo')).toEqual([])
    expect(drop('Yo sh', 'Yo shout out')).toEqual([])
    expect(drop('To captain crunchwrap', 'Yo shout out to captain crunchwrap')).toEqual([])
    expect(drop('', 'anything')).toEqual([])
    expect(drop('Shout', 'Shadow')).toEqual([])
  })
})

describe('spoken forms', () => {
  it('undoes decorations, leet, camelCase and numbers, and adds the written form', () => {
    expect(spokenForms(NAMES.find((n) => n.id === 'noob')!)).toEqual(
      expect.arrayContaining(['noobslayer', 'noobslayer sixty nine', 'noobslayer 69', 'noob slayer sixty nine']),
    )
    expect(spokenForms(NAMES.find((n) => n.id === 'shadow')!)).toEqual(['shadow'])
    expect(spokenForms(NAMES.find((n) => n.id === 'glitch')!)).toContain('glitch wizard')
    expect(spokenForms(NAMES.find((n) => n.id === 'nono')!)).toEqual(
      expect.arrayContaining(['nono ramirez', 'nyonyo ramirez', 'nyo nyo ramirez']),
    )
  })
})

describe('phrases', () => {
  it('passes the names on screen, except names that are everyday words, and the game’s own names', () => {
    const texts = phrasesFor(NAMES).map((p) => p.text)
    expect(texts).toEqual(expect.arrayContaining(['glitch wizard', 'zix quinn', 'kwazzle bop', 'gacha', 'deadwatch']))
    expect(texts).not.toContain('shadow')
    const onScreen: SpokenName[] = [{ id: 'moonDad', display: 'MoonDad', say: 'moon dad' }]
    const onScreenPhrases = phrasesFor(onScreen).map((p) => p.text)
    expect(onScreenPhrases).toEqual(['moon dad', 'gacha', 'gamblor', 'deadwatch', 'claude', 'roblox'])
  })

  it('boosts a name of several words at most 2, so the engine does not hold its interims at the first word', () => {
    // At 3, Chrome's interim results stopped at "Yo shao" and "What's up taco" and the shout-out came with the final,
    // about 2 s late.
    const phrases = phrasesFor(NAMES)
    for (const p of phrases.filter((x) => x.text.includes(' '))) expect(p.boost, p.text).toBeLessThanOrEqual(2)
    // A one-word name keeps the stronger pull that turns the engine's 'date' into 'dave'.
    expect(phrases.find((p) => p.text === 'dave')?.boost).toBe(3)
  })
})

describe('the topic', () => {
  // (user, 2026-12-21) "we should just preemptively match "dead * watch" to Deadwatch"
  it('hears Deadwatch however the engine writes it', () => {
    for (const said of ['dead watch', 'Dead Watch', 'dead-watch', 'Deadwatch', 'dead, watch', 'dead uh watch'])
      expect(topicOf(words(`finally some ${said}`), DEFAULT_TOPICS), said).toBe('deadwatch')
    for (const said of ['he is dead and I was going to watch it', 'deadline watch', 'dead watches', 'watch the dead'])
      expect(oneDeadwatch(said), said).toBe(said)
  })

  it('names the topic of a line from its keywords', () => {
    expect(topicOf(words('okay one more spin on the gacha, I need that legendary'), DEFAULT_TOPICS)).toBe('gacha')
    expect(topicOf(words('headshot, did you see that headshot'), DEFAULT_TOPICS)).toBe('deadwatch')
    expect(topicOf(words('why does the Roblox script keep crashing'), DEFAULT_TOPICS)).toBe('vibecoding')
    expect(topicOf(words('I am so sleepy, I need a coffee'), DEFAULT_TOPICS)).toBeNull()
  })

  it('needs a clear lead: one weak word each for two topics is no topic', () => {
    expect(topicOf(words('spin up another swarm for the graphics'), DEFAULT_TOPICS)).toBeNull()
  })

  it('follows a vocabulary the game changes during the day', () => {
    const line = words('the island needs more cars')
    expect(topicOf(line, DEFAULT_TOPICS)).toBeNull()
    const later = { ...DEFAULT_TOPICS, game: { strong: ['island'], weak: ['cars'] } }
    expect(topicOf(line, later)).toBe('game')
  })
})
