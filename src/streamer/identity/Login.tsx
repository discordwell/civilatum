// The login, before anything else of a run until it has a channel (user, 2026-12-21: "I'd like
// you to choose your channel name at the beginning (you are shown a login screen for Streamr.tv which looks remarkably
// like Twitch :)"). A made-up site's page: its nav, then the login card over it. The mark and every word are ours.
// The channel name field has the keys from the start with the last name used in it, selected, so Enter keeps it and
// typing replaces it: "it should simply suggest the last name you used on a new run" (user, 2026-12-21). An empty field
// is DEFAULT_CHANNEL. Nothing about a password is drawn: "No password" (user, 2026-12-21).
import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { cleanName } from '../../../nickname-server/rules.mjs'
import { LOGIN_TEXT, SITE_NAME } from '../content/login'
import { Channels } from './Channels'
import { DEFAULT_CHANNEL } from './channel'
import { logIn, suggestedName } from './record'
import './login.css'

const site = (t: string): string => t.replace('{site}', SITE_NAME)

/** The site's name as its wordmark draws it: the name, then its domain in the site's colour. */
export function Wordmark() {
  const dot = SITE_NAME.lastIndexOf('.')
  return (
    <span className="lg-wordmark">
      {dot > 0 ? SITE_NAME.slice(0, dot) : SITE_NAME}
      {dot > 0 && <em>{SITE_NAME.slice(dot)}</em>}
    </span>
  )
}

/** The site's own mark: a chat bubble on air, two signal arcs round a dot. Drawn for this game. */
export function Mark({ size }: { size: number }) {
  return (
    <svg className="lg-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M5 4h22a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H15l-6 5v-5H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z"
        fill="currentColor" />
      <circle cx="16" cy="14" r="2.6" fill="#fff" />
      <path d="M11.2 9.6a6.6 6.6 0 0 0 0 8.8M20.8 9.6a6.6 6.6 0 0 1 0 8.8" stroke="#fff" strokeWidth="2" fill="none"
        strokeLinecap="round" />
    </svg>
  )
}

/** The game's title sits over the site's login, like a sticker. */
function GameTitle() {
  const [first, second] = LOGIN_TEXT.title.toUpperCase().split(' ')
  return (
    <svg className="lg-title" viewBox="0 0 440 188" role="img" aria-label={LOGIN_TEXT.title}>
      <defs>
        <linearGradient id="lg-ink" x2="0" y2="1">
          <stop stopColor="#eee1ff" />
          <stop offset=".48" stopColor="#ceacff" />
          <stop offset="1" stopColor="#a067ff" />
        </linearGradient>
        <g id="lg-letters" transform="skewX(-10)">
          <text x="26" y="84" fontSize="85" textLength="403" lengthAdjust="spacingAndGlyphs">{first}</text>
          <text x="134" y="158" fontSize="99" textLength="265" lengthAdjust="spacingAndGlyphs"
            fill="url(#lg-ink)">{second}</text>
        </g>
      </defs>
      <g strokeLinejoin="round" fill="#fff" paintOrder="stroke">
        <use href="#lg-letters" y="10" stroke="#1a0b32" strokeWidth="22" />
        <use href="#lg-letters" y="8" stroke="#7841d0" strokeWidth="14" />
        <use href="#lg-letters" stroke="#211136" strokeWidth="13" />
        <g transform="translate(61 125) rotate(-12)" stroke="#201334" strokeWidth="6">
          <path d="M-38-10Q-35-28-16-23L0-20L16-23Q35-28 38-10L45 18Q47 40 29 33L13 19H-13L-29 33Q-47 40-45 18Z"
            fill="#a883fa" />
          <path d="M-36-12Q-32-27-16-23L0-20L16-23Q33-26 36-12L43 14Q46 31 31 25L15 12H-15L-31 25Q-46 31-43 14Z"
            fill="#fcf9ff" />
          <path d="M-21-9v20M-31 1h20" strokeWidth="8" strokeLinecap="round" />
          <circle cx="27" cy="-4" r="6" fill="#ffd85f" />
          <circle cx="15" cy="6" r="6" fill="#42e6ce" />
        </g>
        <path d="M391 111l21-12 5 10-23 9zM391 126l31 3-2 12-30-7zM388 142l17 12-7 8-15-15z"
          stroke="#241637" strokeWidth="8" fill="#ffdc64" />
      </g>
    </svg>
  )
}

function Navigation({ signUp }: { signUp: () => void }) {
  return (
    <nav className="lg-nav" aria-hidden>
      <Mark size={32} />
      <Wordmark />
      <span className="lg-nav-link">Following</span>
      <span className="lg-nav-link selected">Browse</span>
      <span className="lg-nav-more">···</span>
      <span className="lg-nav-search">
        Search
        <svg width="34" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" fill="none">
          <circle cx="10" cy="10" r="7" />
          <path d="M15 15l6 6" />
        </svg>
      </span>
      <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M2 6l6 5 4-8 4 8 6-5-3 13H5Z" strokeLinejoin="round" />
      </svg>
      <span className="lg-nav-btn">{LOGIN_TEXT.logIn}</span>
      <button type="button" tabIndex={-1} className="lg-nav-btn strong" onClick={signUp}>
        {LOGIN_TEXT.signUp}
      </button>
      <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-3a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v3" />
      </svg>
    </nav>
  )
}

