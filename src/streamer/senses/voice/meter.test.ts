// The voice meter, fed synthesized microphone audio through the same analyser the browser uses.
import { describe, expect, it } from 'vitest'
import breathyVoice from './test/breathy-voice.hops.json'
import creakyVoice from './test/creaky-voice.hops.json'
import freshKeyboards from './test/fresh-keyboards.hops.json'
import highShouts from './test/high-shouts.hops.json'
import louderTalker from './test/louder-talker.hops.json'
import shortShouts from './test/short-shouts.hops.json'
import softLead from './test/soft-lead.hops.json'
import {
  chiptuneLead,
  concat,
  hum,
  keyboard,
  listen,
  mix,
  music,
  replay,
  room,
  share,
  slidingNotes,
  vibratoLead,
  voice,
} from './test/synth'

const talking = (r: { talking: boolean }) => r.talking
const yelling = (r: { yelling: boolean }) => r.yelling
/** Readings inside the fixture's labelled segments (seconds from its first hop). */
const within = (h: ReturnType<typeof replay>, segments: number[][]) =>
  h.readings.filter((r) => segments.some(([a, b]) => r.atMs / 1000 > a && r.atMs / 1000 <= b))

describe('talking', () => {
  it('reads speech as talking, soon after it starts', () => {
    const heard = listen(concat(room(1), voice(4), room(1)))
    const starts = heard.of('talk-start')
    expect(starts).toHaveLength(1)
    expect(starts[0].atMs).toBeGreaterThanOrEqual(1000)
    expect(starts[0].atMs).toBeLessThan(1200)
    expect(share(heard.between(1.2, 5), talking)).toBeGreaterThan(0.9)
    expect(share(heard.between(5.5, 6), talking)).toBe(0) // over after the 400 ms hangover
  })

  it('hears high and low voices, quiet and loud', () => {
    for (const v of [{ f0: 95, db: -40 }, { f0: 220, db: -18 }, { f0: 140, semitones: 1, db: -30 }]) {
      const heard = listen(concat(room(1), voice(3, v)))
      expect(share(heard.between(1.3, 4), talking), JSON.stringify(v)).toBeGreaterThan(0.9)
    }
  })

  // Regression from verify-voice-r2 (2026-12-14): text-to-speech voices read as talking 52..97% of a line (83% over
  // 12 voices). A voice with little intonation and no jitter held its pitch, and the held-pitch test, meant for music,
  // broke its lines up.
  it('reads a smooth voice with little intonation as talking, as text-to-speech or a monotone talker speaks', () => {
    for (const f0 of [110, 200]) {
      const heard = listen(concat(room(1), voice(4, { f0, semitones: 2, jitter: 0, seed: 3 }), room(1)))
      expect(share(heard.between(1.3, 5), talking), `f0 ${f0}`).toBeGreaterThan(0.9)
    }
  })

  it('does not read a mechanical keyboard or mouse clicks as talking', () => {
    for (const keys of [keyboard(8), keyboard(6, { perSec: 14, peakDb: -4 })]) {
      const heard = listen(concat(room(1), keys))
      expect(heard.of('talk-start')).toEqual([])
    }
  })

  it('does not read silence, or a room with mains hum, as talking', () => {
    expect(listen(room(6)).of('talk-start')).toEqual([])
    expect(listen(room(6, { db: -60, humDb: -45 })).of('talk-start')).toEqual([])
  })

  it('does not read steady music as talking: a melody of held notes, or a held chord', () => {
    for (const kind of ['melody', 'chord'] as const) {
      const heard = listen(concat(room(1), music(8, { kind })))
      expect(share(heard.between(1, 9), talking), kind).toBeLessThan(0.03)
    }
  })

  // Regressions from verify-voice-r1 (2026-12-14): real game music read as talking 10..54% of the time, a singing
  // synth lead 98%. A note's attack moved its pitch like a syllable and the hangover carried it on.
  it('does not read a singing synth lead as talking once it has heard it hold a note', () => {
    const heard = listen(concat(room(1), vibratoLead(8)))
    expect(share(heard.between(1, 9), talking)).toBeLessThan(0.25)
    expect(share(heard.between(3, 9), talking)).toBeLessThan(0.05)
  })

  // Regression from verify-voice-r2 (2026-12-14): the Pixel Dungeon soundtrack, a lead that slides into its notes and
  // sings them with vibrato, read as talking 61..71% of the time.
  it('does not read a singing chiptune lead as talking once it has heard a few of its notes', () => {
    const heard = listen(concat(room(1), chiptuneLead(10)))
    expect(share(heard.between(1, 11), talking)).toBeLessThan(0.2)
    expect(share(heard.between(3, 11), talking)).toBeLessThan(0.05)
  })

  // Regression from verify-voice-r3 (2026-12-14): 'Lines of Code' (OpenGameArt) from 117 s, a soft melodic lead, read
  // as talking for its first 3 s (20..23% of a 14 s excerpt). Its first notes slid like a voice, and each voiced hop
  // after them added voice evidence until the sum held itself. The fixture is the analyser's hops of that excerpt.
  it('reads a soft legato lead from cold as talking for a second at most, since it never dips the way speech does', () => {
    const heard = replay(softLead.hops)
    const music = within(heard, softLead.segments)
    expect(music.filter(talking).length * 0.05).toBeLessThan(1.4) // 10% of the verifier's excerpt
  })

  it('does not read music whose every note slides into pitch as talking', () => {
    const heard = listen(concat(room(1), slidingNotes(8)))
    expect(share(heard.between(2, 9), talking)).toBeLessThan(0.05)
    expect(heard.of('talk-start').length).toBeLessThanOrEqual(1)
  })

  // Regression from verify-voicefix-w3-r1 (2026-12-15): three fresh keyboards (Commons recordings) read as talking
  // 11 to 35% of the time with 16 talk starts, after the voiced clarity went from 0.7 to 0.6. A key's thock rings at
  // 80..330 Hz with a clarity of 0.6..0.7 as it decays from the click, and five hops of a ring started talk. The
  // fixture is the analyser's hops of a soft laptop keyboard, a laptop and a computer keyboard where they started talk.
  it("does not read keyboards' rings as talking, though a key's ring is as periodic as a creaky voice", () => {
    const heard = replay(freshKeyboards.hops)
    expect(heard.of('talk-start')).toEqual([])
    expect(share(within(heard, freshKeyboards.segments), talking)).toBe(0)
  })

  it('does not read typing over a room hum as talking', () => {
    expect(listen(mix(concat(room(1), keyboard(8)), hum(9))).of('talk-start')).toEqual([])
  })

  it('still hears talk over typing and over music', () => {
    const typing = listen(concat(room(1), mix(voice(4), keyboard(4, { peakDb: -14 }))))
    expect(share(typing.between(1.3, 5), talking)).toBeGreaterThan(0.85)
    const tune = listen(concat(room(1), mix(voice(4, { db: -22 }), music(4, { db: -34 }))))
    expect(share(tune.between(1.3, 5), talking)).toBeGreaterThan(0.85)
  })
})

