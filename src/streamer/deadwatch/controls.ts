// The player's hands on Deadwatch, from the browser's events to the engine's input. The mouse turns the view by an
// angle for each pixel it moves, whatever the frame rate; what it has moved since the last step is in the picture at
// once (pending), so a screen faster than the engine's steps still answers in the same frame. Every pull of the trigger
// is kept with where the view pointed at that moment, so a quick click in a slow frame fires, and where it was aimed.
// No DOM here: the view passes the events in, so a test can too.
import { DT } from './engine'
import type { DeadwatchInput } from './engine'

/** Radians a pixel of mouse travel turns the view at mouse speed 1. */
export const RAD_PER_PX = 0.0022
export const MOUSE_SPEED = { least: 0.1, most: 5, step: 0.1, usual: 1 }
/** One event further than this is the browser's own jump on taking the mouse, not a hand. */
const JUMP_PX = 500
/** The arrow keys turn this many radians a second, reached over `ramp` seconds, so a tap is a nudge. */
const KEY_TURN = { yaw: 2.7, pitch: 1.6, from: 0.3, ramp: 0.22 }

export const clampSpeed = (v: number): number =>
  Math.round(Math.max(MOUSE_SPEED.least, Math.min(MOUSE_SPEED.most, Number.isFinite(v) ? v : MOUSE_SPEED.usual)) * 10) / 10

/** The keys the shooter takes while it has the focus, by KeyboardEvent.code. Everything else goes on to the desk. */
const HELD = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight', 'Space'])
const PRESSED = new Set(['KeyR', 'KeyQ', 'BracketLeft', 'BracketRight'])

interface Turn {
  yaw: number
  pitch: number
}

export class Controls {
  speed: number = MOUSE_SPEED.usual
  private held = new Set<string>()
  private button = false
  private pending: Turn = { yaw: 0, pitch: 0 }
  private pulls: Turn[] = []
  private wasTrigger = false
  private reload = false
  private swap = false
  private talk = false
  private keyTurn: Turn = { yaw: 0, pitch: 0 }

  mouseMoved(dx: number, dy: number): void {
    if (Math.abs(dx) > JUMP_PX || Math.abs(dy) > JUMP_PX) return
    const k = RAD_PER_PX * this.speed
    this.pending.yaw += dx * k
    this.pending.pitch -= dy * k
  }

  buttonDown(): void {
    this.button = true
    this.pull()
  }

  buttonUp(): void {
    this.button = false
  }

  private pull(): void {
    if (this.pulls.length >= 4) return
    this.pulls.push(this.pending)
    this.pending = { yaw: 0, pitch: 0 }
  }

  /** A key went down. True when it is the shooter's and goes no further. */
  keyDown(code: string, repeat: boolean): boolean {
    if (HELD.has(code)) {
      if (code === 'Space' && !repeat && !this.held.has(code)) this.pull()
      this.held.add(code)
      return true
    }
    if (!PRESSED.has(code)) return false
    if (code === 'BracketLeft') this.speed = clampSpeed(this.speed - MOUSE_SPEED.step)
    else if (code === 'BracketRight') this.speed = clampSpeed(this.speed + MOUSE_SPEED.step)
    else if (!repeat && code === 'KeyR') this.reload = true
    else if (!repeat && code === 'KeyQ') this.swap = true
    return true
  }

  /** A key went down in a line he types over the match: no press of the shooter's, but whoever still holds W when that is said walks. */
  typed(code: string): void {
    if (HELD.has(code) && code !== 'Space') this.held.add(code)
  }

  private down(...codes: string[]): 0 | 1 {
    return codes.some((c) => this.held.has(c)) ? 1 : 0
  }

  /** Shift is down with a walk key: to run, and for no chord of the desk's. */
  get running(): boolean {
    return this.down('ShiftLeft', 'ShiftRight') === 1 && this.down('KeyW', 'KeyA', 'KeyS', 'KeyD') === 1
  }

  keyUp(code: string): void {
    this.held.delete(code)
  }

  /** T is the desk's call-out and goes on to it; here it says the player is at the game. */
  calledOut(): void {
    this.talk = true
  }

  /** The keys went elsewhere: nothing stays held down. */
  letGo(): void {
    this.held.clear()
    this.freeMouse()
  }

  /**
   * The mouse alone went, while he types over the match. A key that was down stays so until it comes up: no second press tells of
   * it, and whoever shouted on the run stood still among the dead with W down (2026-12-29).
   */
  freeMouse(): void {
    this.button = false
    this.pulls = []
    this.pending = { yaw: 0, pitch: 0 }
    this.keyTurn = { yaw: 0, pitch: 0 }
  }

  /** How far the view has turned past the last step: the picture adds it on, so nothing waits for a step. */
  ahead(): Turn {
    return this.pulls.reduce((a, p) => ({ yaw: a.yaw + p.yaw, pitch: a.pitch + p.pitch }), this.pending)
  }

  /** The input for one step, taking what has gathered since the last. */
  next(): DeadwatchInput {
    const turn = { yaw: 0, pitch: 0 }
    let trigger = this.button || this.held.has('Space')
    // A pull needs the trigger let go before it: one step of rest between two quick ones. It fires where the view was
    // when it was pulled; what the mouse has moved since goes into the step after.
    if (this.pulls.length > 0) {
      trigger = !this.wasTrigger
      if (trigger) Object.assign(turn, this.pulls.shift())
    } else {
      Object.assign(turn, this.pending)
      this.pending = { yaw: 0, pitch: 0 }
    }
    this.wasTrigger = trigger
    this.keyTurn.yaw = ramp(this.keyTurn.yaw, this.down('ArrowRight') - this.down('ArrowLeft'))
    this.keyTurn.pitch = ramp(this.keyTurn.pitch, this.down('ArrowUp') - this.down('ArrowDown'))
    turn.yaw += this.keyTurn.yaw * KEY_TURN.yaw * DT
    turn.pitch += this.keyTurn.pitch * KEY_TURN.pitch * DT
    const input: DeadwatchInput = {
      walk: { fwd: this.down('KeyW') - this.down('KeyS'), side: this.down('KeyD') - this.down('KeyA') },
      turn,
      trigger,
      run: this.down('ShiftLeft', 'ShiftRight') === 1,
      reload: this.reload,
      swap: this.swap,
      talk: this.talk,
    }
    this.reload = this.swap = this.talk = false
    return input
  }
}

/** An arrow key's share of full speed: from a nudge up to 1 while it is held, nothing the moment it is let go. */
function ramp(now: number, want: number): number {
  if (want === 0) return 0
  const was = Math.sign(now) === want ? Math.abs(now) : KEY_TURN.from
  return want * Math.min(1, was + ((1 - KEY_TURN.from) / KEY_TURN.ramp) * DT)
}
