/** Every number an ordinary day's happening runs on. What is said in it, and in which order, is content/happenings. */
export const HAPPENING = {
  fromDay: 3,
  /**
   * It comes in the first free breath after a second drawn from here: 4 PM and later. While it still looks as if a guest writes
   * today (guests writesToday, until 7 PM) it waits for that, and a day that has had it gets no guest.
   */
  due: [125, 185] as const,
  /** After so long only a wave is a reason to wait: no playtest, wrong turn, nor a build whose title is still to come. Nothing in it takes the keys. */
  waitsSec: 50,
  /** And from this second on not even a wave is. */
  mustSec: 290,
  /** Too late for all of it. */
  lastSec: 300,
  /**
   * A guest's letter that waits for his answer has the day to itself, until he has let so many of its own seconds go by, his hands
   * free; or once it is late, so many of the clock's. Then the guest writes again as the next stream starts.
   */
  letterSec: 20,
  letterLateSec: 45,

  // ---- the script ----
  /** A line stays the last one for as long as it takes to read: this much, and so much a letter, up to the most. */
  gap: { least: 0.62, letter: 0.021, most: 1.45 },
  wallSec: 1.6,
  /** After a wall. */
  breathSec: 0.45,
  /** After he has spoken, and his letters a second (CHAT.lettersPerSec), until somebody has something to say to it. */
  answerSec: 0.45,
  lettersPerSec: 15,
  /** A microphone that hears no words: so long a talk is the ready answer, once he has had the time to see who asks. */
  talkSec: 1.2,
  seesSec: 2,
  /** A minute on the clock is half a second: an hour later chat comes back to it, and the next morning so soon. */
  laterSec: 30,
  /** It waits for a quiet moment, but no longer than that. */
  laterWaitsSec: 25,
  morningSec: 2.4,

  // ---- what it is worth: next to nothing. It is there because it is funny ----
  comes: 2, // points of interest as it begins
  answered: 2, // and for whatever he says to it
  circlePerSec: 0.45, // while they watch the circle turn, over holding what there is
  /** The viewers a raid brings arrive over this long. They are gone as fast as any (AUDIENCE.viewTauDown). */
  arriveSec: 5,
  /** Of them so many follow him: more if he spoke to them, and twice as many if they like what is on. */
  stay: { greeted: 0.05, not: 0.02, likes: 2, most: 900 },
}
