// What is kept for some metres and then drawn anew: the wide shadow, the world from above, the cover of the grass, what stands still in the shadow round him. On a good machine each is drawn whole as soon as it is due. A
// weaker one draws it a part at a time, one part in a picture, while the one before is still shown: whole they came three in one picture now and then, and that was three times as heavy as all others (2027-01-01).
import type { Target } from './gpu'
import type { Part } from './still'

/** Whose part this picture draws: of whoever is at it already, or else of the first who asks. */
export interface Turn { who: object | null }

/** `make`: a picture of this kind. `What`: what it is drawn of, from where and for which sun. */
export function byTurns<What>(make: () => Target) {
  let coming: Target | null = null, job: { what: What; i: number; of: number } | null = null, now: 'whole' | 'part' | null = null
  const me = {
    shown: make(),
    /** What the one that is shown was drawn of: null, there is none. */
    of: null as What | null,
    get busy() { return !!job },
    /** Something has come or gone that is in it: it is due, but what is shown will do until the next one is there. */
    old: false,
    /** At the beginning of a picture, before anybody is told what is shown in it. `due`: it ought to be drawn anew, of that; `parts`: in so many, and 1: in this very picture, as where he has been set down somewhere else. `fits`: whether one that is under way will
     * do there. */
    plan(due: What | null, parts: number, turn: Turn, fits: (what: What) => boolean = () => false): void {
      now = null
      if (job && job.i === job.of) {
        ;[me.shown, coming] = [coming!, me.shown]
        me.of = job.what
        job = null
        // Where he has got to meanwhile is asked in the next picture.
        due = null
      }
      if (!me.of || (parts < 2 && !(job && fits(job.what)))) {
        if (!due) return
        job = null
        me.of = due
        me.old = false
        now = 'whole'
      } else if ((job || due) && (!turn.who || turn.who === me)) {
        turn.who = me
        if (!job) {
          job = { what: due!, i: 0, of: parts }
          me.old = false
        }
        now = 'part'
      }
    },
    /** And then draws what is planned. `begin` begins a picture, a new one is cleared first; `done` gets one that has all of it. */
    draw(begin: (to: Target, fresh: boolean) => void, draw: (what: What, part?: Part) => void, done?: (to: Target) => void): void {
      if (now === 'whole') {
        begin(me.shown, true)
        draw(me.of!)
        done?.(me.shown)
      } else if (now === 'part' && job) {
        const to = (coming ??= make())
        begin(to, !job.i)
        draw(job.what, { i: job.i++, of: job.of })
        if (job.i === job.of) done?.(to)
      }
      now = null
    },
    /** What is shown is of no use any more. */
    forget(): void { me.of = job = null },
    dispose(): void {
      me.shown.dispose()
      coming?.dispose()
    },
  }
  return me
}
export type ByTurns<What> = ReturnType<typeof byTurns<What>>
