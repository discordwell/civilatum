// The walkable world: the one view of every place you stand in (your apartment, the hallway, the roof, the lobby, the
// laundry room, the street), with you in it, the camera following you where the place is wider than the screen.
//
// (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment. Ultimately when you go to buy
// Claude accounts from other people, you walk outside your apartment and you can walk to... I don't know. There's a
// little world for you to explore, not a big world."
// (user, 2026-11-28) "The guy lives in an apartment complex. He can go by apartment neighbors and stuff. Having a
// street is fine. A bodega or cafe, or some place to buy food, is fine but a lot of it is just him being in his
// apartment complex."
//
// The sim says where you are (player.view + player.x, sim/world.ts); this draws it, smoothed between ticks (body.ts).
// The arrow keys are the shell's (shell/keys.ts); the other keys of a place are here: the visit's 1-3, Enter and L,
// T at the bodega, F the fridge, P the phone, Z the bed, and the digits of whatever is open. The HUD's hunger readout
// opens the phone too, while you are hangry (world/phone.ts).
import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { NEIGHBORS, PLAYER_UNIT } from '../../content/neighbors'
import { WORK_END_MIN } from '../../sim/types'
import type { GameState, Place, SpotId } from '../../sim/types'
import { caller, friendshipToAsk, neighborDef, offeredPitches } from '../../sim/systems/neighbors'
import { canUse } from '../../sim/util'
import { DOOR_SEC, PLACE_IDS, STAIRS_SEC, WALK_SPEED, YOUR_DOOR, findSpot, nearestSpot, neighborSpot, spot, spotsIn, whereOf } from '../../sim/world'
import type { Spot } from '../../sim/world'
import { sfx } from '../audio'
import { Kbd, StatusPill, WorldScope, cx, fmtTimer } from '../kit'
import { act, getState, onEvents, simRate, useGame } from '../store'
import { digitOf, useEscape, useViewKeys, walkTo } from '../shell/keys'
import { sideGlow, skyAt } from '../shell/model'
import { ROOM_ART, RoomScene } from '../shell/RoomScene'
import { Conversation, moodOf } from '../hallway/Conversation'
import { doorLook, firstName, plateName } from '../hallway/facts'
import { doorTag } from '../hallway/Door'
import { lookOf } from '../hallway/looks'
import type { Look } from '../hallway/looks'
import { Avatar } from './Avatar'
import { useBody } from './body'
import type { Body } from './body'
import { GROUND_Y, PERSON_H, WALL_BASE } from './building'
import { HallwayScene } from './HallwayScene'
import type { HallDoor } from './HallwayScene'
import { LaundryScene } from './LaundryScene'
import { LOBBY_COUCH, LobbyScene } from './LobbyScene'
import { SCALE, cameraPx, onScreen, poseOf, promptFor, pxPerSec, spotPx } from './places'
import type { Prompt } from './places'
import { REGULAR_HEIGHTS, Regular } from './Regular'
import type { RegularWho } from './Regular'
import { ROOF_CHESS, RoofScene } from './RoofScene'
import { STAIRWELL_ART } from './Stairwell'
import { BODEGA_SILL, StreetScene } from './StreetScene'
import { BedPanel, Doorway, ErrandNote, FridgePanel, PhonePanel, ShopPanel, fridgeFoods } from './WorldPanels'
import { onPhone, takePhone } from './phone'
import { DELIVERY_MENU } from '../../content/food'
import './WorldView.css'

/** How far the world lifts while you talk to someone, so you both stand clear of the conversation panel. */
const TALK_LIFT = 210

type Pop = { kind: 'fridge' } | { kind: 'phone' } | { kind: 'bed' } | { kind: 'shop'; at: SpotId }

/** Your own door, from the hallway: violet laptop light under it, a note that lies, and a mat with a mission statement. */
const YOUR_DOOR_LOOK: Look = { skin: '#e8b896', hair: '#3a2a1e', hairStyle: 'short', top: '#3d4a5c', topStyle: 'hoodie', extras: [], room: '#9c7bff', leak: '#9c7bff', door: '#4a3352', decor: 'plain', mat: 'SHIP IT' }

