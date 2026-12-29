import type { MouseEvent } from 'react'
import { SPEAKERS } from '../cast'
import { SOUND_IDS } from '../sounds'

const TITLES = { thing: 'Things, hit', creature: 'Animals and people', word: 'He makes the noise himself', squeak: 'He squeaks', special: 'Heard once' } as const
const LINES: readonly (readonly [keyof typeof SPEAKERS, string])[] = [
  ['mom', "It's the scenic route."], ['kid', 'Are we there yet?'], ['grandma', "It's lovely."], ['news', 'Sunny, all week, with a chance of'], ['man', 'No harm done!'], ['pegs', 'Is there more water?'], ['ducks', 'Who parked this here?'],
]

/** Every sound that has a name. The name is what one writes into a moment to have it heard. */
export function Names({ say }: { say(kind: string, power?: number, what?: string): void }) {
  /** On the left of the button a nudge, on the right at full speed. */
  const hit = (id: string) => (e: MouseEvent<HTMLButtonElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    say('bump', e.detail ? Math.max(0.05, Math.min(1, (e.clientX - b.left) / b.width)) : 1, id)
  }
  return (
    <section className="wn-names">
      <div className="wn-title"><h2>Every sound by its name</h2></div>
      {(['thing', 'creature', 'word', 'squeak', 'special'] as const).map((group) => (
        <div key={group}>
          <h3>{TITLES[group]}{group === 'thing' && <small>the further right you click, the harder</small>}</h3>
          <div className="wn-chips wn-small">
            {SOUND_IDS.filter((s) => s.group === group).map(({ id }) => (
              <button key={id} className={group === 'thing' ? 'wn-hard' : ''} onClick={group === 'thing' ? hit(id) : () => say('sound', 1, `${group}.${id}`)}>{id}</button>
            ))}
          </div>
        </div>
      ))}
      <h3>They talk</h3>
      <div className="wn-chips wn-small">
        {LINES.map(([who, line]) => <button key={who} onClick={() => say('say', 1, `${who}: ${line}`)}>{who}: {line}</button>)}
      </div>
    </section>
  )
}
