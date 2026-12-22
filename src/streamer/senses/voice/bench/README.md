# The voice meter's bench

How the voice meter's numbers were chosen, and how to check them again. Everything runs on one Mac with Chrome,
`sox` and macOS `say`.

## Run it

```sh
node src/streamer/senses/voice/bench/clips.mjs <clips>        # the clips and their manifests (about 40 s)
npx tsx src/streamer/senses/voice/bench/offline.ts <clips>    # the meter over the files, no browser (seconds)

npx vite build --outDir <dist> && npx vite preview --outDir <dist> --port 5431 --host 127.0.0.1
node src/streamer/senses/voice/bench/measure.mjs <clips> out.json   # Chrome's fake microphone, real time (8 min)
node src/streamer/senses/voice/bench/summarize.mjs out.json         # the tables below
node src/streamer/senses/voice/bench/echo.mjs <clips> music         # echo cancellation with the page playing
node src/streamer/senses/voice/bench/echo.mjs <clips> echo-mic echo-play
node src/streamer/senses/voice/bench/shots.mjs <clips> <shots dir>
```

The scorecard (verify-voice-r3's clips, offline, one table of every goal with a pass or a fail):

```sh
node src/streamer/senses/voice/bench/clips-r3.mjs <clips> <downloads>   # once; downloads: see clips-r3.mjs
npx tsx src/streamer/senses/voice/bench/table.ts <clips>                # about 20 s
```

The second scorecard (verify-voicefix-w3-r1's fresh clips: real shouts, fresh keyboards, 12 more BBC speakers):

```sh
node src/streamer/senses/voice/bench/clips-w3.mjs <clips> <downloads>   # once; downloads: sources-w3.txt
npx tsx src/streamer/senses/voice/bench/table-w3.ts <clips>             # four hop grids, a few minutes
```

Measure against a build, not the dev server: a hot reload re-runs the part page's effects, which stops the
microphone in the middle of a clip.

## The clips

Every clip opens with 1 s of room, a 1 kHz beep and 1.9 s of room. The measurement finds the beep in the meter's
hops, which lines the page's clock up with the file's.

| clip | what is in it |
|---|---|
| speech | a greeting, then 12 lines by 12 `say` voices at a normal level, some fast, with pauses |
| yell | one voice: a greeting, normal lines, a line 6 dB louder, a quiet line, and 5 yells (pitched up 3 to 5 semitones and driven into overdrive) |
| typing | a mechanical keyboard by the microphone (click, low "thock", release), a fast burst, then mouse clicks |
| music | game audio: a plucked chord, a square-wave chiptune over a bass, a slot jingle with coins, gunfire, a synth pad, an organ chord with tremolo |
| silence | a room with 60 Hz mains hum |
| quiet-normal, quiet-normal-low | one voice each: three quiet lines, then talk 18 dB louder, no calibration |
| talk-over | lines over the game music, then lines while typing |
| echo-mic, echo-play | lines over the music as the microphone hears them, and the music alone for the page to play |

The voices are synthetic. Three real recordings (LibriSpeech and GigaSpeech test clips) checked the pitch
statistics the tone test rests on. Real voices hold their pitch within 0.05 semitones on 6 to 25% of hop pairs,
and `say` voices on 4 to 26%. Through the whole meter, the real recordings read as talking for 85 to 94% of their
speech, with no false yells.

These clips proved too clean: the first version read their music as 0% talk and real game music as up to 47%. The
results after verify-voice-r1 use that check's clips and harness (real music, the game's own audio, real typing;
see `.drafts/streamer/notes/verify-voice-r1.md` and `fix-voice-r1.md`).

## How the meter decides

Rewritten twice after independent checks. verify-voice-r1 played real game music, real typing recordings and more
voices into the first version: real 8-bit music read as talking up to 47% of the time, a singing synth lead 98%,
and yells were missed or invented before calibration. verify-voice-r2 brought fresh voices and five more game
soundtracks: speech read as talking only 83% of its length, a chiptune lead that sings with vibrato 71%, single
bass notes in a drum track started talk, a one-word yell was never caught, and after calibrating, a quiet stretch
turned the normal voice into a yell. verify-voice-r3 found the four defects of the section below, each the trade of
an earlier round. The results sections below give the numbers before and after each round.

- **The room's floor** is the quietest 30 ms of the last 3 s. A fan, a hum, and the quiet between the notes of music
  playing from speakers all become floor; talk always has gaps between words, so it never does. A hop is active when
  it is 9 dB over the floor.
- **A gliding hop** is active, voiced (pitch 75 to 500 Hz, clarity 0.6 or more, and not a ring: 15 dB or more under
  the loudest hop of the last 50 ms, as a key's thock is as it decays from the click), and in a run of voiced hops whose
  pitch, over its last five hops (40 ms), glided 0.08 semitones a hop or more. A held note does not glide, even
  with a pitch tracker's zig-zag on it: real voices glide in about 80% of such windows, held notes in under 10%. A
  run whose mean pitch over 200 ms stays within 0.2 semitones of the 200 ms before is an instrument holding a note
  with vibrato, and none of the rest of it glides.
- **Music against voice** is a running sum of what each hop says, in log odds (music positive), leaking back to 0
  over 4 s while music sounds, 1.5 s while a voice does and 3 s in quiet, and kept within plus or minus 30. The
  weights are about the log odds measured on the bench clips, shrunk toward 0:

  | the hop | evidence | in speech | in music |
  |---|---:|---|---|
  | glides (and, in music, is 6 dB over the music's own level), where the sound is articulated | -1.5 | 22% of hops | 0.2 to 5% |
  | voiced, not gliding, where the sound is articulated | -0.7 | 28% | 3 to 14% |
  | voiced where the level ranged under 6 dB over the last half second (legato) | +0.5 instead | under 5% | a soft lead's first seconds |
  | in half a second of held pitches (40% of pairs within 0.05 semitones) | +0.5 | 2% | 5 to 21% |
  | on the semitone grid (resultant 0.45 over the last second) | +1 | 1% | 2 to 3% |
  | in a run that held its centre | +1 | 0.6% | 0.5 to 1.8% |
  | in a note held 400 ms (within 0.8 semitones, through other instruments' pitches, ended by 30 ms with no pitch) | +2 instead | 1 to 5% of voiced hops | 25 to 31% (a lead with vibrato) |
  | in 200 ms of unbroken voicing whose level stays within 3 dB (a drone) | +2 more | 1 to 3% of voiced hops | 24 to 94% (sound chips, held synths) |
  | odd harmonics only: even harmonics 20, 25, 30 dB under the odd ones (a square wave) | +0.5, +1.5, +2.5 more | 4, 2, 1% of voiced hops | 50 to 75% (chiptune leads) |
  | periodic but under the floor (a quiet music bed) | +0.5 | 1% | 8 to 13% |
  | active and unvoiced for 250 ms or more (drums, noise), within 12 dB of the loudest 150 ms of the last 2 s | +1.5 | 1% | 8 to 9% |

  Articulated: the 30 ms level ranged 9 dB or more over the last half second. Speech does in 95% of its half seconds
  (real and generated voices alike), game music's median is 7 dB, a soft legato lead's 6. Noise in a talker's pauses
  sits 17 dB under their voice at the median, drums 2 dB under the music's loudest.

  Over +10 the sound is music and no hop is voice. Under -10 it is a voice: every voiced hop within 8 semitones of
  the talker's pitch is voice, the flat middle of a word included, and talk starts on 4 voice hops instead of 5 (a
  one-word yell). New talk in a voice context also needs a hop within 10 dB of the normal voice, so the thock of a
  key pressed after a line does not count. In between, gliding hops are voice.
- **The harmonics** come from the analyser: Goertzel filters at the first six harmonics of the pitch over the last
  40 ms. The analyser looks for periods up to 1 kHz and reports a tone above 500 Hz as unvoiced, so a high note is no
  longer read as a voice an octave down.
- **Talk** starts on 5 voice hops in 100 ms whose pitch moved past a 0.15 semitone sliver, and ends 400 ms after
  the last voice hop. Outside a voice context, once a run is 60 ms long, has glided somewhere in it and averages a
  clarity of 0.7, its last six hops become voice at once, so talk can start on the first syllable; a key's resonance
  rings 50 ms at a clarity of 0.6 to 0.7 and does not.
- **Weak voicing** (clarity 0.5 to 0.6, the least the analyser reports) counts only in a voice context and once the
  talker's pitch is known: near their pitch and level it counts toward new talk, and while talking it continues talk,
  at their 2nd, 3rd or 4th harmonic too. Creaky and breathy talkers end and restart phrases on it, and a breathy
  voice's pitch is often read an octave or two up.
- **A yell** is talk whose 60 ms loudness stays 13 dB over the normal voice for 80 ms, whatever its pitch, counted
  from where the loud sound began (talk is often recognized 50 to 100 ms into a shout); or 8 dB over while the
  microphone clips. The margin counts from the loudest of the normal voice now, a floor (the calibrated normal
  voice, or before calibration -34 dBFS) and the player's recent talk: the 40th percentile of the level of the last
  8 s of talk spurts that held no yell, the spurt under way left out. So talk that was quiet for a while and turns
  normal again is not a yell, and a player who has been talking louder than they calibrated is judged against that
  talk. In a voice context a hop at a yell's level may sit up to 16 semitones above the talker's pitch (8 otherwise),
  since a shout rises that far.
- **Normal** is the median level of talk during "say hi to chat" (1.5 s of talk within 8 s), drifting with all talk
  over about half a minute after it. Before calibration it is the median of the last 3 s of talk at the usual pitch.

## Processing: all off by default

Measured on the first version of the meter; the choice stands.

Chrome applies the processing asked for, and reports it, on its fake microphone too (`applied` in each run). Echo
cancellation needs the page to play the sound it should remove, which `echo.mjs` does. It routes Chrome's output to
its fake device (`--disable-audio-output`), so nothing plays on the speakers.

- **Echo cancellation** removed smooth sounds completely (organ, pad, chord: from -26 to -85 dB). It cut the
  square-wave chiptune and the jingle only 8 to 12 dB, and the gated residue it left read as talking 24 to 51% of
  the time; with echo cancellation off the same music read 0%. With a player talking over loud echoed music, it
  raised talk detected from 53..60% to 70..75%, and talk falsely read in the music-only gaps from 8% to 22..31%.
- **Noise suppression** turned the decaying plucked chord into 10 to 12% talk (0% without).
- **Automatic gain** turned quiet-then-normal talk into 3 false yells (14 to 18% of the louder talk read as yelling).

## Where it fails

- **Music that starts within a second of talk** inherits the voice's context: a tune that begins half a second after
  a line reads as talk for about a second (11% of a 10 s excerpt, was 14 to 30%) before its own evidence wins.
  Music that starts after a longer pause, or plays under talk, is not affected.
- **The first second of music after silence** has little evidence either way: a quiet sound-chip drone with a
  jittering clock read as talk 25% of an 8 s excerpt when played alone, and a quiet singing chiptune lead 11%.
  Played on from music before it, both read under 10%.
- **Talk over music from speakers** is heard less: about 66% of each line with the music 10 dB or more under the
  voice. Game audio from speakers as loud as the voice fills the voice's dips, so it reads as music (0% talking, was
  18%). Headphones avoid all of this.
- **Before calibration**, a yell is judged against the learned normal voice but never against one quieter than
  -34 dBFS: a microphone 8 dB quieter than an ordinary one (normal voice at -43 to -48 on the meter) catches 2 of 12
  yells uncalibrated, 12 of 12 calibrated. "Say hi to chat" fixes it; see the decisions below. The other side of the
  same guess: a hot microphone's first loud word after quieter talk can still read as a yell (one in verify-voice-r3's
  16-voice speech clip: a first word at -18 dB after talk that set the normal voice at -37 dB; the 04f8665 meter
  yells there too).
- **A breathy voice** that the analyser finds little pitch in: an elderly talker's speech is periodic in only 35% of
  its hops, and a further 11% is periodic above 500 Hz (a formant ringing with no clear fundamental), which the meter
  cannot tell from a key's ring. It reads about 87% talking; a phrase start after a pause loses up to 150 ms.
- **Typing right after a line**: while the line's voice context lasts (about 2 s), a key's weak resonance at the
  talker's pitch can start talk: 1 start in 10 stretches of typing 0.3 s after a line (7.4% and 6 starts before).
- **Yells that are not louder than an emphatic line**: the builder's yell clip (+5.5 dB in peak, overdriven, beside a
  line spoken 5 dB louder) catches 2 of 5 uncalibrated and 3 of 5 calibrated (5 and 5 before). Only their pitch told
  them from the loud line, and pitch fires on stressed words in plain talk.