const REGULAR_OF: Record<string, RegularWho> = { mina: 'cryptographer', pax: 'founder', gus: 'owner' }

export function WorldView() {
  const s = useGame()
  const body = useBody()
  const place = body.place
  const sc = SCALE[place]
  const cam = cameraPx(place, body.x)
  const [pop, setPop] = useState<Pop | null>(null)
  const hands = canUse(s, place)
  const convo = s.neighbors.convo
  const prompt = promptFor(s)
  const near = nearestSpot(whereOf(s.player))

  // What you opened shuts when you walk off, get busy, or leave its spot. (The sim's walking, not the drawn body's:
  // that is a tick behind, and a trip that opens the fridge on arrival would shut it again at once.)
  const popSpot: SpotId | null = pop?.kind === 'shop' ? pop.at : pop?.kind === 'fridge' ? 'room/fridge' : null
  const popGone = pop !== null && (s.player.walk !== 0 || !hands || (popSpot !== null && near?.id !== popSpot))
  useEffect(() => {
    if (popGone) setPop(null)
  }, [popGone])
  // Up at the fridge or a shop's counter opens it (the sim's spotUsed).
  useEffect(
    () =>
      onEvents((ev) => {
        if (ev.type !== 'spotUsed') return
        if (ev.spot === 'room/fridge') {
          sfx('open')
          setPop({ kind: 'fridge' })
        } else if ((findSpot(ev.spot)?.stock.length ?? 0) > 0) {
          sfx('open')
          setPop({ kind: 'shop', at: ev.spot })
        }
      }),
    [],
  )
  // The HUD's hunger readout asks for the phone (Hungr): from a laptop it stood you up, and this is the world drawn.
  useEffect(() => {
    const open = () => {
      if (takePhone()) setPop({ kind: 'phone' })
    }
    open()
    return onPhone(open)
  }, [])

  const close = () => {
    sfx('close')
    setPop(null)
  }
  // Esc shuts what is open and the day runs on; the next Esc pauses.
  useEscape(pop !== null, close)
  const goTo = (id: SpotId) => {
    setPop(null)
    walkTo(id)
  }
  const sleep = () => {
    act({ type: 'clock/sleep' })
    const now = getState()
    sfx(now.clock.phase !== 'day' || now.player.goTo?.onArrival === 'sleep' ? 'close' : 'deny')
    setPop(null)
  }
  const toggle = (kind: 'phone' | 'bed') => {
    sfx(pop?.kind === kind ? 'close' : 'open')
    setPop((cur) => (cur?.kind === kind ? null : { kind }))
  }
  const eat = (foodId: string) => {
    sfx('click')
    act({ type: 'economy/eat', foodId })
    setPop(null)
  }
  // Hungr takes an order only while you are hangry, one at a time: a refused order buzzes, and the sim's toast says why.
  const order = (foodId: string) => {
    act({ type: 'economy/order', foodId })
    sfx(getState().economy.delivery?.foodId === foodId ? 'send' : 'deny')
  }
  const shop = (foodId: string) => {
    sfx('click')
    act({ type: 'economy/shop', foodId })
    if (findSpot(pop?.kind === 'shop' ? pop.at : '')?.stock.find((l) => l.foodId === foodId)?.ready) setPop(null)
  }
  const pitch = (pitchId: string) => {
    sfx('click')
    act({ type: 'neighbors/pitch', pitchId })
  }
  const favor = () => {
    sfx('send')
    act({ type: 'neighbors/favor' })
  }
  const leave = () => {
    sfx('close')
    act({ type: 'neighbors/leave' })
  }
  const answer = (option: number) => {
    if (!canUse(s, place)) return sfx('deny')
    sfx('click')
    act({ type: 'neighbors/answer', option })
  }

  const onKey = (e: KeyboardEvent): boolean => {
    if (e.ctrlKey || e.metaKey || e.altKey) return false
    const k = e.key.toLowerCase()
    const n = digitOf(e)
    const st = getState()
    const c = st.neighbors.convo
    // The visit holds 1-3, Enter and L while it is on.
    if (c && hands) {
      if (n > 0 && (c.stage === 'greeting' || c.stage === 'pitching')) {
        const p = offeredPitches(st)[n - 1]
        if (!p || n > 3) return false
        pitch(p.id)
        return true
      }
      if (e.key === 'Enter' && c.stage === 'favor') return favor(), true
      if (e.key === 'Enter' && (c.stage === 'agreed' || c.stage === 'refused')) return leave(), true
      if (k === 'l') return leave(), true
    }
    if (n > 0 && pop?.kind === 'fridge') {
      const id = fridgeFoods(st)[n - 1]
      if (!id) return false
      eat(id)
      return true
    }
    if (n > 0 && pop?.kind === 'phone') {
      const f = DELIVERY_MENU[n - 1]
      if (!f) return false
      order(f.id)
      return true
    }
    if (n > 0 && pop?.kind === 'shop') {
      const line = findSpot(pop.at)?.stock[n - 1]
      if (!line) return false
      shop(line.foodId)
      return true
    }
    if (k === 'f' && place === 'room') {
      if (pop?.kind === 'fridge') close()
      else goTo('room/fridge')
      return true
    }
    if (k === 'p') return toggle('phone'), true
    if (k === 'z') {
      if (st.clock.minute < WORK_END_MIN) sleep() // the sim says no, and its toast says when
      else toggle('bed')
      return true
    }
    if (e.key === 'Enter' && pop?.kind === 'bed') return sleep(), true
    return false
  }
  for (const v of PLACE_IDS) useViewKeys(v, onKey)

  const talkingHere = convo !== null && neighborSpot(convo.neighborId)?.place === place
  const lift = talkingHere ? TALK_LIFT : 0
  const youPx = body.x * sc.pxPerPace
  const toScreen = (px: number) => onScreen(px, cam)
  const knock = caller(s)
  const doorwayOpen = knock?.knock.open === true

  return (
    <WorldScope world="game" fill className={cx('wv', `wv-${place}`, body.moving && 'wv-moving', s.clock.paused && 'wv-paused')}>
      <div className="wv-world" style={{ transform: `translateY(${-lift}px)` }}>
        <Scene s={s} place={place} cam={cam}>
          <Actors s={s} place={place} body={body} />
        </Scene>
        <div className="wv-over" style={{ transform: `translateX(${onScreen(0, cam)}px)` }}>
          <SpotTargets s={s} place={place} hands={hands || body.moving} onGo={goTo} />
          <Marks s={s} place={place} />
          {prompt && !body.moving && pop === null && <PromptBubble prompt={prompt} />}
          <BusyRing s={s} x={youPx} y={sc.ground - sc.size * 1.12} />
        </div>
      </div>
      {doorwayOpen && <Doorway s={s} x={doorwayAt(place, toScreen)} y={place === 'room' ? 120 : 150} keyed={pop === null} onAnswer={answer} />}
      <ErrandNote s={s} onGo={goTo} />
      {pop?.kind === 'fridge' && <FridgePanel s={s} onEat={eat} onClose={close} onBodega={() => goTo('street/bodega')} onPhone={() => toggle('phone')} />}
      {pop?.kind === 'phone' && <PhonePanel s={s} onOrder={order} onClose={close} />}
      {pop?.kind === 'bed' && <BedPanel s={s} onSleep={sleep} onClose={close} />}
      {pop?.kind === 'shop' && <ShopPanel s={s} at={spot(pop.at)} left={besideSpot(toScreen(spotPx(spot(pop.at))))} onBuy={shop} onClose={close} />}
      {convo && talkingHere && (
        <div className="wv-deck">
          <Conversation s={s} convo={convo} who={{ state: s.neighbors.list.find((x) => x.id === convo.neighborId)!, def: neighborDef(convo.neighborId) }} onPitch={pitch} onFavor={favor} onLeave={leave} />
        </div>
      )}
    </WorldScope>
  )
}

