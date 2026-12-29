// He has pressed Publish: what happens when, in seconds from the second P. The drawing (LaunchShow.tsx), the sound (sound.ts)
// and the simulation (the stream's last fifteen seconds, and what chat says in them) all read it here.
export const launch = {
  press: .24, title: .85, badge: 1.22, count: 2.5, stick: 8.55, slam: 9.45,
  toss: 10.45, reveal: 10.85, cut: 13, line: 13.65, dot: 14.11, end: 15,
} as const
/** The fireworks before the hit and after it. */
export const FIREWORKS = [4.14, 5.63, 6.8, 7.37, 9.6, 10, 11.5, 12.17] as const
/** On the island (island/): the first who lands beside him, the one who bounces off Greg, those who fall past the eye, three who come down on
 * one another, the first one again, who bowls them over, the cheese nobody sits on, his helmet on Greg's head, and the little one's own. */
export const COMES = {
  first: 2.95, greg: 5.25, past: [3.72, 4.7, 5.62, 6.3, 7.55, 7.8], pile: [5.78, 6.14, 6.5], strike: 7.06, cheese: 7.75, helmet: 11.73, tiny: 12.02,
} as const

export const climb = (at: number) => Math.min(1, Math.max(0, (at - launch.count) / (launch.stick - launch.count)))

/** How many play it once it is out: a round number that the counter can stick one short of, eight times his viewers or more. */
export function playersFor(viewers: number): number {
  const want = Math.max(1000, viewers * 8)
  const ten = 10 ** Math.floor(Math.log10(want))
  return ten * [1, 2, 5, 10].find((n) => n * ten >= want)!
}

/** Stop one player shy of the last round number we cross. Keep short runs monotone too. */
export function playingNow(viewers: number, playing: number, at: number) {
  if (at >= launch.slam) return playing
  const step = 10 ** Math.floor(Math.log10(Math.max(1, (playing - viewers) / 5)))
  const shy = Math.floor(playing / step) * step - 1
  return viewers + Math.floor(Math.max(0, shy - viewers) * climb(at) ** 2.6)
}