- **A text-to-speech voice with odd-only harmonics** (macOS Sandy) looks like a square wave to the harmonics test
  and loses a few lines' worth of talk. No human voice measured does this.
- **The first stressed words of louder talk**: a player who calibrates and then talks 6 dB louder can raise a yell on
  a stressed word in the first seconds, before their louder talk becomes the reference (4 of 10 real talkers; see the
  round-5 results). A short shout after quieter talk has the same level, so a level meter cannot tell them apart.
- **Articulated woodwind leads from cold**: a clarinet or a polyphonic folk tune that starts out of silence reads as
  talk for 1 to 2 s (up to 17% of a 14 s excerpt, 8 of 68 fresh excerpts over 10%). Its notes rise out of the quiet
  and scoop into pitch, as a smooth voice's first syllable does; every way of telling them apart that was tried also
  dropped real speech (round 5).
- **A deep, hoarse voice** with more aperiodic than periodic speech (Terry Wogan, BBC voice project: 29% of his speech
  hops clearly voiced, 42% aperiodic) reads 50 to 63% talking: his hoarse stretches count as drums. Not counting
  aperiodic sound during talk takes him to 70% but lets drums carry false talk on in music.
- **A mains hum that switches on** (or is there when the microphone starts) at 120 Hz with a pitch tracker's jitter
  can start talk once: 2 of 18 fresh keyboard stretches, where the hum is the recording's, not the keys'.