/** A shop's counter opens beside its spot, on the side with room, so the shop and its keeper stay in view. */
const besideSpot = (sx: number): number => Math.max(24, Math.min(1440 - 484, sx > 720 ? sx - 540 : sx + 80))

/** Where your doorway is on the screen: the apartment's front door, or your door in the hallway. */
function doorwayAt(place: Place, toScreen: (px: number) => number): number {
  return place === 'room' ? ROOM_ART.door.x + 110 : toScreen(spotPx(spot(YOUR_DOOR))) + 70
}

// ---------- the scene ----------

function Scene({ s, place, cam, children }: { s: GameState; place: Place; cam: number; children: ReactNode }) {
  const minute = s.clock.minute
  const cameraX = cam / SCALE[place].pxPerPace
  switch (place) {
    case 'room':
      return <RoomPlace s={s}>{children}</RoomPlace>
    case 'hallway':
      return (
        <HallPlace s={s} cameraX={cameraX}>
          {children}
        </HallPlace>
      )
    case 'roof':
      return <RoofScene minute={minute} cameraX={cameraX}>{children}</RoofScene>
    case 'lobby':
      return <LobbyScene minute={minute} cameraX={cameraX}>{children}</LobbyScene>
    case 'laundry':
      return <LaundryScene minute={minute} cameraX={cameraX}>{children}</LaundryScene>
    case 'street':
      return <StreetScene minute={minute} cameraX={cameraX}>{children}</StreetScene>
  }
}

