import type { Guest } from './out'

const SOUTH = -Math.PI / 2, NORTH = Math.PI / 2
/** Where each sits, from the middle of the table: x along it to the east, z towards the road; and which way he looks. */
export const SEATS: Readonly<Record<Guest, { x: number; z: number; yaw: number }>> = {
  flamingo: { x: -4.75, z: -2, yaw: SOUTH }, one: { x: -3.15, z: -2.05, yaw: SOUTH }, grandma: { x: -1.3, z: -2.05, yaw: SOUTH }, cake: { x: 0.35, z: 0, yaw: SOUTH },
  ducks: { x: 1.75, z: -2.05, yaw: SOUTH }, ox: { x: 8.35, z: -0.25, yaw: Math.PI }, green: { x: 4.05, z: 2, yaw: NORTH }, pigeon: { x: -3.35, z: 1.75, yaw: NORTH }, dummy: { x: -6.75, z: 0, yaw: 0 },
}
