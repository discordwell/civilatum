// oldBuildOpens: Play opens CAR GAME (1), the very one, for four seconds, and one can drive it. It tells the stream
// nothing.
import { DriveView } from './DriveView'
import { BUILDS } from './ladder'

const nobody = () => {}

export const OldBuild = ({ seed, keys }: { seed: number; keys: boolean }) => (
  <DriveView cfg={BUILDS.carGame} input={{ tier: 2, seed, bugs: [] }} keys={keys} onReport={nobody} />
)
