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

## How the meter decides

- **Talking** needs voice hops: over the room by 9 dB, voiced (pitch 75 to 500 Hz, clarity 0.7 or more), inside a
  run of 5 hops (50 ms) whose pitch glides and whose level holds within 12 dB, and not a tone. Keyboard thocks
  reach clarity 0.65 and die away 20 to 35 dB in 50 ms. Talk starts on 5 voice hops in 100 ms and ends 400 ms
  after the last one.
- **A tone** is a half second in which 40% or more of the voiced hop pairs held their pitch. Real voices hold 6 to
  25%; game music holds 74 to 90%. A run that starts with its pitch inside a 0.15 semitone sliver does not start talk.
- **A yell** is talk 8 dB over the normal voice for 150 ms, pitched up 2 semitones; or clipping; or, once calibrated,
  14 dB over. Without the pitch rule a line 6 dB louder than normal read as yelling 30% of its length.
- **Normal** is the median level of talk during "say hi to chat" (1.5 s of talk within 8 s). Before that it is the
  median of the last 3 s of talk at the usual pitch, reset at once by a jump of 12 dB at the same pitch.

## Processing: all off by default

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

Music played through a room is the weak case. With `sox reverb 60` and no echo cancellation, the chiptune read
as talk 18% of the time; with `reverb 90`, 41%. At 15 dB under the voice, it read 16% (49% with echo cancellation).
Reverb blurs the held notes the tone test looks for. A next feature, not built: the share of active hops that are
voiced in each second. Real speech has unvoiced consonants (never above 0.84 in the three recordings), while music
sits at 0.88 to 1.0. The `say` voices reach 0.98, though, so it needs real players' recordings before it can be
trusted. Until then, the game should recommend headphones.

## Results (measure.mjs, Chrome 158, M4 Max)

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