## Results after verify-voicefix-w3-r2 (fix round 5)

verify-voicefix-w3-r2 brought more fresh material (12 more BBC speakers, 17 Kevin MacLeod tracks with soft leads,
cicifyre's voice-acted shouts, Commons keyboards) and found three defects in round 4, plus two the base already had.
The scratch measurements and every variant tried are in `.drafts/streamer/notes/fix-voicefix-w3-r2.md`.

### Causes

- **Real talk 6 dB louder than its calibration raised yells** (5 of 10 runs). Once calibrated, the yell margin counted
  from the calibrated normal voice alone; it drifts toward louder talk only over half a minute. A talker 6 dB louder
  puts stressed words 13 to 17.6 dB over the calibration for 80 ms. Counting the margin also from the player's recent
  talk fixes the runs where the louder talk has lasted a few seconds. The rest are the first stressed words of the
  louder talk: measured over every yell set (`yprobe.mts`, `midspurt.mts` in the notes), they have the level of a
  short real shout after quieter talk, half of each fall mid-spurt and half start one, and neither pitch nor the
  energy over 1 kHz (+1.5 dB for the louder talk, +0.6 for the soldier's shouts, +5.5 for cicifyre's) separates
  them. Every context that cleared them (a median of the last 5 s, for one) missed 9 to 17 of 48 real short shouts.
- **Real shouts missed when talk never started in them** (found checking shouts on hop grids): in a voice context a
  hop more than 8 semitones from the talker's pitch is not the talker's, and real shouts rise 11 to 16 semitones over
  the actor's lines. Their runs are too short to start talk from cold, so a fifth of them were never talk, so never
  yells (40 of 48 on three of four grids).
- **Woodwind leads read as talk.** The articulation gate reads the level's range over the last half second, so a
  note that rises out of quiet counts as articulated for its first half second, and its attack's scoop as a glide:
  a clarinet note from cold took the sum to -13 and started talk; a loud passage after a quiet one took it from +27
  to -3 in 0.35 s. Then the voice context made every voiced hop voice. Asking for a fall inside the sound instead
  (a rise from silence is not a dip) took the fresh music from 8 to 3 excerpts over 10%, but real smooth speech from
  cold loses the same credit: cicifyre's lines then sat in a music context and 12 to 14 of her 54 shouts were missed;
  narrower versions (only plain voiced hops, or the rise credited once the sound dips within 400 ms) left the music
  as it was. Not changed: a missed shout or line is worse than a second of music read as talk.
- **A hoarse voice read far under 85%.** The noise rule (250 ms of active sound with no pitch, near the loudest of
  the last 2 s) is drums to the meter; Wogan's hoarse stretches are that, and they take the sum from -24 to +27 in
  0.3 s. Not counting them during talk, or inside a voice context, takes him from 50 to 70% but lets drums carry
  false talk on in music: the table's Apple Cider excerpt goes from 6% to 16%, music after a line one more over 10%.
  Not changed.

### What changed

- The yell margin counts from the loudest of the normal voice, the floor, and the 40th percentile of the last 8 s of
  talk spurts that held no yell (the spurt under way left out, so a yell that builds up is not its own reference).
- In a voice context a hop at a yell's level may sit up to 16 semitones above the talker's pitch (8 otherwise).
- Talk logic unchanged. Tests: a real talker going on 6 dB louder after calibrating raises no yell (2 before), and a
  short shout pitched far above the actor's lines is caught (missed before); fixtures from real hops, both failing on
  165695f.

### Scorecards, before and after (offline)

| | 165695f | now |
|---|---|---|
| fresh real talkers 6 dB louder after calibrating, runs with a yell (of 10, grids 0/3/5/7) | 5, 5, 5, 5 | 4, 4, 4, 4 |
| `table-w3.ts` calibrated real shouts under 0.5 s (of 48, by grid) | 45, 40, 42, 40 | 45, 48, 48, 48 |
| `table-w3.ts` goals met | 9 of 11 | 9 of 11 |
| `table.ts` goals met | 14 of 18 | 14 of 18 |
| fresh music alone over 10% (of 68), after a line (of 8), real speakers, generated speech | 8/8/6/8, 2/3/2/2, 89.7 to 90.9% | the same |
| fresh generated yells calibrated (64), cicifyre shouts, quiet then louder | all, 42 to 44 of 54, 0 | the same |

### In Chrome

The build on the part page with Chrome's fake microphone, one Chrome profile, the same clips on both builds
(verify-voicefix-w3-r2's `run.mjs` and `cscore.mjs`):

| | 165695f | now |
|---|---:|---:|
| Wogan, calibrated, then 6 dB louder: yells | 2 (+14.9, +15.0) | 0 |
| Bertolucci, Athill, Kahneman, Pinter, the same (verify-voicefix-w3-r2's run) | 7, 2, 2, 2 | 2, 1, 1, 2 |
| soldier shouts f-ryell-soldier-32b, calibrated: caught, false | 11/15, 0 | 12/15, 0 |
| soldier shouts f-ryell-soldier-38a, calibrated: caught, false | 14/15, 0 | 15/15, 0 |
| fresh generated speech: talking; starts within 200 ms | 94.8%; 14/16 | 95.1%; 14/16 |
| requests, network API calls or sockets after the click; page errors | 0 | 0 |

Bertolucci's two left are in his normal part, where his talk sits 5 dB over a calibration that caught a quiet start.
Screenshots: `.drafts/streamer/shots/wave3-voicefix/fix-r2/` (00 base, 01 now: the louder talker at 20 s, a yell then,
none now; 00 base, 03 now: the shout at 11.8 s, late talk and no yell then, "yell +16.5 dB" now).

## Results after verify-voicefix-w3-r1 (fix round 4)

verify-voicefix-w3-r1 brought material none of the earlier rounds used (real voice-acted shouts, three more Commons
keyboards, 12 more BBC speakers, 16 more `say` voices; `clips-w3.mjs`, `sources-w3.txt`) and found four defects in
round 3. Each had its own cause (scratch measurements: `.drafts/streamer/notes/fix-voicefix-w3-r1.md`).

### Causes

- **Short shouts missed once calibrated** (12 of 51). Talk is recognized 50 to 100 ms into a shout, and the 150 ms
  hold counted only from there, so it outlasted the shout's loud part. Measured, calibrated, as the most a segment's
  60 ms loudness stays over the normal voice for a hold (52 lines spoken 6 dB louder and 300 normal lines, against
  60 real shouts of 0.3 to 0.45 s):

  | hold | 30 ms | 50 ms | 80 ms | 100 ms | 150 ms |
  |---|---:|---:|---:|---:|---:|
  | louder and normal lines, the most | +11.0 | +10.9 | +10.4 | +10.0 | +8.8 |
  | real shouts, the least | +13.5 | +12.8 | +11.5 | +10.1 | +7.3 |

  A short hold separates them; 150 ms does not. A 13 dB margin held 80 ms from the loud sound's start catches 40 to
  45 of 48 shouts 14 to 20 dB over normal (the 04f8665 meter 39), with no yell on any louder line or real talker.
- **Keyboards read as talk** (11 to 35% of three fresh keyboards). A key's thock rings at 80 to 330 Hz with a clarity
  of 0.6 to 0.7 as it decays from its click, which the 0.6 bar admitted. Five hops of a ring started talk from cold,
  and a computer keyboard's resonances added voice evidence until the sum said voice. A ring sits 15 dB or more under
  the click 50 ms before it (15% of typing's voiced hops, 4% of real speech's), and a ring lasts 50 ms at 0.6 to 0.7
  where a vowel runs longer and clearer, so a run starts talk from cold once it is 60 ms long and averages 0.7.
- **False yells on plain talk into a hot microphone** before calibration. A -6 dBFS-peak line after a -20 one holds
  a 60 ms loudness near -22 dB for 150 ms, 14 dB over the -36 dB floor. At -34 none of the fresh lines yells, and
  an ordinary microphone's yells are still all caught (12 of 12); at -32 three of them are missed.
- **Real speakers under 85%** (a creaky voice 82%, a breathy one 75%). The losses were not phrase starts alone:
  `loss.mts` in the notes splits a creaky talker's 18% into 12% at phrase starts and 6% of dropouts, a breathy one's
  28% into 11%, 12% and 5% of whole phrases missed. Both end and restart phrases on voicing with a clarity of 0.5 to
  0.6, which the labeller (`vad.py`, any period in range over 0.5) counts as speech. The breathy voice is periodic in
  only 35% of its hops, often read an octave or two up, and in 11% more periodic only above 500 Hz.

### What changed

- A yell is 13 dB over the normal voice held 80 ms, counted from where the loud sound began, while talking.
- A periodic hop 15 dB or more under the loudest of the last 50 ms is a ring, not voice. From cold, a run of voiced
  hops starts talk once it is 60 ms long, has glided in it and averages a clarity of 0.7.
- Weak voicing (clarity 0.5 to 0.6): in a voice context, once the talker's pitch is known, a hop near their pitch and
  level counts toward new talk, and while talking it continues talk, at their 2nd, 3rd or 4th harmonic too.
- Before calibration the yell margin counts from at least -34 dB (was -36).
- Tests: the three yell tests that round 3 raised are back at their original levels (+12 dB calibrated, the one-word
  yell at -18 dBFS, +12 dB uncalibrated). The lean-in test's stressed syllables go from 6 to 4 dB over its line: at
  6 dB a stressed syllable is 12 dB over the normal voice for 200 ms, the same as the one-word yell's word, which no
  level meter can call a yell while calling the syllable none. Every real louder line measured holds at most +10.4 dB
  for 80 ms, and the 04f8665 meter still yells on the 4 dB version. A margin counted from the last second of talk
  told them apart but missed yells that build up (2 of 12 ordinary-mic yells), so it was dropped.

### Scorecards, before and after (offline)

`table-w3.ts` on verify-voicefix-w3-r1's clips, each read on four hop grids (the audio delayed 0, 3, 5 and 7 ms; a
goal passes only on all four):

| | goal | a831a69 | now |
|---|---|---|---|
| calibrated real shouts under 0.5 s, 14 to 20 dB over normal (of 48) | 80%, as 04f8665 | 10, 10, 9, 12 | 45, 40, 42, 41 |
| calibrated real yells over a second | all | 27/27 | 27/27 |
| calibrated real louder lines and elsewhere: yells | 0 | 0 | 0 |
| calibrated generated yells (16 runs) | all, 0 false | 80/80, 0 | 80/80, 0 |
| fresh keyboards alone (22 stretches): talk starts | 0 | 27, 16, 10, 16 | 0, 0, 1, 3 |
| typing 0.3 s after a line: talk starts (10 stretches) | | 6, 6, 6, 9 | 1, 0, 0, 1 |
| uncalibrated plain talk, peaks cycling -6 to -20 dBFS: yells | 0 | 2, 2, 2, 2 | 0 |
| uncalibrated quiet then louder (9 runs); calibrated long quiet: yells | 0 | 0 | 0 |
| uncalibrated generated yells, normal voice at -24 and -30 dB (of 40) | | 34, 34, 36, 35 | 35, 35, 35, 34 |
| real speakers each (12 BBC voices): the lowest | >= 85% | Corbett 76.0, 70.0, 76.1, 78.7 | Corbett 87.0, 75.8, 79.4, 81.0 |
| real speakers' plain talk: yells | 0 | 0 | 0 |
| generated speech (16 voices) | > 90% | 93.9 to 95.3% | 94.5 to 95.4% |
| goals met | | 7 of 11 | 9 of 11 |

The keyboard starts left are a computer keyboard's resonance (311 to 335 Hz, clarity 0.63 to 0.85 averaging 0.71,
falling 13 dB in 60 ms) on two of the grids. Asking the first 60 ms of talk not to fall 10 dB removed them but also
missed short shouts, whose run falls as fast after its peak, so it was not done.

`table.ts` on verify-voice-r3's clips: 14 of 18 goals before and after. Lines of Code alone 7.1% to 6.4%; real
speakers under 90% still 3, but the lowest goes from 82.2% (Brydon) to 86.8% (Brydon 87, Minchin 89, Bailey 89);
talk starts 16/16 within 200 ms, median 65 to 70 ms; music after a line 2 over 10% (11.0%) as before; quiet-mic
yells before calibration 2 of 12 as before.

### In Chrome

The build on the part page with Chrome's fake microphone, one run per clip, one Chrome profile (verify-voicefix-w3-r1's
`run.mjs` and `score.mjs`), against that check's own Chrome numbers for a831a69:

| | a831a69 | now |
|---|---:|---:|
| calibrated real shouts, f-ryell-soldier-32a (the pre-round-3 build: 13/15) | 6/15 | 14/15, twice |
| calibrated real shouts, f-ryell-soldier-26b | 6/15 | 10/15 |
| yells on lines spoken 6 dB louder, and false yells | 0 | 0 |
| fresh keyboards, f-typing3 (12 stretches) | 12 starts, Soft laptop 31 to 35% | 0 starts, 0% |
| fresh keyboards, f-typing (10 stretches) | 6 starts, up to 13.8% | 1 start (Keyboard noise at -4 dBFS, 3.3%) |
| plain talk with peaks cycling -6 to -20 dBFS, uncalibrated: yells | 4 | 0 |
| the same: talking; starts within 200 ms | 94.7%; 14/16 | 95.2%; 13/16 |
| creaky real speaker (Brydon) | 82.3% | 86.9% |
| breathy real speaker (Corbett) | 81.5% | 81.7% |
| requests, network API calls or sockets after the click; page errors | 0 | 0 |

The notice was on screen before the click and at `getUserMedia` in all 7 runs. Screenshots:
`.drafts/streamer/shots/wave3-voicefix/fix-r1/` (01, 01c: short shouts' yells in the log and in orange in the history,
the bar past the yell mark; 02, 03: the soft laptop and computer keyboards "Not a voice" with no talk start; 04: the
hot-microphone line "Talking" with no yell; 05, 06: the breathy and the creaky voice "Talking").