/** The apartment: the bedroom drawing, with the actors over it at the same scale. Sitting down, it zooms into the laptop. */
function RoomPlace({ s, children }: { s: GameState; children: ReactNode }) {
  const d = s.economy.delivery
  const k = s.neighbors.knock
  const b = s.player.busy
  const throughDoor = b?.kind === 'door' && s.player.view === 'room'
  const door = k?.open && s.player.view === 'room' ? { visitor: lookOf(k.neighborId) } : throughDoor ? 'open' : 'shut'
  const doorKey = typeof door === 'object' ? `v-${k?.neighborId}` : door
  const sitting = b?.kind === 'sitting' ? b.then : null
  const zoom = sitting === 'work' || sitting === 'home' ? ROOM_ART.screen[sitting] : null
  return (
    <div className={cx('wv-room', zoom && 'wv-room-sit')} style={zoom ? ({ transformOrigin: `${zoom.x}px ${zoom.y}px`, ['--k' as string]: zoom.k, ['--tx' as string]: `${720 - zoom.x}px`, ['--ty' as string]: `${420 - zoom.y}px` } as CSSProperties) : undefined}>
      <RoomSceneDoor key={doorKey} s={s} door={door} delivery={d === null ? 'none' : d.eta > 0 ? 'coming' : 'door'} />
      <svg className="wv-actors" viewBox="0 0 1440 840" aria-hidden="true">
        {children}
      </svg>
    </div>
  )
}

function RoomSceneDoor({ s, door, delivery }: { s: GameState; door: 'shut' | 'open' | { visitor: Look }; delivery: 'none' | 'coming' | 'door' }) {
  return <RoomScene sky={skyAt(s.clock.minute)} work={sideGlow(s, 'work')} home={sideGlow(s, 'home')} delivery={delivery} door={door} />
}

