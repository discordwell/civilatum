import type { ShoutOutcome } from '../../../content/chat'

/** Every number chat runs on (stream.md sections 6 and 7, economy.md's events). Starting values for the balance bot. */
export const CHAT = {
  // ---- the feed (stream.md 7): about 1 + viewers / 8000 lines a second, at most 12, plus bursts ----
  logMax: 150,
  linesBase: 1,
  viewersPerLine: 8000,
  linesMax: 12,
  linesMin: 0.6, // a dying chat still mutters
  linesByMood: [0.6, 0.85, 1, 1.2], // a bored chat types less, a hyped one more
  /** Names have this many colours (the view's palette). */
  hues: 14,
  /** Share of chatters drawn from the written handles; the rest are made from HANDLE_PARTS. */
  writtenHandles: 0.55,
  /** A line this short is a chant and may repeat at once; a longer one about a game waits till it has left the log. */
  chantChars: 12,
  /** With a whole Deadwatch excitement, this share of the lines about it is about its return; less as it wears. */
  excitedShare: 0.75,
  helloLines: 10, // chatters who say so at once as he comes back to a whole one
  reliefSec: 75, // of play since he came back, chat cannot believe it; then it asks for more
  fedUnder: 0.3, // with less of it left than this, chat has had its fill
  /** This share of the lines about Gacha Gamblor is about the stake, when it is small or big for the channel. */
  stakeShare: 0.35,
  /** Viewers a chat needs to gasp at a big ball, and how often it does when one lands for less than it cost. */
  stakeCrowd: 25_000,
  stakeLanded: 0.3,
  /** While the guests are here, this share of lines is about them. */
  guestShare: 0.2,

  // ---- bursts: one token from many chatters within a few seconds ----
  waveSec: 2.5,
  waveLines: [5, 12] as const, // at 40,000 viewers; more with more viewers, fewer with fewer
  waveViewersRef: 40_000,
  /** Chat starts a burst on its own this often, in its mood: FASTER when bored, emote walls when hyped. */
  waveEvery: [10, 22] as const,
  /** A reaction's lines come after this delay: people take a moment. */
  echoDelay: [0.3, 2.4] as const,

  // ---- asks (stream.md 7) ----
  askFirst: [3, 6] as const,
  askEvery: [7, 12] as const,
  askSec: 15,
  asksOpenMax: 3,
  /** A demand rather than a question this often, when some other source would do better on stream. */
  demandOdds: 0.4,
  /** A demand names a source worth this much more than what is up. */
  demandEdge: 1.15,
  /** A demand is met when what it wants holds this much of the frame: half of it, less the facecam's corner. */
  demandShare: 0.45,
  answerPoints: 1, // x (0.5 + 0.5 x the share of the clock left)
  missPoints: -1, // a miss or a misread
  demandPoints: 2.5,
  talkedOutPoints: 0.5,
  /** Select or point at an ask and talk this long into the microphone: answered. */
  answerTalkSec: 1.5,
  /** The share of asks answered counts those closed in the last minute. */
  answeredWindowSec: 60,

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
  subsPerAlert: [90, 155] as const,
  subAlertGapSec: 1.2,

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
