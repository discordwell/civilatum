/** Every number the build runs on (harness.md 2 and 12, builds.md 2.4 and 4). */
export const BUILD = {
  /** A tier band's features open when the band before it is this share built, so 4 to 6 are open at a time. */
  openAt: 0.5,
  /** A fix holds this often; otherwise the bug goes back to hidden and is "IT'S BACK" when it next shows. */
  fixHolds: 0.9,
  /** Wrong turns landed and bugs filed within this long make a feature's prompts angrier. */
  troubleSec: 120,
  /** After a clean stamp a feature's prompts are praise for this long. */
  praiseSec: 60,
  /**
   * The risk word from the expected hidden bugs: low under 0.5, medium under 1.5, high above. harness.md's 1.5 and 4,
   * scaled to the bug rates here (about a third of the harness's, SPEC 5).
   */
  riskLow: 0.5,
  riskMedium: 1.5,
  /** A bug seen in a playtest and not filed raises the risk word: something is wrong with that feature. */
  seenRisk: 0.5,
  /** The first playtest of a tier is the first look: a moment of 5 x (0.5 + polish), within 2..5. */
  firstLookBase: 0.5,
  /** A clean stamp of a feature this polished can get "this is actually fire" (chance polish squared). */
  fireAt: 0.7,
  /** A clean stamp of a feature this rough gets "it's slop". */
  slopUnder: 0.5,
}