### Not met: a breathy voice on every hop grid

The browser's 10 ms hops start wherever its audio does, and a voice near a threshold reads differently on another hop
grid. The breathy talker reads 87.0% with the clip's own grid and 75.8 to 82.3% with it delayed 2 to 8 ms (a831a69:
70.0 to 80.6%), so about 81% on average, as in Chrome. Its phrases hang on hops the pitch tracker reads as periodic
only above 500 Hz or an octave or two up, and on each grid a different few of them cross the thresholds. Letting
any clearly periodic hop continue talk read it 88% on the clip's own grid, but read typing right after a line as talk
(42% of one stretch), so it was not done. The creaky talker reads 85.5 to 88.6% on every grid. `table-w3.ts` reads
every clip on four grids for this reason: tuning on one grid overstated this voice by 6 points.

## Results after verify-voice-r3 (fix round 3)

### The premise the four defects shared

Each earlier round traded one defect for another because every test rested on one premise: **a moment of sound
decides.** Talk summed each 10 ms hop's pitch movement as independent evidence; a yell was a 60 ms loudness 8 dB over
the median voice, traded against a pitch rise at that moment. Tested on the real recordings (`table.ts`, the scratch
measurements in `.drafts/streamer/notes/build-voicefix-w3.md`):

- **Talk.** The hops of one sliding note are not independent: a soft lead's first 100 ms took the sum to -8.5 and
  0.8 s to -28, and in a voice context each plain voiced hop added more voice evidence, so it held itself for 3.5 s
  (defect 1). The reverse in a real talker's noisy pause: 250 ms of room noise counted as drums took the sum from -11
  to +30 in 0.2 s and lost the next phrase (defect 4, 11% of Brydon's speech). Real voices also put 12 to 20% of their
  speech at a pitch clarity of 0.5 to 0.7, which the 0.7 bar dropped. What does separate speech from a lead over half
  a second is articulation: the level dips 9 dB or more (speech's 5th percentile 8.9 dB; game music's median 7, the
  soft lead's 6).
- **Yell.** On the yell clips, calibrated, ordinary lines' loudest 60 ms reach +3.5 to +7.3 dB over the median voice
  with pitch accents of up to +7 semitones; the line spoken 6 dB louder +8.2 to +11.3 dB at +1.9 to +3.0 semitones;
  yells +18.8 to +24.8 dB. Real talkers' plain conversation reaches +10.3 dB, and calibrated on their own first 1.5 s,
  4 of 11 raised false yells (7 in 240 s; nobody had looked). The pitch at a moment is intonation, not a yell, and an
  8 dB margin sits inside stress (defect 3). Before calibration the same test needed an absolute floor, which made a
  yell depend on the microphone's gain (defect 2).

### What changed

- Voice evidence counts only where the sound is articulated; half a second of voicing that never dips is music.
- Voiced clarity 0.7 to 0.6. Noise is drums only within 12 dB of the loudest sound of the last 2 s.
- A yell is loudness held: 13 dB over the normal voice for 150 ms, no pitch term (any margin from 10 to 16 dB separates
  real stress from the yells; 13 sits in the middle). Before calibration, from the louder of the learned normal and
  -36 dB.

### Scorecard, before and after (`table.ts`, offline)

| | goal | before | after |
|---|---|---:|---:|
| D1 Lines of Code @117 s alone (soft lead from cold) | talking < 10% | 20.7% | 7.1% |
| D1 the same 0.5 s after a spoken line | < 10% | 19.5% | 11.0% |
| D2 uncalibrated yells, quiet mic (-22, -26, -28 dBFS) | 12/12 | 1/12 | 2/12 |
| D2 uncalibrated band of mic gain (all yells, no false yell) | | 0 to 0 dB | 0 to +4 dB |
| D3 calibrated line 6 dB louder: yells | 0 | 3 | 0 |
| D3 calibrated real talkers, plain talk: yells | 0 | 7 | 0 |
| uncalibrated real talkers: yells | 0 | 0 | 0 |
| D4 real speakers under 90% (of 11) | 0 | 5, lowest 69% | 3, lowest 82% |
| typing alone (15 stretches) | 0% | 0% | 0% |
| game music alone (56 excerpts) | each < 10% | 1 over (20.7%) | 0 over (max 7.1%) |
| game music 0.5 s after a line (10) | each < 10% | 1 over | 2 over (11.0%) |
| generated speech (16 voices, 13 languages) | > 90% | 96.5% | 96.4% |
| talk start after a pause | 16/16 within 200 ms | 16/16, median 71 ms | 16/16, median 65 ms |
| quiet then 12/18/24 dB louder, uncalibrated (12) | 0 yells | 0 | 0 |
| calibrated, 25 s quiet then normal | 0 yells | 0 | 0 |
| calibrated yells caught (6 x 4) | 24/24 | 24/24 | 24/24 |
| uncalibrated yells, ordinary mic (3 x 4) | 12/12 | 12/12 | 12/12 |
| goals met | | 9 of 18 | 14 of 18 |

### In Chrome

The build on the part page with Chrome's fake microphone fed verify-voice-r3's clips (its `run.mjs` and `score.mjs`,
one Chrome profile, 24 runs), against that check's own Chrome numbers:

| | verify-voice-r3 | now |
|---|---:|---:|
| Lines of Code @117 s alone, talking | 20.4%, 22.9% | 6.8% |
| the same 0.5 s after a line; Happy Adventure after a line | 14.0%; 7.0% | 11.5%; 4.5% |
| uncalibrated yells, quiet mic (Tara -22, Junior -26, Kathy -28) | 1/4, 0/4, 0/4 | 2/4, 0/4, 0/4 |
| calibrated runs with a false yell on the louder line | 3 of 6 | 0 of 4 (16/16 yells caught) |
| real speakers under 90%; overall | 6 of 11, lowest 73%; 90.2% | 2 of 11, lowest 82%; 93.5% |
| generated speech; starts within 200 ms | 96.7%; 16/16 | 96.5%; 16/16, median 69 ms |
| typing; silence | 0%; 0 starts | 0%; 0 starts |
| quiet then louder (2 runs), calibrated long quiet: yells | 0 | 0 |
| game music (Great Boss quiet, Orbital, Apple Cider) | | 2.9, 2.9, 8.6% |
| requests, API calls or sockets after the click | 0 | 0 |

Screenshots: `.drafts/streamer/shots/voice/fix-w3/` (the soft lead "Not a voice" after its first second, the louder
line "Talking" with no yell, a calibrated quiet-mic yell "Yelling", the same yell uncalibrated "Talking", a deep creaky
voice "Talking").

### Decisions: the goals that cannot both be met

- **Quiet-mic yells before calibration (D2) against no false yells on quiet-then-loud talk.** A level meter must guess
  the microphone's gain until "say hi to chat". Shifting every hop by a few dB shows each rule serves one band of
  gains: all ordinary-mic yells caught, and no false yell on quiet-then-loud talk or real talkers. The quiet-mic clips
  sit 8 dB under the ordinary ones, and a quiet mic's yells hold the same levels as a hot mic's normal voice after quiet
  talk. A floor of -42 dB catches 11 of 12 quiet-mic yells and false-yells on quiet-then-loud talk from +4 dB up; no
  floor false-yells at every gain. A false yell is the worse mistake before calibration, so the band stays at the
  ordinary microphone, now 4 dB wide instead of 0. The gear check's calibration catches the quiet mic's yells.
- **Music after a line against talk's carry-over.** About a second of music right after a line still reads as talk,
  from the voice context that keeps a line's pauses and flat vowels as talk. A missed moment of talk is the worse
  mistake, so the carry-over stays.
- **Real speakers (D4).** Three remain under 90% (Brydon 82, Minchin 89, Bailey 89). Each phrase start costs 80 to
  100 ms against voicing labels that start 50 ms before voicing, a ceiling near 94% for a speaker of short phrases.

## Results after verify-voice-r2 (Chrome, M4 Max)

The verifier's harness (`run.mjs`, `score.mjs` in its scratchpad: Chrome's fake microphone into the part page, real
time, default processing) on its own clips, which nobody had tuned on, before (its report) and after. The voices
are 12 `say` voices nobody had used; the real speech is interviews from Wikimedia Commons; the music is five game
soundtracks from Commons, loud, 14 dB quieter, and through a small room.

| clip | before | now |
|---|---:|---:|
| 12 `say` voices, talking / talk-start median / within 200 ms | 83.3% / 133 ms / 9 of 12 | 91.9% / 91 ms / 10 of 12 |
| real interviews, talking (Norton, Stallman) | 83, 70% | 93, 90% |
| 12 one- and two-word exclamations, talking | 66% | 75% |
| game music, talking (SuperTux, Hedgewars, Frozen Bubble, Pixel Dungeon, MOTORSLICE) | 0, 0, 18, 71, 0% | 0, 0, 0, 5, 0% |
| the same, 14 dB quieter | 0, 35, 9, 61, 0% | 0, 4, 0, 7, 0% |
| the same through a small room | 0, 7, 13, 70, 0% | 0, 0, 3, 4, 0% |
| Gacha Gamblor (loud, quiet), Deadwatch, Gacha Gamblor in a room, talking | 6, 6, 0, 6% | 0, 3, 0, 0% |
| real typing, talking (five stretches) | 0 to 3% | 0% |
| calibrated, then 35 s of quiet talk, then normal talk: false yells | 1 | 0 |
| yells caught calibrated (two voices) | 4/5, 3/5 | 5/5, 5/5 |
| yells caught uncalibrated | 3/5, 2/5 | 4/5, 2/5 |
| false yells in the yell clips | 0 | 0 |
| requests after the microphone opened | 0 | 0 |

Material held out from every round, offline (`fix-voice-r2` notes): 10 more `say` voices, some pitch-shifted, read
86% -> 92% talking; six more Spoken Wikipedia speakers 83% -> 89%; a sound-chip Tetris, a flute, two more game
themes 0 to 41% -> 0 to 8%; typing half a second after a line 0 to 7% -> 0%; music half a second after a line
0 and 25% -> 30 and 31% (the weakness above). The analyser and meter use 0.5 to 0.7% of one M4 Max core, from 0.3%.

## Results after verify-voice-r1 (Chrome 158, M4 Max)

The verifier's harness (`run.mjs`, `score.mjs`: Chrome's fake microphone into the part page, real time, default
processing) on its own clips, against the first version. Real music is five 8-bit and synth pieces from Wikimedia
Commons; the score and the sounds are the game's own, rendered from the repository; typing is five recordings of
real keyboards from Commons. The synthetic voices are `say`, the real ones LibriSpeech and GigaSpeech test clips.

