import { useState } from 'react'
import type { Car, CarModel, State } from '../types'
import { CARFEEL, CARS, newCar, type CarFeel } from './cars'
import './carfeel.css'

// The car park's own corner of the panel: which car, how it feels, what is broken. All of it live while one drives, and one line
// of text that says what was set.

const NAMES: Record<CarModel, string> = { wagon: 'Wagon', card: 'Cardboard', racer: 'Racer', stunt: 'Stunt', family: 'Family' }
const ROWS: { key: keyof CarFeel; name: string; from: number; to: number }[] = [
  { key: 'speed', name: 'Top speed', from: 0.5, to: 1.6 },
  { key: 'pull', name: 'Pull', from: 0.4, to: 2 },
  { key: 'weight', name: 'Weight', from: 0.5, to: 1.8 },
  { key: 'bend', name: 'Wide bends', from: 0.6, to: 1.6 },
  { key: 'grip', name: 'Grip', from: 0.2, to: 2 },
  { key: 'slide', name: 'Slides out', from: 0.3, to: 1.7 },
  { key: 'soft', name: 'Soft springs', from: 0.6, to: 1.8 },
  { key: 'wobble', name: 'Wobble', from: 0.2, to: 2.5 },
  { key: 'bounce', name: 'Bounce', from: 0, to: 1.8 },
  { key: 'hop', name: 'Hop', from: 0.4, to: 3 },
  { key: 'flip', name: 'Flips', from: 0.5, to: 2 },
]
const BROKEN = ['fallThrough', 'wheelsOff', 'hornStuck', 'steerInverted', 'cameraStuck', 'reverseOnly', 'hugeCar', 'iceRoad', 'bounceDoubles', 'gravityQuits', 'spinForever',
  'landingExplodes']
const words = (id: string) => id.replace(/([A-Z])/g, ' $1').toLowerCase()
const share = (v: number) => `${Math.round(v * 100)}%`

export function CarPanel({ s }: { s: State }) {
  const car = s.ride as Car
  const [, again] = useState(0)
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const feel = car.feel ?? CARFEEL
  const changed = ROWS.filter((r) => feel[r.key] !== 1)
  const text = `${NAMES[car.model]}: ${changed.length ? changed.map((r) => `${r.name.toLowerCase()} ${share(feel[r.key])}`).join(', ') : 'as it is'}`
  const change = (f: () => void) => {
    f()
    setCopied(null)
    again((n) => n + 1)
  }
  return <>
    <h2>Car</h2>
    <div className="world-row">{(Object.keys(CARS) as CarModel[]).filter((m) => NAMES[m]).map((m) => (
      <button key={m} aria-pressed={m === car.model} onClick={(e) => {
        change(() => { s.ride = { ...newCar(m, car), feel: car.feel } })
        e.currentTarget.blur()
      }}>{NAMES[m]}</button>))}</div>
    <h2>How it feels</h2>
    {ROWS.map(({ key, name, from, to }) => (
      <label key={key} className={`car-slide${feel[key] === 1 ? '' : ' car-set'}`}><span>{name}</span>
        <input type="range" min={from} max={to} step={0.05} value={feel[key]} onChange={(e) => {
          const v = Number(e.target.value)
          change(() => { car.feel = { ...feel, [key]: Math.abs(v - 1) < 0.03 ? 1 : v } })
        }} onPointerUp={(e) => e.currentTarget.blur()} />
        <output>{share(feel[key])}</output></label>))}
    <div className="world-row">
      <button disabled={!changed.length} onClick={(e) => { change(() => { delete car.feel }); e.currentTarget.blur() }}>As it was</button>
      <button onClick={(e) => { void navigator.clipboard.writeText(text).then(() => setCopied('yes'), () => setCopied('no')); e.currentTarget.blur() }}>
        {copied === 'yes' ? 'Copied' : 'Copy what I set'}</button>
    </div>
    {copied === 'no' && <input className="car-line" readOnly value={text} onFocus={(e) => e.currentTarget.select()} />}
    <h2>Broken</h2>
    <div className="car-pairs">{BROKEN.map((b) => (
      <label key={b}><input type="checkbox" checked={s.bugs.includes(b)} onChange={(e) => {
        change(() => { s.bugs = s.bugs.includes(b) ? s.bugs.filter((k) => k !== b) : [...s.bugs, b] })
        e.target.blur()
      }} /><span>{words(b)}</span></label>))}</div>
  </>
}
