import type { MomentKind } from './types'

/** Every number the audience runs on. Starting values; the balance bot tunes them. */
export const AUDIENCE = {
  // ---- interest (stream.md 5): target = 100 (1 - e^(-S / sScale)); interest moves toward it with a 12 s lag ----
  interestTau: 12,
  sScale: 1.1,
  /**
   * From the heights it comes down with that lag too. Under `fine` it falls at most `fallMost` points a second, whatever is on: a
   * minute from fine to 0, long enough to see it, read the top bar and do something about it. Regression (measured 2026-12-28
   * on the live game): a slot machine left for ten seconds, or one ball every eight, took interest from 40 to 10, and
   * somebody who put the machine on and thought was worse off than somebody who did nothing. (The same limit at every height
   * paid everybody a third more: what an answer or a win adds piled up.)
   */
  fine: 50,
  fallMost: 0.7,
  /** Where interest heads while the ending of a game runs on the stream; and of the last one, 100. */
  endingTo: 85,
  /** Interest under this, with the target under it too, is 0: the meter reads 0 and the dead-chat count runs. */
  zeroBelow: 1,
  /** Day 2, the first with a desk to fill, cannot kill the stream: interest never falls under this (economy.md). */
  firstDeskFloor: 10,
  /**
   * (play-w3d) Its first seconds are for reading the screen: interest does not fall under its opening value for this
   * long, so a new player's empty frame costs nothing before they have read what it says.
   */
  firstDeskGraceSec: 40,
  /** Every stream opens with this long in which interest cannot fall under where it opened. */
  openHoldSec: 10,
  /** Day 1 opens at 55; later days at 50 + 0.4 x (yesterday's close - 50), within 30..70. A dead stream closed at 0. */
  day1Interest: 55,
  /** And it cannot fall under this: a beginner is safe, and sees that it moves. (Two newcomers, 2026-12-29, at a floor of 55: "stuck
   * at 55 whatever I do", "don't know what it does".) */
  day1Floor: 40,
  carry: 0.4,
  openMin: 30,
  openMax: 70,
  /** Dead chat: this long at interest 0 ends the stream and loses the rest of the day (SPEC 3). */
  deadSec: 15,
  /** A hit in Deadwatch holds chat at the door this long: the count neither starts nor runs. */
  hitHoldSec: 5,

  // ---- content (stream.md 3): each source's value a second at full share ----
  chatValue: 0.3, // just chatting
  inboxValue: 0.2, // mail is dull
  shopValue: 0.6, // what people write about his game: chat reads along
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
  // call, code on stream is worth at least this and does not wear: more than a playtest of the last build (1.95) and
  // Deadwatch in ordinary hands on its first day back (1.8). It was 2.6, with a fifth more viewers, until 2026-12-28: a visit
  // earned two to four times what the same three minutes earned alone.
  guestsCode: 2.2,
  guestsLift: 0.1, // and a tenth more viewers watch
  // The call over, all of that goes down to nothing over this long. Regression (a tester, 2026-12-28): it went at once, and
  // interest fell five points a second behind it.
  guestsGlideSec: 20,
  guestsLeaveCode: 0.3, // code novelty when they leave
  gameBase: 0.15,
  gameBuilt: 1.8, // game = (0.15 + 1.8 p^2 x (playtesting ? 1 : 0.7)) x (0.5 + 0.5 x novelty)
  gameWatched: 0.7,
  gameWearSec: 240,
  gameFloor: 0.5,
  /**
   * A build chat has not seen played yet is a first look: while it is playtested on stream it is worth at least this
   * times its look novelty, which is fresh at each new build, held through its first laps and then worn over about a
   * minute of playtesting it. So the first playtest of a build is worth watching (as much as fresh code, 1.25) and the
   * next ones much less, while a late build's own worth (1.95 at the end) stays above it. Regression (play-w3f): an
   * early build was worth 0.15 on stream, the worst content on the desk, and the first build's toast invites the player
   * to play it for chat's first look; a keys player's first playtests took interest from 70 to 26.
   */
  gameLook: 1.25,
  gameLookWearSec: 60,
  /**
   * The first look is held whole for this many of the build's laps (builds `lasts`) of playtesting it on
   * stream, and wears after. Regression (verify-money-w3g-r1): it wore from the first second, so by hand a first
   * playtest of Cone Rally (a 45 s lap) took interest from 77 to 44 while code on stream from the same moment held 77
   * to 68: CAR GAME (1)'s 6 s run had hidden it. And it was worth 1.1, under fresh code's 1.25; now the same.
   */
  gameLookLaps: 1.5,
  /**
   * And for so much of a next round, where that is another one (a game on the open world's engine). Measured with a person who
   * talks and does nothing else all of day 5: Cone Rally pays $14k as one endless round and $21k won round after round, Big Cheese
   * 1.0 $37k either way, and not even who sits there in silence loses the stream.
   */
  roundLookLaps: 0.5,
  /**
   * His own game in his own hands is worth at least this, whatever round it is and however often they have seen it; for so many seconds after a key, for he
   * falls off now and then. Regression (three newcomers, 2026-12-29): a second look at a game took interest from 50 to 30 while one played well and answered
   * everybody, and the bar read as "stop playing this". (user, 2026-12-20) "TOTALLY FINE AND GOOD EMERGENT GAMEPLAY".
   */
  /**
   * The finished game, once it is out and he goes on (sim/afterwards.ts): (user, 2026-12-31) "super polished and people like watching". Played it is the best there
   * is on the desk, and stays so: whoever plays it, says something now and then and has a face holds chat over 95; in silence and with no face about 80. On
   * autopilot it is a good evening and no more.
   */
  finishedPlayed: 6,
  finishedWatched: 1.6,
  gamePlayed: 1.5,
  gamePlayedSec: 10,
  /**
   * A playtest just over still holds chat: what it was worth goes down to the autopilot's over this long. Regression
   * (money.md, 2026-12-28, by hand on days 2, 4 and 5): what one does after a test is type the fix, and over that prompt
   * interest fell from 60 to 33, and from 48 to 28.
   */
  gameAfterSec: 30,
  // ---- Gacha Gamblor: the stake decides. (user, 2026-12-21) "it works if you have money; if you play cheap balls your
  // audience is less interested. So Gacha is good when you have money and an audience, because spending a lot playing
  // Gacha for a decently-sized audience works as a loop." At one ball a second a big one keeps chat near interest 75 to
  // 80, where a stream's whole income is about what the balls lose (index.ts stakeHeat, crowd). ----
  // gacha = (small + (big - small) x heat x crowd) x (1 - e^(-rate / 0.8)) x (0.7 + 0.3 novelty) x (auto ? 0.85 : 1)
  gachaSmall: 0.6, // balls that are pocket change to the channel
  gachaBig: 2.5, // balls that are a show; under guestsCode, however fast they drop
  gachaRateScale: 0.8,
  /** Dollars a ball for every 1,000 fans at which it is halfway from small to big: $80 for 40,000 fans. */
  gachaStake: 2,
  gachaStakePower: 2,
  /** Fans from which the crowd is all there; a smaller one makes less of the same ball, by the square root. */
  gachaCrowdFans: 40_000,
  gachaAuto: 0.85, // "he's not even clicking"
  gachaIdleRate: 0.1, // drops a second under which the machine sits idle
  gachaIdle: -0.3,
  gachaWearSec: 900,
  gachaFloor: 0.7,
  gachaRecoverPerSec: 1 / 300,
  // ---- Deadwatch = (0.9 + 0.6 perf) x (0.35 + 0.65 novelty) x (1 + exciteLift x excitement). Free, and in ordinary
  // hands (perf about 0.26) it keeps a stream alive without making it grow; the best hands (0.84) do better with it,
  // and still not as well as big balls before a crowd. ----
  deadwatchBase: 0.9,
  deadwatchSkill: 0.6,
  /**
   * The Deadwatch excitement (index.ts excite). (user, 2026-12-21) "Maybe we should buff the audience gain of Overlock,
   * *especially* if you're playing for the first time in a while", and "when they stop saying them after about a day
   * that's when the "Deadwatch excitement" buff wears off". Seconds are live ones: a stream day is 360 of them.
   */
  exciteLift: 0.7, // what a whole excitement adds to Deadwatch, as a share of what it is worth without
  exciteWearSec: 360, // played this long, a whole one is spent
  exciteAwaySec: 120, // off the stream for less than this builds none
  exciteBuildSec: 420, // past it, this long builds a whole one, slowly at first: a third of it after a stream day
  exciteMissed: 0.4, // with this much built up, chat misses Deadwatch and the line under the needle says so
  exciteHello: 0.1, // with less than this built up, his return is no news to chat
  deadwatchAutopilot: -0.3,
  deadwatchIdle: -0.5, // worse than an empty frame: leaving Deadwatch up while you type elsewhere, past DEADWATCH.awaySec
  deadwatchAway: 0, // the keys off the match a moment and on no trip (index.ts onTrip): worth nothing yet
  /**
   * A game paused while the hands are on a short trip (index.ts pausedGame) is worth this share of what it was worth
   * played, for no longer than DEADWATCH.awaySec; back on it, what its own measure reads, which left the trip out. Chosen in
   * build-busy-w3l with notes/build-busy-w3l/trip.ts.
   */
  pausedShare: 0.8,
  /** What a game was worth played follows its worth with this lag, for its pause (index.ts notePlay). */
  playedTau: 10,
  /**
   * A prompt key this recent, or the hands off Deadwatch this recently, means the keys in a terminal are on a trip, not
   * sitting there (index.ts onTrip). 6 s holds a person's pauses inside a prompt (verify-busy-w3l-r1: 1.5 s reading it
   * first, 4 s reading back what he typed, a key every 3.5 s), where 3 s let each pause read as the game left.
   */
  tripKeySec: 6,
  deadwatchWearSec: 240,
  deadwatchFloor: 0.5,
  deadwatchRecoverPerSec: 1 / 300,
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
  // Answering somebody lifts the stream for a minute, and leaving a question costs nothing. Until 2026-12-28 this went by the
  // share of the asks answered, down to 0.8, and whoever fought or drove while three of them ran out lost chat for it.
  chatAnswered: 1.05,
  chatQuiet: 0.95,
  twoTrackGain: 0.25, // two-track = 1 + 0.25 combo credit
  twoTrackFullBump: 3, // "HOW"

  // ---- moments (stream.md 6) ----
  /**
   * The clip of the day is the moment of the greatest size and this, the later of two alike: what happened to him before what
   * arrived. A guest at the door had beaten the mouse being deleted (2026-12-29).
   */
  clip: {
    ...{ jackpot: 4, victory: 3, defeat: 3, legendary: 2, oneshot: 1, wow: 2, closed: 2, goal: 1, gag: 1, fall: 1, trick: 1, crash: 1 },
    ...{ tier: -2, tierUp: -2, firstLook: -2, guests: -2, filed: -1, itsBack: -1 },
  } as Partial<Record<MomentKind, number>>,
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
  /** Once his game is out: everybody plays it, and the best days begin. */
  fanCapAfter: 1_000_000,
  fanFloor: 2_000,
  startFans: 40_000,
  /**
   * The comeback (audience comeback()): under startFans, this share of the fans a second, times what is left to win
   * back (1 - fans / startFans), times how much chat likes the stream over comebackFrom, where chat has all but left,
   * times what is on. The people who left come home for Deadwatch, half as many for anything else and hardly any for a
   * slot machine. (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again. but you can
   * do that"; (user, 2026-12-21) "Gacha is good when you have money and an audience". Idle, autopiloted and
   * absent streams win none back, and a silent one few.
   */
  comebackRate: 0.0065,
  comebackFrom: 12, // 22 until 2026-12-29: whoever shoots and says nothing holds chat at 25 to 30 and won next to nobody back
  comebackElse: 0.5,
  comebackGacha: 0.15,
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