/** The hallway: each neighbour's door as their state draws it, yours with whoever knocks, and the stairwell. */
function HallPlace({ s, cameraX, children }: { s: GameState; cameraX: number; children: ReactNode }) {
  const k = caller(s)
  const convo = s.neighbors.convo
  const b = s.player.busy
  const doors: HallDoor[] = spotsIn('hallway')
    .filter((sp) => sp.use.kind !== 'stairs')
    .map((sp) => {
      const x = spotPx(sp)
      if (!sp.who) {
        const through = b?.kind === 'door' && s.player.view === 'hallway' && Math.abs(s.player.x - sp.x) <= sp.reach
        return {
          key: 'you',
          x,
          unit: PLAYER_UNIT,
          plate: '(YOU)',
          look: YOUR_DOOR_LOOK,
          open: through,
          nobody: true,
          mood: 'neutral',
          visitor: k ? { look: lookOf(k.neighbor.id), mood: k.knock.open ? 'neutral' : 'wary' } : undefined,
          extra: <YourDoorNote />,
        }
      }
      const n = s.neighbors.list.find((x) => x.id === sp.who)!
      const def = NEIGHBORS.find((d) => d.id === sp.who)!
      const look = doorLook(s, n)
      const face = convo && convo.neighborId === n.id ? moodOf(convo.stage, n.friendship, friendshipToAsk(def)) : look.kind === 'cold' ? 'wary' : 'neutral'
      return { key: n.id, x, unit: def.unit, plate: plateName(def), look: lookOf(def.id), open: look.kind === 'open', mood: face, lit: look.kind === 'recruited' }
    })
  const going = b?.kind === 'stairs' && s.player.view === 'hallway' ? (b.then === 'roof' ? 'up' : 'down') : null
  return (
    <HallwayScene minute={s.clock.minute} cameraX={cameraX} doors={doors} stairsX={spotPx(spot('hallway/stairs'))} going={going}>
      {children}
    </HallwayScene>
  )
}

function YourDoorNote() {
  return (
    <g transform="rotate(4 66 86)">
      <rect x="46" y="66" width="40" height="36" fill="#ffe066" />
      <text x="66" y="80" className="hw-svg-sign" textAnchor="middle" fill="#333">
        BACK IN 5
      </text>
      <text x="66" y="92" className="hw-svg-tiny" textAnchor="middle" fill="#666">
        (lie)
      </text>
    </g>
  )
}

// ---------- the people ----------

/** Where you are drawn standing aside, to let the person you face be seen: a doorway, a visit, the bodega's window. */
function asideOf(s: GameState, place: Place, body: Body): number {
  if (body.moving || s.player.busy) return 0
  const near = nearestSpot(whereOf(s.player))
  if (!near) return 0
  const size = SCALE[place].size
  const k = s.neighbors.knock
  if (k?.open && (near.id === YOUR_DOOR || near.id === 'room/door')) return -0.42 * size
  if (near.id === 'street/bodega') return -0.46 * size
  if (place === 'hallway' && near.who && s.neighbors.convo?.neighborId === near.who) return -0.42 * size
  return 0
}

function Actors({ s, place, body }: { s: GameState; place: Place; body: Body }) {
  const sc = SCALE[place]
  const b = s.player.busy
  const convo = s.neighbors.convo
  const regulars = spotsIn(place).filter((sp) => sp.who && REGULAR_OF[sp.who])
  const pose = poseOf(s, body.moving)
  const aside = asideOf(s, place, body)
  const x = body.x * sc.pxPerPace + aside
  const facing = aside !== 0 ? 1 : body.facing
  const seatY = s.player.view === 'home' || (b?.kind === 'sitting' && b.then === 'home') ? ROOM_ART.seat.home.y : sc.ground
  const climbing = b?.kind === 'stairs' && pose.climb
  return (
    <g>
      {regulars.map((sp) => {
        const who = REGULAR_OF[sp.who!]!
        const n = s.neighbors.list.find((x) => x.id === sp.who)
        const talking = convo?.neighborId === sp.who
        const mood = talking && n ? moodOf(convo!.stage, n.friendship, friendshipToAsk(neighborDef(sp.who!))) : undefined
        const at = regularAt(who)
        return <Regular key={sp.id} who={who} talking={talking} mood={mood} size={who === 'owner' ? sc.size : PERSON_H} x={at.x} y={at.y} />
      })}
      {climbing ? (
        <Climb s={s} place={place} way={pose.climb!} />
      ) : (
        <g key={place} className={cx('wv-you', b?.kind === 'door' && 'wv-through')} style={{ transform: `translate(${x}px, ${seatY}px)`, ['--door' as string]: `${DOOR_SEC / simRate()}s` } as CSSProperties}>
          <g className="wv-body">
            {/* Sim paces a second, in real px a second: slower typing the words (store simRate). */}
            <Avatar pose={pose.pose} facing={facing} size={sc.size} x={0} y={0} pxPerSec={pxPerSec(place, WALK_SPEED) * simRate()} />
          </g>
        </g>
      )}
    </g>
  )
}