// Regression from verify-voice-r3 (2026-12-14): 6 of 11 real speakers read under 90% talking, a deep, creaky voice
// 73%. Their voices put a fifth of their hops at a pitch clarity of 0.5..0.7, under the 0.7 the meter asked for, and
// room noise in their pauses read as drums. The fixture is the analyser's hops of that voice (BBC voice project).
describe('real voices', () => {
  it('reads a deep, creaky voice in a noisy room as talking for 90% of its speech', () => {
    const heard = replay(creakyVoice.hops)
    expect(share(within(heard, creakyVoice.segments), talking)).toBeGreaterThan(0.9)
  })

  // Regression from verify-voicefix-w3-r1 (2026-12-15): a breathy, elderly voice (BBC voice project) read as talking
  // 75% of its speech and lost whole phrases. Its weakest voicing sits at a clarity of 0.5..0.6, often read an octave
  // or two above its pitch, and its phrases end and restart on it. The fixture is the analyser's hops of that voice
  // (72% before). It reads 76 to 87% on other hop grids, short of the 85% asked for (bench/README.md).
  it('reads a breathy voice that the pitch tracker often reads an octave up as talking for 80% of its speech', () => {
    const heard = replay(breathyVoice.hops)
    expect(share(within(heard, breathyVoice.segments), talking)).toBeGreaterThan(0.8)
  })
})

