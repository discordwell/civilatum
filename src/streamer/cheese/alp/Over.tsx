import type { FC } from 'react'
import type { Lies } from '../edition'
import { game, rulesOf } from './game'

export const Over: FC<Lies> = ({ s, w, shot, look, does }) => {
  const Own = game.Over!
  return <Own r={rulesOf(s)} s={s} w={w} shot={shot} look={look} press={does.inside} />
}
