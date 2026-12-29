import type { CarModel, Floor, PlaceId, State } from '../../types'
import type { Hearing } from '../ear'
import { FLOOR_IDS } from '../floors'
import type { Wish } from '../stage'
import type { Press } from './press'

/** What the sliders and chips say. */
export interface SelfState {
  ride: 'wheel' | CarModel
  floor: Floor
  v: number
  lean: number
  place: PlaceId | null
  band: NonNullable<Hearing['band']>
  talking: boolean
  dull: boolean
}
export const SELF: SelfState = { ride: 'wheel', floor: 'plate', v: 8, lean: 0, place: null, band: 'organ', talking: false, dull: false }
/** He stands there and nobody plays, so that one thing is heard alone. */
export const quiet = (w: SelfState): SelfState => ({ ...w, v: 0, lean: 0, band: 'none' })

const RIDES: readonly (readonly [SelfState['ride'], string, SelfState['band'], number, Floor])[] = [
  ['wheel', 'Cheese', 'organ', 18, 'plate'], ['wagon', 'Covered wagon', 'beeps', 12, 'dirt'], ['card', 'Cardboard car', 'mouth', 18, 'card'], ['racer', 'Race car', 'march', 30, 'road'], ['stunt', 'Stunt car', 'surf', 28, 'road'], ['family', 'Station wagon', 'radio', 24, 'road'],
]
const PLACES: readonly (readonly [PlaceId, string])[] = [['plate', 'Plate'], ['trail', 'Prairie'], ['rally', 'Race track'], ['coast', 'Beach'], ['flips', 'Stunt lot'], ['exit', 'Desert'], ['heap', 'Heap'], ['under', 'Under the map']]
const topOf = (ride: SelfState['ride']) => RIDES.find((r) => r[0] === ride)![3]

let flown = 0
/** What he does in this tick, by the sliders, and by the keys where one is held. */
export function wishOf(w: SelfState, keys: ReadonlySet<string>, s: State): Wish & { look: Hearing } {
  const held = (a: string, b: string) => Number(keys.has(`Key${a}`) || keys.has(`Arrow${b}`))
  const [go, turn] = [held('W', 'Up') - held('S', 'Down'), held('D', 'Right') - held('A', 'Left')]
  const top = topOf(w.ride)
  const v = go > 0 ? Math.max(w.v, top * 0.8) : go < 0 ? (s.ride.v > 0.5 ? 0 : -3) : w.v
  flown = keys.has('Space') ? flown + 1 / 60 : 0
  const high = flown ? 0.4 + 7 * Math.sin(Math.min(1, flown / 1.4) * Math.PI * 0.5) : 0
  const lean = turn || w.lean
  return {
    v, lean: w.ride === 'wheel' ? lean * (turn ? 0.75 : 1) : lean, floor: w.floor, near: w.place ? { id: w.place, far: 0 } : null, high, side: w.ride !== 'wheel' ? lean * Math.min(8, Math.abs(s.ride.v) * 0.4) : 0, gas: go || (w.v > 0.3 ? 1 : 0),
    look: { band: w.ride === 'wagon' && w.band === 'beeps' ? 'beeps' : w.band, style: w.ride === 'card' && w.band === 'mouth' ? 'card' : w.ride === 'wagon' && w.band === 'beeps' ? '1985' : 'trash', talking: w.talking, dull: w.dull ? 0.7 : 0 },
  }
}

export function Self({ wish, on, set, press, stop }: { wish: SelfState; on: boolean; set(w: SelfState): void; press(p: Press): void; stop(): void }) {
  const chip = <K extends keyof SelfState>(key: K, value: SelfState[K], name: string, more: Partial<SelfState> = {}) => (
    <button key={name} aria-pressed={wish[key] === value} onClick={(e) => (set({ ...wish, ...more, [key]: value }), e.currentTarget.blur())}>{name}</button>
  )
  const top = topOf(wish.ride)
  return (
    <section className="wn-self">
      <div className="wn-title">
        <h2>Drive it yourself</h2>
        {on && <button onClick={stop}>Stop <kbd>Esc</kbd></button>}
      </div>
      <h3>He rides</h3>
      <div className="wn-chips">{RIDES.map(([id, name, band, max, floor]) => chip('ride', id, name, { band, v: Math.min(wish.v, max), floor }))}</div>
      <h3>On</h3>
      <div className="wn-chips">{FLOOR_IDS.map((f) => chip('floor', f, f))}</div>
      <label className="wn-slide"><span>Speed</span><input type="range" min={0} max={top} step={0.5} value={Math.min(top, wish.v)} onChange={(e) => set({ ...wish, v: +e.target.value })} /><output>{Math.min(top, wish.v)} m/s</output></label>
      <label className="wn-slide"><span>{wish.ride === 'wheel' ? 'Leans' : 'Slides'}</span><input type="range" min={-1} max={1} step={0.05} value={wish.lean} onChange={(e) => set({ ...wish, lean: Math.abs(+e.target.value) < 0.08 ? 0 : +e.target.value })} /><output>{wish.lean ? `${Math.round(Math.abs(wish.lean) * 100)}% ${wish.lean < 0 ? 'left' : 'right'}` : 'not'}</output></label>
      <h3>Near</h3>
      <div className="wn-chips">{chip('place', null, 'Nothing')}{PLACES.map(([id, name]) => chip('place', id, name))}</div>
      <h3>Who plays</h3>
      <div className="wn-chips">
        {([['organ', 'Crank organ'], ['beeps', '1985'], ['mouth', 'His mouth'], ['march', 'Marching band'], ['surf', 'Surf guitar'], ['radio', 'Car radio'], ['thunk', 'A note a turn'], ['none', 'Nobody']] as const).map(([id, name]) => chip('band', id, name))}
      </div>
      <div className="wn-chips wn-do">
        {([['Squeak, honk', 'squeak', 1], ['Fall over', 'topple', 1], ['Saved', 'save', 0.9], ['A hat', 'hat', 1], ['Splash', 'splash', 0.9]] as const).map(([name, kind, power]) => (
          <button key={kind} onClick={() => press({ name, kind, power, wish: quiet(wish) })} disabled={kind === 'topple' && wish.ride !== 'wheel'}>{name}</button>
        ))}
        <button aria-pressed={wish.talking} onClick={() => set({ ...wish, talking: !wish.talking })}>The streamer talks</button>
        <button aria-pressed={wish.dull} onClick={() => set({ ...wish, dull: !wish.dull })}>In a tunnel</button>
      </div>
    </section>
  )
}
