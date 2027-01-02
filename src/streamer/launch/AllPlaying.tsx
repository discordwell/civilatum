import { memo } from 'react'
import { pop, progress } from '../builds/titles/frame'
import { CHANNELS, YOURS } from '../content/login'
import { Studio } from '../identity/ChannelArt'
import { Lines } from '../identity/Channels'
import { Mark, Wordmark } from '../identity/Login'
import { character } from '../senses/vtuber/cast'
import { Vtuber } from '../senses/vtuber/Vtuber'
import { fmtInt } from '../ui/format'
import { Icon } from '../ui/icons'
import '../ui/windows/facecam/facecam.css'
import { Box, Dave } from './Cameos'
import { MiniGame, type Feed } from './MiniGame'
import { PACE } from './strips/reel'
import { Name } from './Name'
import { useStill } from './still'
import { useUnit } from './unit'
import './directory.css'

const titles = {
  gary: 'my boss is playing it too',
  lagsalot: 'MOTHER I AM AT THE TOP',
  chum: 'for the last time: NOT a mouse',
  slots: 'he woke up. he plays cheese now',
  bigTony: 'how I pay my taxes in cheese',
  code: 'making a cheese game with AI (day 401)',
  telly: '10 hours of falling (I CRIED)',
}

const order = ['gary', 'lagsalot', 'chum', 'slots', 'bigTony', 'code', 'telly', 'mine'] as const
const turnSec = 2.75
export const directorySec = turnSec * order.length
/** So many seconds into his turn one sees who is under the fin (strips/reel.ts). */
const SEEN = .75
const viewers = { gary: 61204, bigTony: 730, lagsalot: 1285, chum: 8127, slots: 40111, code: 219, telly: 16504 }

function Clock({ at }: { at: number }) {
  const time = (35971 + Math.floor(at)) % 36001
  const stamp = [time / 3600, time / 60 % 60, time % 60].map(x => String(Math.floor(x)).padStart(2, '0'))
  return <div className="lg-play">
    {stamp.join(':')} / 10:00:00<i style={{ width: `${time / 360}%` }}/>
  </div>
}

function Punchline({ feed, at, turn }: { feed: Feed; at: number; turn: number }) {
  const up = pop(progress(turn, 0, .28))
  switch (feed) {
    case 'gary':
      return <div className="lg-mail" style={{ transform: `translateY(${110 - 110 * up}%)` }}>
        <b>Boss</b>one more try{turn > 1.3 && <small>×{Math.min(14, 2 + Math.floor((turn - 1.3) * 21))}</small>}
      </div>
    case 'lagsalot': {
      const distance = Math.round(28 * (1 - progress(turn, .76, .47) ** 2))
      return <b className="ln-metres" data-bottom={distance === 0}
        style={{ scale: String(1 + Math.sin(progress(turn, 1.23, .32) * Math.PI) * .3) }}>{distance} m</b>
    }
    case 'chum':
      return <Lines start={1} lines={turn < SEEN ? ['hi mouse'] : ['hi mouse', 'MOUSE']}/>
    case 'bigTony':
      return <div className="lg-board">
        <div><b>Step 1</b> be a mouse</div>
        {turn > .66 && <div><b>Step 2</b> roll away</div>}
      </div>
    case 'code':
      return <div className="ln-command">
        <div><b>❯</b> {'make a cheese'.slice(0, Math.floor(turn * 22))}<i/></div>
        {turn > .7 && '1 box, yellow, as is tradition'}
      </div>
    case 'slots':
      return <Lines start={0} lines={turn < .76 ? ['shhh'] : ['shhh', 'he’s concentrating']}/>
    case 'telly':
      return <Clock at={at}/>
  }
}