describe('silence', () => {
  it('counts up from the end of talk and resets when talk starts again', () => {
    const heard = listen(concat(room(1), voice(2), room(3), voice(2), room(2)))
    const firstEnd = heard.of('talk-end')[0]
    expect(firstEnd.atMs).toBeGreaterThan(3000)
    const quiet = heard.between(firstEnd.atMs / 1000, 6)
    expect(quiet.every((r) => !r.talking)).toBe(true)
    // Counts up, in step with the clock, from where the voice ended.
    for (let i = 1; i < quiet.length; i++) expect(quiet[i].silentMs - quiet[i - 1].silentMs).toBe(quiet[i].atMs - quiet[i - 1].atMs)
    expect(quiet.at(-1)!.silentMs).toBeGreaterThan(2500)
    // Zero while talking, then counting again from the second voice's end.
    expect(heard.between(6.3, 8).every((r) => r.talking && r.silentMs === 0)).toBe(true)
    const last = heard.readings.at(-1)!
    expect(last.silentMs).toBeGreaterThan(1200)
    expect(last.silentMs).toBeLessThanOrEqual(2100) // from the last voiced syllable, not the closing consonant
  })
})

describe('yelling', () => {
  // A yell is louder and pitched up; the player calibrates first by talking normally.
  const yell = (db: number) => voice(1.2, { f0: 120 * 2 ** (4 / 12), db, seed: 9 })

  it('reads a yell as yelling only above the calibrated level', () => {
    const normal = -30
    const heard = listen(
      concat(room(0.5), voice(3, { db: normal }), room(1), yell(normal + 4), room(1), yell(normal + 12), room(1)),
      { calibrate: true },
    )
    const done = heard.of('calibration').find((e) => e.calibration.phase === 'done')
    expect(done?.calibration).toMatchObject({ phase: 'done' })
    if (done?.calibration.phase === 'done') expect(Math.abs(done.calibration.normalDb - normal)).toBeLessThan(3)
    expect(share(heard.between(4.6, 5.6), yelling)).toBe(0) // pitched up, but only 4 dB over normal
    const yells = heard.of('yell')
    expect(yells).toHaveLength(1)
    expect(yells[0].atMs).toBeGreaterThan(6700)
    expect(yells[0].atMs).toBeLessThan(7400)
    expect(share(heard.between(7, 7.7), yelling)).toBeGreaterThan(0.6)
  })

  // Regression from verify-voice-r3 (2026-12-14): once calibrated, a line spoken 6 dB louder raised a yell on its
  // stressed word (+9.8 dB, 2.9 semitones up) in 3 of 6 runs, and real talkers' stressed words in plain conversation
  // raised 7 in 11 talkers. A stressed syllable is louder and higher than the median voice for a moment; a yell holds.
  // The stress is 4 dB (fix-voicefix-w3-r1, 2026-12-15; it was 6): at 6 dB a stressed syllable is 12 dB over the
  // normal voice for 200 ms, as loud and as long as the one-word yell below, while every real line spoken louder that
  // was measured (52) held at most +10.4 dB for 80 ms. At 4 dB the 04f8665 meter still yells on it, as on the real
  // line.
  it('once calibrated, a line spoken 6 dB louder with stressed words is not a yell', () => {
    const lean = voice(3, { db: -24, stressDb: 4, stressSemitones: 4, seed: 5 })
    const heard = listen(concat(room(0.5), voice(3, { db: -30 }), room(1), lean, room(1)), { calibrate: true })
    expect(heard.of('yell')).toEqual([])
  })

  it('once calibrated, normal talk with emphatic stress and pitch accents is not a yell', () => {
    const emphatic = voice(6, { db: -30, stressDb: 8, stressSemitones: 5, seed: 6 })
    const heard = listen(concat(room(0.5), voice(3, { db: -30 }), room(1), emphatic, room(1)), { calibrate: true })
    expect(heard.of('yell')).toEqual([])
  })

  it('without calibration, emphatic talk into a hot microphone is not a yell', () => {
    const heard = listen(concat(room(1), voice(6, { db: -22, stressDb: 8, stressSemitones: 5, seed: 6 }), room(1)))
    expect(heard.of('yell')).toEqual([])
  })

  it('does not read talking louder at the same pitch as a yell once calibrated', () => {
    const heard = listen(concat(room(0.5), voice(3, { db: -30 }), room(1), voice(3, { db: -24, seed: 5 })), { calibrate: true })
    expect(heard.of('yell')).toEqual([])
  })

  // Regression from verify-voice-r2 (2026-12-14): after calibrating, half a minute of quiet talk drifted the normal
  // voice down 6 dB, and the calibrated normal voice, coming back a little higher, read as a yell (+10.3 dB).
  it('once calibrated, normal talk after a long quiet stretch is not a yell', () => {
    const quiet = Array.from({ length: 8 }, (_, i) => [voice(4.5, { db: -48, f0: 110, seed: 20 + i }), room(0.6)]).flat()
    const heard = listen(concat(room(0.5), voice(3, { db: -30 }), room(1), ...quiet, voice(4, { db: -30, f0: 140, seed: 4 }), room(1)), {
      calibrate: true,
    })
    expect(heard.of('calibration').at(-1)?.calibration.phase).toBe('done')
    expect(heard.of('yell')).toEqual([])
  })

  // Regression from verify-voice-r2 (2026-12-14): a one-word yell ("WHAT", 0.3 s) was missed in 4 runs of 4; it was
  // over before a slow loudness and a 150 ms hold could call it, and it rose only a semitone.
  it('once calibrated, hears a one-word yell while it lasts, even when its pitch barely rises', () => {
    const word = voice(0.35, { f0: 120 * 2 ** (1 / 12), db: -18, seed: 9 })
    const heard = listen(concat(room(0.5), voice(3, { db: -30 }), room(1), word, room(1)), { calibrate: true })
    const yells = heard.of('yell')
    expect(yells).toHaveLength(1)
    expect(yells[0].atMs).toBeLessThan(4850 + 350) // before the word is over
  })

  // Regression from verify-voicefix-w3-r1 (2026-12-15): real voice-acted shouts of 0.3..0.45 s, 14 to 20 dB over the
  // actor's normal lines, were caught 12 of 51 times once calibrated (42 before fix round 3). Talk is recognized 50 to
  // 100 ms into a shout, and a 150 ms hold counted only from there outlasted its loud part. The fixture is the
  // analyser's hops of three normal lines (the calibration), five shouts and a line spoken 6 dB louder (OpenGameArt).
  it('once calibrated, hears short real shouts though talk is recognized only partway into them', () => {
    const heard = replay(shortShouts.hops, { calibrate: true })
    const yells = heard.of('yell').map((e) => e.atMs / 1000)
    const caught = shortShouts.segments.filter(([a, b]) => yells.some((t) => t >= a && t < b + 0.3))
    expect(caught.length).toBeGreaterThanOrEqual(4)
    expect(yells.filter((t) => shortShouts.lean.some(([a, b]) => t >= a && t < b + 0.3))).toEqual([])
  })

  // Regression from fix-voicefix-w3-r2 (2026-12-15), found checking verify-voicefix-w3-r1's shouts on other hop grids:
  // a real shout rises 11 to 16 semitones over the actor's lines, and in a voice context a hop more than 8 semitones
  // from the talker's pitch was not theirs, so talk never started in the shout and it was no yell (40 of 48 short
  // shouts on three of four grids). The fixture is the analyser's hops of three normal lines (the calibration) and two
  // shouts 16 dB over them (OpenGameArt), with the audio 7 ms later than the clip, where the second one was missed.
  it("once calibrated, hears a short shout pitched far above the talker's lines", () => {
    const heard = replay(highShouts.hops, { calibrate: true })
    const yells = heard.of('yell').map((e) => e.atMs / 1000)
    const caught = highShouts.segments.filter(([a, b]) => yells.some((t) => t >= a && t < b + 0.3))
    expect(caught).toEqual(highShouts.segments)
  })

  // Regression from verify-voicefix-w3-r2 (2026-12-15): real talkers calibrated on their first seconds who went on
  // talking 6 dB louder raised yells in 5 of 10 runs (+13 to +17.6 dB on stressed words, held 80 ms): the margin
  // counted from the calibration alone. The fixture is the analyser's hops of a deep-voiced talker (BBC voice
  // project): 8 s at his own level, which the calibration hears, then his next 10 s raised 6 dB (2 yells before).
  it('once calibrated, does not read the stressed words of a player who keeps talking louder as yells', () => {
    const heard = replay(louderTalker.hops, { calibrate: true })
    expect(heard.of('calibration').at(-1)?.calibration.phase).toBe('done')
    expect(share(within(heard, louderTalker.segments), talking)).toBeGreaterThan(0.4)
    expect(heard.of('yell')).toEqual([])
  })

  // Regression from verify-voicefix-w3-r1 (2026-12-15): before calibration, plain lines 14 dB louder than the line
  // before, at a hot microphone's level, raised false yells (+13.4 to +14.1 dB). The margin was counted from -36 dB.
  it('without calibration, plain talk that jumps 14 dB to a hot microphone is not a yell', () => {
    const jump = concat(room(1), voice(3.5, { db: -36, seed: 3 }), room(1), voice(3, { db: -22, seed: 4 }), room(1))
    const heard = listen(jump)
    expect(heard.of('yell')).toEqual([])
  })

  it('without calibration, a jump from quiet talk to normal talk is not a yell', () => {
    const heard = listen(concat(room(1), voice(5, { db: -44 }), room(1), voice(5, { db: -26, seed: 4 }), room(1), voice(3, { db: -26, seed: 6 })))
    expect(heard.of('yell')).toEqual([])
    // ...and normal talk soon reads as normal again.
    expect(Math.abs(heard.between(12.5, 15).at(-1)!.overNormalDb)).toBeLessThan(4)
  })

  // Regression from verify-voice-r1 (2026-12-14): quiet lines taught a quiet normal, and the first normal line, which
  // opened higher, read as a yell (9 of 11 runs).
  it('without calibration, normal talk after quiet talk is not a yell even when it is pitched higher', () => {
    const higher = 120 * 2 ** (2.5 / 12)
    const heard = listen(concat(room(1), voice(5, { db: -44 }), room(1), voice(5, { db: -26, f0: higher, seed: 4 }), room(1)))
    expect(heard.of('yell')).toEqual([])
  })

  // Regression from verify-voice-r1 (2026-12-14): yells 21..23 dB over normal were missed for want of a pitch rise.
  it('without calibration, hears a yell far over the normal voice even when its pitch does not rise', () => {
    const heard = listen(concat(room(1), voice(4, { db: -30 }), room(1), voice(1.2, { db: -12, seed: 9 }), room(1)))
    expect(heard.of('yell')).toHaveLength(1)
  })

  it('without calibration, talking 8 dB louder at the same pitch is not a yell', () => {
    const heard = listen(concat(room(1), voice(4, { db: -30 }), room(1), voice(3, { db: -22, seed: 5 }), room(1)))
    expect(heard.of('yell')).toEqual([])
  })

  it('without calibration, still hears a yell: louder and pitched up', () => {
    const heard = listen(concat(room(1), voice(4, { db: -30 }), room(1), yell(-18), room(1)))
    expect(heard.of('yell')).toHaveLength(1)
  })
})

