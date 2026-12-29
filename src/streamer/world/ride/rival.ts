import type { Actor, Car, CarModel, Shot, Sink, State, V3, Way } from '../types'
import { bodiesNear, carBody } from './bodies'
import { gripAt, roadOf } from './car'
import { move } from './carbody'
import { CARS, newCar, speedOf } from './cars'
import { drives, newDriver, onWay, type Driver } from './drivers'

// Somebody else in a car, who goes round and round a line and has a will of his own. He is bumped off it, and comes back.

export interface Rival { car: Car; me: Driver; /** Ticks since he was hit. */ hurt: number }

export function rival(o: { id: string; at: V3; way: Way; model: CarModel; skill: number; odd: number; from: number; wakes?: number
  draw(sink: Sink, me: Rival, s: State, shot: Shot): void }): Actor<Rival> {
  return {
    id: o.id, at: o.at, wakes: o.wakes,
    begin: () => ({ car: newCar(o.model, onWay(o.way, o.from)), me: newDriver(o.skill, o.odd, o.from), hurt: 999 }),
    step(me, s, w) {
      const { car } = me
      const near = bodiesNear(w, s).filter((n) => n.actor.id !== o.id && Math.hypot(n.body.f.o[0] - car.at[0], n.body.f.o[2] - car.at[2]) < 12)
      const him = s.ride.at
      me.hurt++
      // Just hit he has other things on his mind than the road.
      const keys = me.hurt < 25 ? {} : drives(o.way, me.me, car, s.tick, [him, ...near.map((n) => n.body.f.o)])
      move(car, keys, { ...roadOf(w, s, near), grip: gripAt(s, car.at) })
      if (car.at[1] < -30) Object.assign(car, newCar(o.model, onWay(o.way, me.me.far)))
    },
    draw: (me, sink, s, shot) => o.draw(sink, me, s, shot),
    body: (me) => [carBody(me.car, 0.3)],
    hit(me, _i, hard, s) {
      if (hard < 1) return
      const { car } = me, ride = s.ride
      const mine = CARS[car.model].mass, his = ride.kind === 'car' ? CARS[ride.model].mass : 1
      const d = [car.at[0] - ride.at[0], car.at[2] - ride.at[2]], l = Math.hypot(...d) || 1
      const push = Math.min(14, (hard * his * 1.3) / (his + mine))
      const v = speedOf(car)
      const [x, z] = [v[0] + (d[0] / l) * push, v[2] + (d[1] / l) * push]
      const cy = Math.cos(car.yaw), sy = Math.sin(car.yaw)
      const side = x * sy + z * cy - car.side
      car.v = x * cy - z * sy
      car.side += side
      car.vy += push * 0.16
      car.spin = [car.spin[0] + side * 0.25, car.spin[1] - side * 0.3 * Math.sign((d[0] * cy - d[1] * sy) || 1), car.spin[2]]
      if (hard > 3) me.hurt = 0
    },
  }
}
