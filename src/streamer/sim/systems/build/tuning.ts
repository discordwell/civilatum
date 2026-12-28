/** Every number the build runs on (builds.md 2.4 and 4). */
export const BUILD = {
  /** A tier band's features open when the band before it is this share built, so 4 to 6 are open at a time. */
  openAt: 0.5,
  /** A fix holds this often; otherwise the bug goes back to hidden and is "IT'S BACK" when it next shows. */
  fixHolds: 0.9,
  /** Wrong turns landed and bugs filed within this long make a feature's prompts angrier. */
  troubleSec: 120,
  /** After a clean stamp a feature's prompts are praise for this long. */
  praiseSec: 60,
  /** A bug seen in a playtest and not filed raises the feature's expected bugs (riskEst): something is wrong with it. */
  seenRisk: 0.5,
  /** The first playtest of a tier is the first look: a moment of 5 x (0.5 + polish), within 2..5. */
  firstLookBase: 0.5,
  /** A clean stamp of a feature this polished can get "this is actually fire" (chance polish squared). */
  fireAt: 0.7,
  /** A clean stamp of a feature this rough gets "it's slop". */
  slopUnder: 0.5,
}