/**
 * Log in on the keypress. React now owns setup and has unmounted the login. Keep the inert
 * outgoing picture just long enough to fade behind it. Scale the real preview uniformly and
 * open up its sides as it moves from a portrait thumbnail to the full camera width.
 */
function enter(login: HTMLElement, name: string): void {
  const start = document.timeline.currentTime
  const studio = login.querySelector<SVGSVGElement>('.lg-studio')!
  const from = studio.getBoundingClientRect()
  const scale = login.getBoundingClientRect().width / login.offsetWidth
  flushSync(() => logIn(name))
  const setup = document.querySelector<HTMLElement>('[data-setup]')
  const camera = setup?.querySelector<HTMLElement>('.su-stage')
  if (!setup || !camera) return // A logout can lead straight back to a run in progress.

  const to = camera.getBoundingClientRect()
  const zoom = Math.max(from.width / to.width, from.height / to.height)
  const dx = (from.left - to.left + (from.width - to.width * zoom) / 2) / scale
  const dy = (from.top - to.top + (from.height - to.height * zoom) / 2) / scale
  const side = (to.width - from.width / zoom) / (2 * scale)
  const top = (to.height - from.height / zoom) / (2 * scale)

  login.inert = true
  login.removeAttribute('data-login')
  setup.before(login)
  camera.append(studio)
  setup.classList.add('lg-arriving')
  const move = setup.animate([
    {
      transform: `translate(${dx}px, ${dy}px) scale(${zoom})`,
      clipPath: `inset(${top}px ${side}px 0px round 18px)`,
    },
    { transform: 'none', clipPath: 'inset(0px 0px 0px round 12px)' },
  ], { duration: 320, easing: 'cubic-bezier(.33, 0, .14, 1)' })
  // Start on the keypress, even if mounting the desk or compositing its first frame took time.
  if (start !== null) {
    move.startTime = start
    for (const layer of [login, setup]) {
      for (const animation of layer.getAnimations({ subtree: true })) {
        if (animation instanceof CSSAnimation && animation.animationName === 'lg-out') animation.startTime = start
      }
    }
  }
  move.onfinish = move.oncancel = () => {
    studio.remove()
    login.remove()
    setup.classList.remove('lg-arriving')
  }
}

export function Login() {
  const [value, setValue] = useState(suggestedName)
  const [remind, setRemind] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const field = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    field.current?.focus()
    field.current?.select()
  }, [])
  const checked = cleanName(value)
  const why = 'why' in checked ? checked.why : null

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const nudge = (): void => {
    field.current?.focus()
    if (reduced()) return
    form.current?.animate([0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 300)
  }

  const signUp = (): void => {
    setRemind(true)
    nudge()
  }

  const submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    setRemind(false)
    if (why) return nudge()
    if (reduced()) logIn(value)
    else enter(e.currentTarget.closest<HTMLElement>('[data-login]')!, value)
  }

  return (
    <div className="sm-screen lg-root" data-login>
      <Navigation signUp={signUp} />
      <Channels typed={value} name={'name' in checked ? checked.name : ''} />
      <div className="lg-center">
        <GameTitle />
        <form ref={form} className="lg-card" onSubmit={submit} aria-labelledby="lg-heading"
          autoComplete="off" noValidate>
          <h1 id="lg-heading">
            <Mark size={36} />
            {site(LOGIN_TEXT.heading)}
          </h1>
          <div className="lg-tabs" role="presentation">
            <span className="lg-tab on">{LOGIN_TEXT.logIn}</span>
            <button className="lg-tab" type="button" onClick={signUp}>
              {LOGIN_TEXT.signUp}
            </button>
          </div>
          <label className="lg-label" htmlFor="lg-channel">
            {LOGIN_TEXT.field}
          </label>
          <input
            id="lg-channel"
            ref={field}
            className={`lg-input${why ? ' bad' : ''}`}
            type="text"
            name="channel"
            value={value}
            placeholder={DEFAULT_CHANNEL}
            maxLength={200}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            data-1p-ignore=""
            data-lpignore="true"
            aria-invalid={why !== null}
            aria-describedby="lg-why"
            onChange={(e) => {
              setRemind(false)
              setValue(e.target.value)
            }}
          />
          <p id="lg-why" className={`lg-why${remind ? ' tip' : ''}`} aria-live="polite">
            {remind ? LOGIN_TEXT.signUpTip : why}
          </p>
          <button type="submit" className="lg-submit">
            {LOGIN_TEXT.button}
            <kbd>↵</kbd>
          </button>
          <p className="lg-privacy">{LOGIN_TEXT.privacy}</p>
        </form>
      </div>
    </div>
  )
}