| clip | first version | now |
|---|---:|---:|
| real music, talking (5 pieces) | 32, 0, 36, 4, 21% | 0, 0, 9, 0, 0% |
| the same 18 dB quieter | 33, 0, 37, 7, 20% | 0, 0, 9, 0, 0% |
| Civilatum's score, talking (calm, busy, fire, evening) | 10, 36, 16, 7% | 0, 0, 0, 5% |
| Gacha Gamblor's sounds alone, talking | 0% | 6% |
| Gacha Gamblor over the score, talking | 54% | 27% |
| Deadwatch's shots, talking | 0% | 0% |
| synth lead with vibrato, talking | 98% | 8% |
| real typing, talking (Keychron, keyboard noise, laptop, computer, Model M) | 0, 0, 3, 3, 7% | 0, 0, 0, 0, 0% |
| 14 `say` voices, talking / talk-start median | 91.5% / 79 ms | 87% / 90 ms |
| real voices, talking | 93, 98, 92% | 93, 91, 88% |
| quiet then normal, no calibration: runs with a false yell | 9 of 11 | 0 of 11 |
| yells caught with no calibration (two clips) | 3/5, 3/5 | 5/5, 5/5 |
| yells caught calibrated; false yells | 5/5, 5/5; 0 | 5/5, 5/5; 0 |
| "Not a voice" in the pauses after lines (speech clip, part page) | 93 of 229 samples | 6 of 232 |
| requests after the microphone opened | 0 | 0 in 24 runs |

