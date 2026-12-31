import type { ShoutOutcome } from '../../../content/chat'

/** Every number chat runs on (stream.md sections 6 and 7, economy.md's events). Starting values for the balance bot. */
export const CHAT = {
  // ---- the feed: 1 + viewers / 36,000 lines a second, at most 3.5, plus bursts and reactions. A dozen to two dozen lines
  // fit the column, and one has to stay long enough to be read. ----
  logMax: 150,
  linesBase: 1,
  viewersPerLine: 36_000,
  linesMax: 3.5,
  linesMin: 0.6, // a dying chat still mutters
  linesByMood: [0.7, 0.85, 1, 1.2], // a bored chat types less, a hyped one more
  /** Names have this many colours (the view's palette). */
  hues: 14,
  /** Share of chatters drawn from the written handles, and of the rest the share named after themselves. */
  writtenHandles: 0.35,
  firstNames: 0.4,

  // ---- sentences: what is not an emote. They are what a player reads, so there are never more than he can. ----
  /** In any second, however big the crowd: emotes carry the speed. Fewer while cards leave the column little room. */
  sentencesPerSec: 3,
  /**
   * One stays this long at least, whatever comes after it: until then no more rows come than the column has, which is
   * this many (at 1280x720, its smallest) less the ones that an ask takes, a rainbow name to shout out, and a donation
   * large enough to stand at the top for a while (ui/windows/chat/donations.ts).
   */
  readSec: 2.3,
  rows: 20,
  rowsLeast: 5,
  askRows: 8,
  nameRows: 3,
  bigDono: { from: 1000, sec: 6, rows: 5 },
  rowLetters: 40, // in a row
  emoteRows: 1.6, // emotes alone in a line are drawn large
  /** The feed's own: this share of its lines, and no more than this many a second. The rest is left to reactions. */
  talkShare: 0.6,
  talkPerSec: 1.8,
  /** A line rests a minute and a half before anybody types it again; the ones about Deadwatch's return, sooner. */
  restSec: 93, // and it is on its way for up to three
  /**
   * One of four words and more rests for six days: two of three newcomers wrote down which jokes they had heard before (2026-12-29). The pools hold: as many are
   * said a day as with two.
   */
  longRestSec: 2160,
  /** Once everything about what is on has been said today, this share of what would come round again is small talk. */
  againShare: 0.5,
  excitedRestSec: 45,
  /** This share of the sentences is about nothing on the stream: more of them the duller it is. */
  anytime: { hyped: 0.12, fine: 0.27, bored: 0.42, leaving: 0.25 },
  /** Of those, the ones somebody answers, and how long the answer takes. */
  /** Once his game is out: so much of what they say of themselves is about that. */
  ofFame: 0.55,
  exchanges: 0.35,
  replyDelay: [1.2, 2.8] as const,
  /** After he talked, for this long, this share is about what he said. */
  talkedSec: 5,
  talkedShare: 0.18,
  /** On day 1, until his first word, this share wonders whether he has a voice, for this long; then a third of it. */
  unheardSec: 40,
  unheardShare: 0.7,
  /** Interest that climbs this many points a second makes a bored chat a fine one, and so does a stream's first moment. */
  climbing: 0.15,
  helloSec: 12,
  /** With a whole Deadwatch excitement, this share of the lines about it is about its return; less as it wears. */
  excitedShare: 0.75,
  helloLines: 10, // chatters who answer the first one to see him back at a whole one
  reliefSec: 75, // of play since he came back, chat cannot believe it; then it asks for more
  newPlaceSec: 45, // of Deadwatch in a day, chat looks round where the tram has stopped
  fedUnder: 0.3, // with less of it left than this, chat has had its fill
  /** This share of the lines about Gacha Gamblor is about the stake, when it is small or big for the channel. */
  stakeShare: 0.35,
  /** Viewers a chat needs to gasp at a big ball, and how often it does when one lands for less than it cost. */
  stakeCrowd: 25_000,
  stakeLanded: 0.3,
  /** Once the game can be published, this share is one wish, whatever is on: no more than its lines last for (restSec). */
  shipShare: 0.65,
  /** This share of the lines about the code is about what Claude builds just now, and about Fast while it is on. */
  workShare: 0.45,
  /** While a guest is here, this share of lines is about them: more at first, when nobody calls the stream dead either. */
  guestShare: 0.2,
  guestHelloShare: 0.6,
  guestHelloSec: 20,

  // ---- the moments that own chat (stage.ts) ----
  stageShare: 0.6, // of its lines are sentences
  stageFirst: 3, // lines that say what it is, in its first second
  quietWave: 0.7, // the size of the wave that opens a quiet one
  /**
   * A loud one breathes: so many seconds of a wall, and then it thins out until the next, so that what people say about it
   * can be read.
   */
  wall: { sec: 2, every: 5, size: 3 },
  /** A guest who drops in has chat to himself this long: a wall, what everybody sees, and the wall again. */
  arriveSec: 7,
  /** Whoever wanted something of him during a loud one comes after it, one by one: seconds until an ask, and a name. */
  askAfterSec: 3,
  nameAfterSec: 8,
  /** Chat stays on a big win once its show is over, on a fall and on a playtest's result this long, on a stumble for less. */
  holdSec: 10,
  stumbleSec: 5,
  /** Metres under which the mouse's fall is small and from which it is big, and how many in a playtest are often. */
  fall: { small: 3, big: 6, often: 3 },
  /** The mouse on top has chat to itself until the playtest's result, at most this long. */
  goalSec: 6,
  /** A beat of the last game's ending is news for so long at most. */
  beatSec: 14,
  /** One of his first two bugs has chat this long, or until he reports it. */
  bugSec: 14,

  // ---- it hears him (heard.ts) ----
  /** Viewers who answer a thing he talks about, and how soon. */
  answers: [2, 4] as const,
  answerDelay: [0.3, 1.5] as const,
  /** What a guest says is answered within two seconds, and a word of it worth shouting by this many. */
  hearDelay: [0.8, 1.9] as const,
  hearShouts: 9,
  /** No word for this long, and the next one begins another line. */
  pauseSec: 4,
  /** Things chat answers in one line of his, and seconds between answers. */
  topicsALine: 2,
  topicGapSec: 2,
  /** Seconds between two of his words thrown back at him. */
  quoteGapSec: 5,

  // ---- bursts: one token from many chatters within a few seconds ----
  waveSec: 2.5,
  waveLines: [4, 9] as const, // at 40,000 viewers; more with more viewers, fewer with fewer
  waveViewersRef: 40_000,
  /** Chat starts a burst on its own this often, in its mood: FASTER when bored, emote walls when hyped. */
  waveEvery: [10, 22] as const,
  /** A reaction's lines come after this delay: people take a moment. One held up for longer than staleSec is dropped. */
  echoDelay: [0.3, 2.4] as const,
  staleSec: 4,
  /** The one who says what it is, and the first lines of a day about the one before. */
  firstDelay: [0.2, 0.8] as const,
  secondDelay: [0.9, 1.7] as const,
  nameDelay: [0.3, 1.5] as const,
  /** The part of its lines that chat still types while Claude has a scene there, all of them faces. */
  lookOn: 0.3,
  blameDelay: [2.5, 4] as const, // and whose bug that is, once one has seen what it is
  morningDelay: [0.2, 2.2] as const,
  openingDelay: [2.4, 6] as const, // chat's hellos come after those
  pivotDelay: [0.3, 6] as const, // the car games get a long goodbye
  /** While a lesson waits for a name chat may ask for it in the same words again after this long. */
  sayItRestSec: 15,
  /** A game that waits for him to type is all chat talks about from here on. */
  waitsSec: 1.4,

  // ---- asks (content/asks.ts): one at a time ----
  askFirst: [3, 6] as const,
  /** The next comes so long after the last one closed. */
  askGap: [4, 8] as const,
  askSec: 15,
  /** One that has stood through a wave this long has so many seconds left after it: the next wants its turn. */
  stoodSec: 20,
  lastCallSec: 5,
  /** A demand rather than a question this often, when some other source would do better on stream. */
  demandOdds: 0.4,
  /** A question is about what is on the stream this often, while there is one nobody has asked. */
  aboutOdds: 0.65,
  /** A demand names a source worth this much more than what is up. */
  demandEdge: 1.15,
  /** A demand is met when what it wants holds this much of the stream: about half. */
  demandShare: 0.45,
  /** Once the stream shows something else, chat has it for this long before anybody demands another thing. */
  peaceSec: 30,
  answerPoints: 2.5, // x (0.5 + 0.5 x the share of the clock left)
  demandPoints: 2.5,
  excusePoints: 0.5, // something said to a demand
  /** A line he typed answers a question that has been there for so long: till then he was writing about something else. */
  ownAfterSec: 2.5,
  /** Select or point at an ask and talk this long into the microphone: answered. */
  answerTalkSec: 1.5,
  /** An answer lifts chat for this long. */
  answeredWindowSec: 60,
  /** He says about this many letters a second: chat laughs when he is done, not before. */
  lettersPerSec: 15,
  /** The asker first, then everybody, in seconds after his last word. */
  backDelay: [0.5, 0.9] as const,
  crowdDelay: [1.1, 3.6] as const,
  /** Viewers who quote a misheard answer at once, faces that laugh and for how long, and when somebody comes back to it. */
  quotes: 2,
  laughs: 5,
  laughSec: 5,
  stillDelay: [22, 50] as const,

  // ---- rainbow viewers (stream.md 7; SPEC 6) ----
  // (user, 2026-12-14) "You have to respond to your audience also. Occasionally some audience member will show up with a
  // rainbow name. And if you shout out to that audience member, generally good things happen."
  rainbowFirst: [18, 30] as const,
  rainbowEvery: [45, 90] as const,
  rainbowSec: 20,
  /**
   * Point at a rainbow name (or select it) and talk this long: the shout-out, with or without a speech model (SPEC 11:
   * 0.6 s). (user, 2026-12-14) "shoutouts should be fairly generous about name recognition."
   */
  shoutTalkSec: 0.6,
  shoutPoints: 4, // every shout-out, before what it draws
  rainbowMissPoints: -1, // mildly punished
  /**
   * What a shout-out draws, and how often. Each brings viewers, money and a burst of chat. The money is in step with
   * money's subs and donations, which went up 2.5 times on 2026-12-16 (build-economy-w3e): it was 15, 0, 5, 10, 5.
   */
  outcomes: {
    giftSubs: { weight: 0.4, points: 0, viewers: 0.03, giftPer1k: 38 },
    donation: { weight: 0.25, points: 0, viewers: 0.02, giftPer1k: 0 },
    raid: { weight: 0.2, points: 0, viewers: 0.08, giftPer1k: 13 },
    hypeTrain: { weight: 0.1, points: 10, viewers: 0.03, giftPer1k: 25 },
    copypasta: { weight: 0.05, points: 3, viewers: 0.02, giftPer1k: 13 },
  } satisfies Record<ShoutOutcome, { weight: number; points: number; viewers: number; giftPer1k: number }>,
  /** A shout-out's donation: this many dollars per 1,000 viewers, times 1 to 2 (20 before the 2.5 times, above). */
  donationPer1k: 50,
  /** Viewers a shout-out brings arrive over this long. */
  burstSec: 10,

  // ---- alerts: the subs money as it comes in ----
  /**
   * One sub alert stands for this much of the day's subs money. In step with money's subs rate: [35, 60] when it was
   * $0.35 a second per 1,000 viewers, now $0.90 (build-economy-w3e, 2026-12-16).
   */
  subsPerAlert: [200, 340] as const,
  subAlertGapSec: [6, 10] as const,
  /** This share of the resubs come with words, while there are words nobody has sent today. */
  resubWords: 0.5,
  /** Seconds from one donation's card to the next: the biggest of those that came meanwhile, from $500 all of them. */
  donoGapSec: [7, 11] as const,
  /** One that answers another of today's is the next this often. */
  sequels: 0.35,
  /** Chat's word on a donation is about what it says this often, else about the money. */
  onTheWords: 0.6,

  // ---- silence (user, 2026-12-15) "people do ask, 'Are you okay?' People react to silence. You don't have to be
  // talking all the time but people will start wondering what's going on." Short quiet is free. ----
  silence: {
    /** Chat asks where he went at each of these seconds with no talk, harder each time (SILENCE_CHAT.steps). */
    steps: [20, 30, 45, 60] as const,
    /** Past the last step, chat asks again this often for as long as the silence lasts. */
    againSec: 40,
    /** While chat wonders, this share of its ordinary lines are about where he went. */
    share: 0.35,
  },
}
