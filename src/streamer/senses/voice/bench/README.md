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

Rewritten after an independent check (verify-voice-r1, 2026-12-14) played real game music, real typing
recordings and more voices into the first version. The first version read real 8-bit music as talking up to 47%
of the time, a singing synth lead 98%, and missed or invented yells before calibration. "Results after
verify-voice-r1" below gives the numbers before and after.

- **The room's floor** is the quietest 30 ms of the last 3 s. A fan, a hum, and the quiet between the notes of music
  playing from speakers all become floor; talk always has gaps between words, so it never does. A hop is active when
  it is 9 dB over the floor.
- **A voice hop** is active, voiced (pitch 75 to 500 Hz, clarity 0.7 or more), and in a run of voiced hops whose
  pitch, over its last five hops (40 ms), glided 0.08 semitones a hop or more. A held note does not glide, even
  with a pitch tracker's zig-zag on it: real voices glide in about 80% of such windows, held notes in under 10%.
  When a run first glides, its last five hops become voice at once, so talk can start on the first syllable.
- **A run that holds a centre is an instrument.** When a run's mean pitch over 200 ms stays within 0.2 semitones of
  the 200 ms before, none of the rest of that run is voice. That is a vibrato around a held note; speech never holds
  a centre that long while voiced.
- **Music context** blocks every voice hop while either test says music is sounding. Both tests listen to every
  periodic hop over -65 dBFS, floor or not, so music that has become the floor still counts as music.
  - *Held pitch*: 40% or more of the voiced hop pairs of the last half second held their pitch within 0.05
    semitones. Real voices hold 6 to 25%; game music 74 to 90%.
  - *Semitone grid*: the voiced pitches of the last second, as phases on a one-semitone circle, agree (resultant
    0.45 or more). Notes of a tune sit on the grid: 66 to 90% of music hops pass. A voice glides through every
    pitch in between: 0 to 4% of clean speech hops pass.
- **Talk** starts on 5 voice hops in 100 ms whose pitch moved past a 0.15 semitone sliver, and ends 400 ms after
  the last voice hop.
- **A yell** is talk 8 dB over the normal voice for 150 ms (9 before calibration), pitched up 2 semitones over the
  usual pitch; or clipping; or 14 dB over. The pitch now is the median of the last 150 ms, short enough to see a
  one-word yell while it lasts. Before calibration the margin counts from the louder of the learned normal and an
  ordinary voice (-30 dBFS), so talk that was quiet and turns normal is not a yell.
- **Normal** is the median level of talk during "say hi to chat" (1.5 s of talk within 8 s). Before that it is the
  median of the last 3 s of talk at the usual pitch.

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

- **Gacha Gamblor over the game's score** still reads as talking about a quarter of the time (from about half).
  The peg ticks break up the held notes and the grid, so the music tests lose their evidence, and a note that bends
  into its pitch passes for a syllable. Keeping the music verdict alive for 300 ms after it was last seen brought
  this to 13%, but cut clean real speech from 83% to 75%, so it is not done.
- **Talk over music from speakers** is heard later and a little less: talk starts about 0.4 s into a line instead
  of under 0.2 s, because the music before it still sounds like music for a moment. Headphones avoid all of this.
- **The first note after silence** can start one short talk spurt: neither music test has heard anything yet.
- **A flat, distorted shout** (one of the synthetic yells: monotone, overdriven until its voicing breaks up) may not
  read as talk, and so not as a yell.
- **Before calibration**, a quiet setup (a normal voice under about -39 dBFS) gets no yells, and a loud setup that
  starts with quiet talk can still read its first normal line as a yell. "Say hi to chat" fixes both.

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
| Overlock's shots, talking | 0% | 0% |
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