Ten more real speakers (Spoken Wikipedia, the first 16 s of each, many microphones) read as talking 83% of their
speech offline, against 86% for the first version. With real music 12 to 14 dB under them they read 66 to 77%,
and talk starts about 0.4 s into a line: the cost of the music tests, measured in the section above.

## Results of the first version (measure.mjs, Chrome 158, M4 Max)

The share of each kind of sound read as talking, per processing setting ("raw" is the default: all off), and the
share read as yelling with no calibration. Onsets are from the start of each voice after a pause to the talk-start
event, in audio time; readings then reach the page in 20 ms blocks (delivery jitter p50 10 ms, p95 14 to 20 ms).
With the calibration and the default settings the yell clip reads 49% of its yells as yelling, catches 5 of 5,
and reads no yelling in normal or louder talk.

| sound | talking (raw) | talking (ec) | talking (ec+ns) | talking (ec+ns+agc) | yelling (raw) |
|---|---:|---:|---:|---:|---:|
| speech · speech | 89% | 89% | 89% | 91% | 0% |
| yell · speech | 79% | 79% | 79% | 79% | 0% |
| yell · yell | 85% | 90% | 86% | 86% | 34% |
| yell · loud | 95% | 97% | 91% | 91% | 0% |
| yell · quiet | 96% | 98% | 96% | 96% | 0% |
| typing · typing:keyboard | 0% | 0% | 0% | 0% | 0% |
| typing · typing:fast keyboard | 0% | 0% | 0% | 0% | 0% |
| typing · typing:mouse | 0% | 0% | 0% | 0% | 0% |
| music · music:chord-bed | 0% | 0% | 10% | 12% | 0% |
| music · music:chiptune | 0% | 0% | 0% | 0% | 0% |
| music · music:slot-jingle | 0% | 0% | 0% | 0% | 0% |
| music · music:gunfire | 0% | 0% | 0% | 0% | 0% |
| music · music:synth-pad | 0% | 0% | 0% | 0% | 0% |
| music · music:organ | 0% | 0% | 0% | 0% | 0% |
| silence · silence | 0% | 0% | 0% | 0% | 0% |
| quiet-normal · quiet | 97% | 98% | 98% | 98% | 0% |
| quiet-normal · speech | 96% | 96% | 96% | 97% | 0% |
| quiet-normal-low · quiet | 91% | 93% | 93% | 93% | 0% |
| quiet-normal-low · speech | 87% | 87% | 86% | 86% | 3% |
| talk-over · speech:music | 71% | 76% | 67% | 75% | 0% |
| talk-over · speech:typing | 96% | 95% | 95% | 95% | 0% |

