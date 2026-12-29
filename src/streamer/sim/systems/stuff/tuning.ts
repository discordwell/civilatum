/** Every number of the things he buys, their prices apart (content/stuff.ts). */
export const STUFF = {
  /** The first one comes on day 3, when the desk is known and the money has begun to be a number. */
  firstDay: 3,
  /** Clock seconds into the stream before one comes, and between one that went or was bought and the next. */
  firstSec: 35,
  gapSec: 80,
  /** It comes in a quiet moment. After this long without one it comes in the middle of a wave or a playtest. */
  waitsSec: 40,
  /** So many come a day at most. */
  perDay: 3,
  /**
   * It stays this long for nothing. In a wave or a playtest its time goes so much slower, if he can pay for it, and it stands still while the day has something of
   * its own.
   */
  trialSec: 40,
  busyPace: 0.4,
  /** It comes when he has so much of its price: the rest he can earn while it sits there, or it is what he saves for. */
  reach: 0.5,
  goesSec: 1.4,
  /** So many horses more, at most, for whoever has everything. */
  moreHorses: 6,
  /** Nothing new comes this near to midnight. */
  lastSec: 40,
  /** Points of interest for keeping one, once: chat loves a man who buys nonsense. */
  keptWorth: 3,
}

/** How long each act lasts that ends by itself, by the thing and the act. */
export const ACT_SEC: Record<string, number> = {
  'parrot came': 1.5,
  'hat drop': 0.9,
  'violin bow': 1.2,
  'fish out': 1,
  'fish jump': 1.3,
  'fish slosh': 1.5,
  'gong hit': 3,
  'sign out': 1.6,
  'fog cough': 1,
  'fog blow': 3.5,
  'cardboard down': 1.3,
  'lamp glow': 4,
  'horse walk': 13,
}

export const BIRD = {
  /** Seconds after his last word. */
  echoSec: 3,
  /** After what went wrong. */
  oldSec: 0.9,
  /** Between two times it speaks; the one after something went wrong comes at most this often. */
  gapSec: 9,
  trialGapSec: 5,
  /** What he told a Claude it says again when it has said nothing for so long. */
  toldGapSec: 45,
  oldGapSec: 40,
  /** Points of interest: chat laughs. */
  echoWorth: 0.4,
  oldWorth: 2,
  breathSec: 0.7,
  squawkSec: 1.7,
  smugSec: 2.4,
}

export const THINGS = {
  /** Over this interest the hat takes him with it, under that it lets go: where the desk turns hot. */
  hatUp: 80,
  hatDown: 74,
  /** The cricket plays for whatever goes wrong, this long: at least, and more for the worst; then he rests. */
  violinSec: [1.4, 5] as const,
  violinGapSec: 14,
  /** What he plays longest for, as a moment's size. */
  violinWorst: 4,
  /** The fish jumps for a good thing of this size. */
  fishJoy: 3,
  /** The gong sounds for a donation from this sum on, and with all its might from that one. */
  gongFrom: 1_000,
  gongFull: 5_000,
  gongGapSec: 4,
  /** How often somebody pays to hear it again. */
  gongAgain: 0.16,
  /** The sign says something else after so many days. */
  signDays: 4,
  signSec: 14,
  fogGapSec: 26,
  /** He has said nothing for so long: the one of cardboard comes up, before chat asks (CHAT.silence.steps), and stands so long. */
  cardboardSec: 15,
  cardboardStands: 75,
  /** The lamp streams all night: dollars for each of his fans. */
  lampPerFan: 0.03,
  /** Nobody has touched anything for so long: he looks at the lamp. */
  lampSec: 14,
  lampGapSec: 60,
  /** The horse comes by, between these seconds. */
  horseEvery: [95, 150] as const,
}