/** Where a regular sits or leans, in their scene's px. */
function regularAt(who: RegularWho): { x: number; y: number } {
  if (who === 'cryptographer') return { x: ROOF_CHESS.stools[1], y: ROOF_CHESS.seatY + REGULAR_HEIGHTS.seat * PERSON_H }
  if (who === 'founder') return { x: LOBBY_COUCH.seats[1], y: LOBBY_COUCH.seatY + REGULAR_HEIGHTS.seat * PERSON_H }
  return BODEGA_SILL
}

/**
 * One flight of the stairwell, up or down, over the sim's STAIRS_SEC: from where you stand onto the flight, along
 * it, and out of sight. Every level draws the hallway's stairwell at 1:1 (building.tsx stairsArt), so the flights'
 * art units are the place's px from the stairwell's corner.
 */
function Climb({ s, place, way }: { s: GameState; place: Place; way: 'up' | 'down' }) {
  const sc = SCALE[place]
  const foot = spotPx(spot(`${place}/stairs` as SpotId))
  const ox = foot - STAIRWELL_ART.stairsX
  const oy = WALL_BASE - STAIRWELL_ART.floorY
  const f = STAIRWELL_ART[way]
  const x0 = s.player.x * sc.pxPerPace
  const x1 = ox + f.start[0]
  const y1 = oy + f.start[1]
  const x2 = x1 + f.steps * f.step[0]
  const y2 = y1 + f.steps * f.step[1]
  const style = {
    ['--x0' as string]: `${x0}px`,
    ['--y0' as string]: `${GROUND_Y}px`,
    ['--x1' as string]: `${x1}px`,
    ['--y1' as string]: `${y1}px`,
    ['--x2' as string]: `${x2}px`,
    ['--y2' as string]: `${y2}px`,
    ['--climb' as string]: `${STAIRS_SEC / simRate()}s`,
  } as CSSProperties
  return (
    <g className="wv-climb" style={style}>
      <Avatar pose="stairs" climb={way} facing={f.facing} size={sc.size} x={0} y={0} pxPerSec={(Math.abs(f.steps * f.step[0]) / STAIRS_SEC) * simRate()} />
    </g>
  )
}

// ---------- what you can click, and what it says ----------

/** Every spot of the place as a click target over its object: a click walks you there and uses it (player/goTo). */
function SpotTargets({ s, place, hands, onGo }: { s: GameState; place: Place; hands: boolean; onGo: (id: SpotId) => void }) {
  return (
    <>
      {spotsIn(place).map((sp) => {
        const box = hitBox(sp)
        const disabled = !hands || s.clock.phase !== 'day'
        return (
          <button
            key={sp.id}
            type="button"
            className="wv-hit"
            data-spot={sp.id}
            aria-label={sp.name}
            tabIndex={-1}
            disabled={disabled}
            style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onGo(sp.id)}
          />
        )
      })}
    </>
  )
}

/** The box a spot's object takes on screen, in its place's px. */
function hitBox(sp: Spot): { x: number; y: number; w: number; h: number } {
  const sc = SCALE[sp.place]
  const x = spotPx(sp)
  if (sp.place === 'hallway' && sp.use.kind !== 'stairs') return { x: x - 62, y: WALL_BASE - 296 + 20, w: 124, h: 296 }
  if (sp.use.kind === 'stairs') return { x: x - 60, y: WALL_BASE - 280, w: 120, h: 300 }
  if (sp.id === 'room/door') return { x: x - 100, y: ROOM_ART.door.top - 10, w: 200, h: ROOM_ART.door.bottom - ROOM_ART.door.top + 20 }
  if (sp.id === 'room/desk') return { x: 0, y: 470, w: 230, h: 330 }
  if (sp.id === 'room/bed') return { x: 990, y: 470, w: 450, h: 260 }
  if (sp.id === 'room/fridge') return { x: x - 80, y: 440, w: 160, h: 210 }
  const w = Math.max(100, sp.reach * 2 * sc.pxPerPace)
  return { x: x - w / 2, y: sc.ground - sc.size * 1.2, w, h: sc.size * 1.2 + 20 }
}