| clip | setting | calibrated | talk onset median / p90 / max (ms) | yells caught | false yells |
|---|---|---|---|---:|---:|
| speech | raw | no | 82 / 169 / 327 | 0/0 | 0 |
| speech | raw | yes | 82 / 169 / 327 | 0/0 | 0 |
| speech | ec | no | 78 / 229 / 347 | 0/0 | 0 |
| speech | ec | yes | 91 / 337 / 466 | 0/0 | 0 |
| speech | ec+ns | no | 77 / 189 / 327 | 0/0 | 0 |
| speech | ec+ns | yes | 73 / 219 / 337 | 0/0 | 0 |
| speech | ec+ns+agc | no | 73 / 219 / 337 | 0/0 | 0 |
| speech | ec+ns+agc | yes | 73 / 219 / 337 | 0/0 | 0 |
| yell | raw | no | 85 / 121 / 362 | 4/5 | 0 |
| yell | raw | yes | 85 / 121 / 362 | 5/5 | 0 |
| yell | ec | no | 85 / 131 / 372 | 3/5 | 0 |
| yell | ec | yes | 85 / 121 / 362 | 4/5 | 0 |
| yell | ec+ns | no | 85 / 121 / 362 | 3/5 | 0 |
| yell | ec+ns | yes | 85 / 121 / 362 | 5/5 | 0 |
| yell | ec+ns+agc | no | 85 / 121 / 362 | 3/5 | 1 |
| yell | ec+ns+agc | yes | 85 / 121 / 362 | 2/5 | 1 |
| quiet-normal | raw | no | 71 / 143 / 143 | 0/0 | 0 |
| quiet-normal | ec | no | 67 / 143 / 143 | 0/0 | 0 |
| quiet-normal | ec+ns | no | 71 / 143 / 143 | 0/0 | 0 |
| quiet-normal | ec+ns+agc | no | 65 / 133 / 133 | 0/0 | 3 |
| quiet-normal-low | raw | no | 76 / 834 / 834 | 0/0 | 1 |
| quiet-normal-low | ec | no | 76 / 834 / 834 | 0/0 | 1 |
| quiet-normal-low | ec+ns | no | 140 / 834 / 834 | 0/0 | 1 |
| quiet-normal-low | ec+ns+agc | no | 140 / 834 / 834 | 0/0 | 2 |
| talk-over | raw | no | 87 / 1553 / 1553 | 0/0 | 0 |
| talk-over | ec | no | 77 / 763 / 763 | 0/0 | 0 |
| talk-over | ec+ns | no | 87 / 112 / 112 | 0/0 | 0 |
| talk-over | ec+ns+agc | no | 77 / 773 / 773 | 0/0 | 1 |

40 runs; network requests after the microphone opened: 0; page errors: 0.
