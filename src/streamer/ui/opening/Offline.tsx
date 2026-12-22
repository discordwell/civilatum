// Before a stream. Day 1 is its own screen (DayOne). Day 2: the cutscene about the new model. Every later day goes
// straight on.
import { useEffect } from 'react'
import { NewModel } from '../cutscene/NewModel'
import { act, useGame } from '../store'

const goLive = (): void => void act({ type: 'clock/goLive' })

export function Offline() {
  const { day } = useGame().clock
  useEffect(() => {
    if (day > 2) goLive()
  }, [day])
  return day === 2 ? <NewModel onDone={goLive} /> : null
}
