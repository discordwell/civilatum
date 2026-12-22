/** Every number the audience runs on. Starting values; the balance bot tunes them. */
export const AUDIENCE = {
  // ---- interest (stream.md 5): target = 100 (1 - e^(-S / sScale)); interest moves toward it with a 12 s lag ----
  interestTau: 12,
  sScale: 1.1,
  /** Interest under this, with the target under it too, is 0: the meter reads 0 and the dead-chat count runs. */
  zeroBelow: 1,
  /** Day 1 cannot kill the stream: interest never falls under this on day 1 (economy.md). */
  day1Floor: 10,
  /**
   * (play-w3d) Day 1's first seconds are for reading the screen: interest does not fall under its opening value for
   * this long, so a new player's empty frame no longer costs half the viewers before they have read what it says.
   */
  day1GraceSec: 30,
  /**
   * After the grace, day 1's chat drifts off before it leaves: interest falls with a lag this many times the usual at
   * first, easing back to the usual over day1EaseSec. Rises are never slowed. Regression (w3e-open desk, tidysim-w3f):
   * with Gacha Gamblor idle on stream, interest went from 54 at 30 s to 22 at 39 s, the moment the grace ended, faster
   * than a new player can read the top bar's arrow and act. Now about 44 at 39 s, and the floor at about 80 s.
   */
  day1EaseSlow: 4,
  day1EaseSec: 45,
  /** Day 1 opens at 55; later days at 50 + 0.4 x (yesterday's close - 50), within 30..70. A dead stream closed at 0. */
  day1Interest: 55,
  carry: 0.4,
  openMin: 30,
  openMax: 70,
  /** Dead chat: this long at interest 0 ends the stream and loses the rest of the day (SPEC 3). */
  deadSec: 15,

  // ---- content (stream.md 3): each source's value a second at full share ----
  chatValue: 0.3, // just chatting
  inboxValue: 0.2, // mail is dull
  otherValue: 0, // clutter: panes too small to watch
  codeBase: 0.25,
  codeFresh: 1, // code = 0.25 + 1.0 x novelty
  codeWearSec: 300, // novelty x e^(-share dt / 300) while on stream
  codeRecoverPerSec: 1 / 900, // off stream, up to today's opening value
  /**
   * A terminal where no job is at work (none, or every one on hold for money) and no prompt is being typed is code for
   * this long after the last job was at work, then worth no more than just chatting (chatValue), and wears no novelty:
   * chat sees nothing happen. Long enough to read a refusal or a receipt and start typing the next prompt; much shorter
   * than a day of it. A prompt being typed is code while the keys come (AGENTS.typingSec), with no grace after.
   * Regressions: (play3-climb) a terminal on stream with no money and the job refused counted as fresh code all day, so
   * a floored channel's fastest way back was code it could not pay for; (verify-comeback-w3j-r1) a terminal with no job
   * and nothing typed was fresh code whenever the money covered a start. (user, 2026-12-19) "you do have to play
   * deadwatch to build up a critical audience again". Chosen in build-comeback-w3j.
   */
  codeGraceSec: 10,
  // (user, 2026-12-15) "everyone is very interested in vibe coding while that event is active": while a guest is on
  // call, code on stream is worth at least this and does not wear. 1.7 lost to a playtest of the last build (1.95)
  // and to Gacha Gamblor at the top bets (2.56 at the $2,500 bet and five balls a second); 2.6 beats both.
  guestsCode: 2.6,
  guestsLeaveCode: 0.3, // code novelty when they leave
  gameBase: 0.15,
  gameBuilt: 1.8, // game = (0.15 + 1.8 p^2 x (playtesting ? 1 : 0.7)) x (0.5 + 0.5 x novelty)
  gameWatched: 0.7,
  gameWearSec: 240,
  gameFloor: 0.5,
  /**
   * A build chat has not seen played yet is a first look: while it is playtested on stream it is worth at least this
   * times its look novelty, which is fresh at each new build, held through its first laps and then worn over about a
   * minute of playtesting it. So the first playtest of a build is worth watching (spun Gacha Gamblor is 1.1, fresh
   * code 1.25) and the next ones much less, while a late build's own worth (1.95 at the end) stays above it.
   * Regression (play-w3f): an early build was worth 0.15 on stream, the worst content on the desk, and the first
   * build's toast invites the player to play it for chat's first look; a keys player's first playtests took interest
   * from 70 to 26.
   */
  gameLook: 1.25,
  gameLookWearSec: 60,
  /**
   * The first look is held whole for this many of the build's laps (builds ladder `seconds`) of playtesting it on
   * stream, and wears after. Regression (verify-money-w3g-r1): it wore from the first second, so by hand a first
   * playtest of Cone Rally (a 45 s lap) took interest from 77 to 44 while code on stream from the same moment held 77
   * to 68: CAR GAME (1)'s 6 s run had hidden it. And it was worth 1.1, under fresh code's 1.25; now the same.
   */
  gameLookLaps: 1.5,
  gachaTop: 1.6, // gacha = 1.6 (1 - e^(-rate / 0.8)) (1 + 0.2 bet) (0.7 + 0.3 novelty) (auto ? 0.85 : 1)
  gachaRateScale: 0.8,
  gachaBetBonus: 0.2,
  gachaAuto: 0.85, // "he's not even clicking"
  gachaIdleRate: 0.1, // drops a second under which the machine sits idle
  gachaIdle: -0.3,
  gachaWearSec: 900,
  gachaFloor: 0.7,
  gachaRecoverPerSec: 1 / 300,
  /**
   * deadwatch = (0.45 + 1.0 perf) (0.35 + 0.65 novelty): a game being played reads to chat before the kills do, and
   * a perfect aim is worth what it was (1.45). Regression (build-comeback-w3j, the play-test's hands in the sim): at
   * (0.25 + 1.2 perf) a worn Deadwatch by a person's ordinary aim (perf 0.27) was worth 0.33, just chatting's 0.3, and
   * from a broke bench a refused terminal or chat kept as many fans as playing it. Bending perf instead (perf to the
   * power 0.6) lifted the scripted skilled hand's stream too and moved the expert's seed 10 to Early.
   */
  deadwatchBase: 0.45,
  deadwatchSkill: 1.0,
  deadwatchAutopilot: -0.3,
  deadwatchIdle: -0.5, // worse than an empty frame: leaving Deadwatch up while you type elsewhere, past DEADWATCH.awaySec
  deadwatchAway: 0, // the keys off the match a moment and on no trip (index.ts onTrip): worth nothing yet
  /**
   * A game paused while the hands are on a short trip (index.ts pausedGame) is worth this share of what it was worth
   * played, for no longer than DEADWATCH.awaySec; back on it and played again, all of it (resumeSec). Chosen in
   * build-busy-w3l with notes/build-busy-w3l/trip.ts.
   */
  pausedShare: 0.8,
  /** What a game was worth played follows its worth with this lag, for its pause (index.ts notePlay). */
  playedTau: 10,
  /**
   * Back from a trip that paused it, a game the hands play again stays paused for this long at most (index.ts
   * pausedGame): what tells chat the hands play it still holds the trip for about as long. Deadwatch's perf is the
   * kills of the report's 8 s window (deadwatch/report WINDOW_SEC); Gacha Gamblor's drop rate is a 4 s average that a
   * ball a second takes about 8 s to rebuild (gacha/engine RATE_TAU_SEC). Regression (verify-busy-w3l-r3): the pause
   * ended on the first tick the keys were back, so a stream at 45 to 58 typed over for 12 s fell to 19.5-29.3 within 7
   * s of coming back to the practised hand's Deadwatch (6 of 7 seeds), and to 24.3 on Gacha Gamblor: coming back to the
   * game was worth less than staying away. Chosen in build-dip-w3o. The seconds are the keys back on the game, a trip
   * earns them only after as many seconds of play the game's measure scored since the last trip, and they last no
   * longer than the trips the measure still holds: a second away, a second back (index.ts noteBack, GameBack.lagSec).
   */
  resumeSec: 8,
  /**
   * The first seconds back from such a trip Deadwatch stays paused whether or not its report reads play yet (index.ts
   * resumed): it reports once a second, and a hand takes a moment to find the match. Past them a match the hands do not
   * play is idle, as it always was. Regression (build-dip-w3o, seed 3905): the practised hand came back to a match with
   * nobody in sight and waited, its first report read idle, and interest fell 31.8 -> 27.8 in a second. Gacha Gamblor's
   * first ball back is enough for as long, before a second can follow (resumeRate). Regression (fix-dip-w3o-r2): after
   * a 12 s prompt one ball read 0.24 to 0.27, under resumeRate, so for the second before the next ball the machine was
   * worth 0.40 to 0.45 against the 0.87 it was worth paused (verify seed 4730, day 3).
   */
  resumeGraceSec: 2,
  /**
   * Gacha Gamblor back from such a trip stays paused only while its drop rate is at least this: more than one ball can
   * make it, since one adds 0.25 (1 / gacha/engine RATE_TAU_SEC) to what a long trip left (0.01 to 0.05); two balls a
   * second apart read 0.35 to 0.45. A player who drops one ball on his way past is not spinning it again
   * (verify-busy-w3l-r3 day.ts "tap": 18 s typed, 2 s back and one ball, all day: with one ball enough the stream gained
   * 2.2 points of interest a day over the build before the return held, 3.4 with the played worth set high first).
   */
  resumeRate: 0.3,
  /**
   * A prompt key this recent, or the hands off Deadwatch this recently, means the keys in a terminal are on a trip, not
   * sitting there (index.ts onTrip). 6 s holds a person's pauses inside a prompt (verify-busy-w3l-r1: 1.5 s reading it
   * first, 4 s reading back what he typed, a key every 3.5 s), where 3 s let each pause read as the game left.
   */
  tripKeySec: 6,
  deadwatchWearSec: 180,
  deadwatchFloor: 0.35,
  deadwatchRecoverPerSec: 1 / 120,
  adRead: 0.6, // content during an ad read
  adReadGrin: 0.9, // while you grin through it

  // ---- engagement (stream.md 4) ----
  // (user, 2026-12-14) "the core of streaming is talking"
  talkSilent: 0.45, // talk = 0.45 + 0.85 x min(talkShare, 0.75)
  talkGain: 0.85,
  talkCap: 0.75,
  faceBase: 0.75, // face = clamp(0.75 + 0.25h + 0.07 min(swings, 3) - 0.5b - 0.4 max(0, f - 0.5), 0.4, 1.2)
  faceHappy: 0.25,
  faceSwing: 0.07,
  faceSwingCap: 3,
  faceBored: 0.5,
  faceFrustrated: 0.4,
  faceMin: 0.4,
  faceMax: 1.2,
  /** A face off stream earns no more than a neutral one: hiding the camera never pays. */
  faceHidden: 0.75,
  chatBase: 0.8, // chat = 0.8 + 0.3 a
  chatGain: 0.3,
  chatNoAsks: 0.5,
  twoTrackGain: 0.25, // two-track = 1 + 0.25 combo credit
  twoTrackFullBump: 3, // "HOW"

  // ---- moments (stream.md 6) ----
  reactSec: 2.5,
  missedSize: 3, // moments this big cost interest unanswered
  missedCost: 1.5,
  holdSec: 3, // a reaction holds that expression on the face
  agentMinShare: 0.3, // agent moments show only while the terminals hold this much of the frame

  // ---- viewers and fans (economy.md; SPEC 4) ----
  viewBase: 0.35, // target viewers = fans x (0.35 + 1.15 x interest / 100)
  viewSlope: 1.15,
  viewTauUp: 20, // viewers come back with a 20 s lag
  viewTauDown: 10, // and leave twice as fast
  deadViewTau: 8,
  deadViewShare: 0.2, // at interest 0, viewers fall toward a fifth of fans
  followRate: 0.0015, // a second, of viewers above fans, slowing toward the cap
  unfollowRate: 0.0004, // a second, of the gap when viewers are under fans
  deadUnfollow: 0.003, // a second of dead chat, of fans
  /**
   * The share of the fans a dead stream costs at once when it ends, on top of those who left while chat was dying.
   * (user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience each
   * time": the same rule on every dead stream, and nothing else is taken (no money, no day). Chosen in build-rules-w3i.
   */
  deadStreamFans: 0.2,
  fanCap: 250_000,
  fanFloor: 2_000,
  startFans: 40_000,
  /**
   * The comeback (audience comeback()): under startFans, this share of the fans a second, times what is left to win
   * back (1 - fans / startFans), times how much chat likes the stream over comebackFrom, where chat has all but left.
   * From the floor (fanFloor, broke), Deadwatch played with the play-test's keys (T, = and - on a moment, a grin and
   * swings; no asks) reaches the critical audience (money criticalFans()) in 5 stream days with an ordinary person's
   * aim, 4 or 5 with a good one's and 6 to 8 with a careless one's, gaining every day (systems/deadwatch/hand.ts,
   * calibrated on the play-test's days; seeds 1-8); the scripted casual, novice and skilled hands in 3; idle,
   * autopiloted, silent or absent, never. Just chatting (interest about 20) and the gun alone win
   * none back; the gun and T with no face win a little in each day's opening minute (2,000 to 2,100-2,500 in 8 days). (user, 2026-12-19) "you do have to play deadwatch to
   * build up a critical audience again. but you can do that". Chosen in build-comeback-w3j with deadwatchBase; it was
   * 0.006 over 25, where the person's ordinary aim climbed about 14 days and a careless one never (play3-climb).
   */
  comebackRate: 0.008,
  comebackFrom: 22,
  /** Of the viewers a burst brings (a raid, gift subs), this share follow the channel and come back tomorrow. */
  burstFollow: 0.25,

  // ---- silence (user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?' People react to
  // silence. You don't have to be talking all the time but people will start wondering what's going on. You'll start
  // losing followers and they'll say stuff in chat." Silence holds the talk factor at talkSilent and no lower, so it
  // cannot end a stream; what it costs is fans. Tuned with the bot (notes/build-silence-w3c.md): a pause for breath
  // costs nothing, a minute of silence about 1.6% of the fans, a whole silent stream about 22% of them. ----
  /** Silence this long is free; past it fans leave for as long as it lasts, and stop the moment the player talks. */
  silenceFansSec: 40,
  /** The share of the fans who leave each second of it. */
  silenceFanRate: 0.0008,

  // ---- the summary ----
  traceSec: 10, // the summary's sparkline takes a sample this often
}