/** The prompt at your spot: a key glyph and at most two words, over the spot. */
function PromptBubble({ prompt }: { prompt: Prompt }) {
  const sp = prompt.spot
  const sc = SCALE[sp.place]
  // Over the spot: in the bedroom at the height of your head, on a hallway door over its frame, elsewhere over you.
  const y = sp.place === 'room' ? 410 : sp.place === 'hallway' && sp.use.kind !== 'stairs' ? WALL_BASE - 296 - 64 : sc.ground - sc.size * 1.38
  return (
    <div className="wv-prompt" style={{ left: spotPx(sp), top: y }} role="status" aria-label={prompt.lines.map((l) => `${l.key === 'ArrowUp' ? 'Up' : l.key === 'ArrowDown' ? 'Down' : 'T'}: ${l.words}`).join('. ')}>
      {prompt.lines.map((l) => (
        <span key={l.key} className="wv-prompt-line">
          <Kbd k={l.key === 't' ? 'T' : l.key} size="md" />
          <b>{l.words}</b>
        </span>
      ))}
    </div>
  )
}

/** Doing something with your hands: the seconds left, on you. */
function BusyRing({ s, x, y }: { s: GameState; x: number; y: number }) {
  const b = s.player.busy
  if (!b || b.kind === 'door' || b.kind === 'stairs' || b.kind === 'sitting' || b.total < 1) return null
  const left = Math.max(0, b.remaining)
  const done = 1 - left / Math.max(0.01, b.total)
  return (
    <div className="wv-busy" style={{ left: x, top: y, ['--done' as string]: done } as CSSProperties} role="status" aria-label={`${b.label}: ${Math.ceil(left)} seconds`}>
      <i aria-hidden="true" />
      <b>{fmtTimer(left)}</b>
    </div>
  )
}

/**
 * The marks on doors and regulars: a door's state (an account open, said no, not today), and, from the reveal on,
 * where you stand with each of them. Before the reveal nothing here says anything of friendship.
 */
function Marks({ s, place }: { s: GameState; place: Place }) {
  const revealed = s.neighbors.revealed
  const out: ReactNode[] = []
  for (const sp of spotsIn(place)) {
    if (!sp.who) continue
    const n = s.neighbors.list.find((x) => x.id === sp.who)
    if (!n) continue
    const def = neighborDef(sp.who)
    const x = sp.id === 'street/bodega' ? BODEGA_SILL.x : sp.who === 'mina' ? ROOF_CHESS.stools[1] : sp.who === 'pax' ? LOBBY_COUCH.seats[1] : spotPx(sp)
    const top = place === 'hallway' ? WALL_BASE - 296 + 166 : place === 'street' ? BODEGA_SILL.y - 200 : SCALE[place].ground - PERSON_H * 1.05
    const tag = place === 'hallway' ? doorTag(doorLook(s, n), revealed) : null
    out.push(
      <div key={sp.id} className="wv-mark" style={{ left: x, top }}>
        {tag && (
          <StatusPill tone={tag.tone} solid={tag.solid} dot={tag.solid}>
            {tag.text}
            {tag.when && <small> {tag.when}</small>}
          </StatusPill>
        )}
        {revealed && <FriendMark n={n.friendship} ask={friendshipToAsk(def)} who={firstName(def)} />}
      </div>,
    )
  }
  return <>{out}</>
}

/** Where you stand with someone, from the reveal: their friendship against what they open an account at. */
function FriendMark({ n, ask, who }: { n: number; ask: number; who: string }) {
  const tone = n >= ask ? 'ready' : n >= ask - 1 ? 'warm' : n < 0 ? 'cold' : 'even'
  return (
    <span className={cx('wv-friend', `wv-friend-${tone}`)} aria-label={`${who}: friendship ${n} of ${ask}`}>
      {Array.from({ length: Math.max(1, ask) }, (_, i) => (
        <i key={i} className={cx(i < n && 'on')} />
      ))}
      {n < 0 && <b>{n}</b>}
    </span>
  )
}
