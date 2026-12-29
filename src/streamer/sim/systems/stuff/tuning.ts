/** Every number of the things he buys, their prices apart (content/stuff.ts). */
export const STUFF = {
  /** The first one comes on day 3, when the desk is known and the money has begun to be a number. */
  firstDay: 3,
  /** Clock seconds into the stream before one comes, and between one that went or was bought and the next. */
  firstSec: 50,
  gapSec: 95,
  /** So many come a day at most. */
  perDay: 2,
  /** It stays this long for nothing, his hands free. In a wave or a playtest its time stands still. */
  trialSec: 40,
  goesSec: 1.4,
  /** Nothing new comes this near to midnight. */
  lastSec: 40,
}

export const BIRD = {
  /** Seconds after his last word. */
  echoSec: 3,
  /** After what went wrong. */
  oldSec: 0.9,
  /** Between two times it speaks; the one after something went wrong comes at most this often. */
  gapSec: 9,
  oldGapSec: 45,
  /** A thing viewers see go wrong, at least so big, is what it has been waiting for. */
  oldSize: 2,
  /** Points of interest: chat laughs. */
  echoWorth: 0.4,
  oldWorth: 2,
  breathSec: 0.7,
  squawkSec: 1.7,
  smugSec: 2.4,
}