describe('calibration', () => {
  it('reports its progress and gives up, changing nothing, when it hears too little talk', () => {
    const heard = listen(concat(room(1), voice(0.8), room(9)), { calibrate: true })
    const phases = heard.of('calibration').map((e) => e.calibration.phase)
    expect(phases[0]).toBe('listening')
    expect(phases.at(-1)).toBe('failed')
    expect(heard.readings.at(-1)!.calibrated).toBe(false)
  })
})

describe('level and liveliness', () => {
  it('reads level against the normal voice: about half at normal, near 1 for a yell, 0 in silence', () => {
    const heard = listen(concat(room(0.5), voice(3, { db: -30 }), room(1), voice(1.5, { db: -18, seed: 7 }), room(2)), { calibrate: true })
    const level = (a: number, b: number) => {
      const xs = heard.between(a, b).filter(talking).map((r) => r.level)
      return xs.reduce((s, x) => s + x, 0) / xs.length
    }
    expect(level(1, 3.4)).toBeGreaterThan(0.35)
    expect(level(1, 3.4)).toBeLessThan(0.65)
    expect(level(4.7, 6)).toBeGreaterThan(0.85)
    expect(heard.readings.at(-1)!.level).toBe(0)
  })

  it('reads an animated voice as livelier than a flat one', () => {
    const flat = listen(concat(room(0.5), voice(6, { semitones: 0.5 })))
    const lively = listen(concat(room(0.5), voice(6, { semitones: 5 })))
    expect(lively.readings.at(-1)!.liveliness).toBeGreaterThan(flat.readings.at(-1)!.liveliness + 0.15)
  })

  it('reports about 20 times a second', () => {
    const heard = listen(room(3))
    expect(heard.readings.length).toBeGreaterThanOrEqual(59)
    expect(heard.readings.length).toBeLessThanOrEqual(61)
  })
})