const Channel = memo(function Channel({ feed, at, turn, still }: { feed: Feed; at: number; turn: number; still: boolean }) {
  const info = CHANNELS[feed]
  const name = 'name' in info ? info.name : character(feed).name
  const on = turn >= 0
  const angry = feed === 'lagsalot' && turn > .77 || feed === 'chum' && turn > SEEN || feed === 'telly' && on
  const mood = angry ? 'frustrated' : feed === 'telly' ? 'bored' : on || feed === 'gary' ? 'happy' : 'neutral'
  return <article className="ln-feed" data-feed={feed} data-on={on}>
    <div className="ln-video">
      <MiniGame at={at} feed={feed} turn={turn} still={still}/>
      {feed === 'slots' ? <Dave at={at} awake={on}/> : feed === 'code' ? <Box at={at} done={turn > .7}/> :
        <div className="ln-player">
          {feed === 'telly' && on && <div className="ln-tears"/>}
          <Vtuber cut who={feed} mood={mood} label={name} at={at} previewAt={0}
            voice={{ talk: on ? 1 : .35, yell: angry }}/>
        </div>}
      <span className="lg-status">LIVE</span>
      <span className="lg-count"><Icon name="eye"/>{fmtInt(viewers[feed])}</span>
      {(on || feed === 'telly') && <Punchline feed={feed} at={at} turn={turn}/>}
    </div>
    <div className="ln-about">
      <strong>{titles[feed]}</strong>
      <div className="ln-handle">{name}
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
          <path fill="#b589ff" d="M8 0l2 1.7 2.7-.2.7 2.6 2.2 1.5-.9 2.5.9 2.4-2.2 1.5-.7 2.6-2.7-.2L8 16
            l-2-1.6-2.7.2-.7-2.6-2.2-1.5.9-2.4-.9-2.5 2.2-1.5.7-2.6 2.7.2Z"/>
          <path d="M4.5 8L7 10.5l4.7-5" fill="none" stroke="#211439" strokeWidth="2"/>
        </svg>
      </div>
    </div>
  </article>
})

function Mine({ name, turn }: { name: string; turn: number }) {
  return <article className="ln-feed ln-mine" data-on={turn >= 0}>
    <div className="ln-video">
      <Studio/>
      <span className="lg-note">{'gone\noutside'}</span>
      <span className="lg-status">{YOURS.offline}</span>
      <Lines start={2} lines={['he shipped it', 'so what now', 'GAME TWO WHEN'].slice(0, turn < .8 ? 2 : 3)}/>
    </div>
    <div className="ln-about">
      <strong><Name name={name}/><b>YOU</b></strong>
      <div className="ln-handle"><Icon name="eye"/>40,000 waiting for you</div>
    </div>
  </article>
}

const Feeds = memo(function Feeds({ at, name, still }: { at: number; name: string; still: boolean }) {
  return <div className="ln-feeds">
    {order.map((feed, i) => {
      const since = at % directorySec - i * turnSec
      const turn = still ? 1.7 : since >= 0 && since < turnSec ? since : -1
      return feed === 'mine' ? <Mine key={feed} name={name} turn={turn}/> :
        <Channel key={feed} feed={feed} turn={turn} at={at + i * 1.7} still={still}/>
    })}
  </div>
})

export function AllPlaying({ at, name, playing, still: hold }: {
  at: number
  name: string
  playing: number
  still?: boolean
}) {
  const still = useStill() || !!hold
  return <div className="sm-screen ln-site" {...useUnit(80)}>
    <nav className="lg-nav" aria-label="Streamr.tv">
      <Mark size={32}/><Wordmark/>
      <span className="lg-nav-link">Following</span>
      <span className="lg-nav-link selected">Browse</span>
      <span className="lg-nav-more">···</span>
      <span className="lg-nav-search">
        Search
        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2.5">
          <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>
        </svg>
      </span>
      <span className="ln-next">Continue <kbd>↵</kbd></span>
    </nav>
    <header>
      <h1>Big Cheese</h1> by <Name name={name}/>
      <strong>{fmtInt(playing)} playing now</strong>
    </header>
    <Feeds name={name} still={still} at={still ? 1.7 : Math.floor(at * PACE) / PACE}/>
  </div>
}
