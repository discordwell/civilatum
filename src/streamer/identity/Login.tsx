// The login, before anything else of the game until this browser has chosen a channel (user, 2026-12-21: "I'd like
// you to choose your channel name at the beginning (you are shown a login screen for Streamr.tv which looks remarkably
// like Twitch :)"). A made-up site's page: its nav, then the login card over it. The mark and every word are ours.
// The channel name field has the keys from the start; Enter or the button logs in, and an empty field is xQc. No
// password is taken: its row is dots drawn in a box, no input, so no password manager fills it and nothing reads it.
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { cleanName } from '../../../nickname-server/rules.mjs'
import { LOGIN_TEXT, SITE_NAME } from '../content/login'
import { DEFAULT_CHANNEL } from './channel'
import { logIn } from './record'
import './login.css'

const site = (t: string): string => t.replace('{site}', SITE_NAME)

/** The site's name as its wordmark draws it: the name, then its domain in the site's colour. */
function Wordmark() {
  const dot = SITE_NAME.lastIndexOf('.')
  return (
    <span className="lg-wordmark">
      {dot > 0 ? SITE_NAME.slice(0, dot) : SITE_NAME}
      {dot > 0 && <em>{SITE_NAME.slice(dot)}</em>}
    </span>
  )
}

/** The site's own mark: a chat bubble on air, two signal arcs round a dot. Drawn for this game. */
function Mark({ size }: { size: number }) {
  return (
    <svg className="lg-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M5 4h22a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H15l-6 5v-5H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" fill="currentColor" />
      <circle cx="16" cy="14" r="2.6" fill="#fff" />
      <path d="M11.2 9.6a6.6 6.6 0 0 0 0 8.8M20.8 9.6a6.6 6.6 0 0 1 0 8.8" stroke="#fff" strokeWidth="2" fill="none"
        strokeLinecap="round" />
    </svg>
  )
}

/** The site behind the card: its nav bar and an empty, dimmed page. Nothing here takes a click or a key. */
function Backdrop() {
  return (
    <div className="lg-site" aria-hidden>
      <nav className="lg-nav">
        <Mark size={30} />
        <Wordmark />
        <span className="lg-nav-link">Following</span>
        <span className="lg-nav-link">Browse</span>
        <span className="lg-nav-search">Search</span>
        <span className="lg-nav-btn">{LOGIN_TEXT.logIn}</span>
        <span className="lg-nav-btn strong">{LOGIN_TEXT.signUp}</span>
      </nav>
      <div className="lg-page">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="lg-tile" />
        ))}
      </div>
    </div>
  )
}

export function Login() {
  const [value, setValue] = useState('')
  const [shaking, setShaking] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => field.current?.focus(), [])
  const checked = cleanName(value)
  const why = 'why' in checked ? checked.why : null

  const submit = (e: FormEvent): void => {
    e.preventDefault()
    const r = logIn(value)
    if ('why' in r) setShaking(true)
  }

  return (
    <div className="sm-screen lg-root" data-login>
      <Backdrop />
      <div className="lg-veil" />
      <form className="lg-card" onSubmit={submit} aria-labelledby="lg-heading" autoComplete="off" noValidate>
        <div className="lg-brand">
          <Mark size={44} />
        </div>
        <h1 id="lg-heading">{site(LOGIN_TEXT.heading)}</h1>
        <div className="lg-tabs" role="presentation">
          <span className="lg-tab on">{LOGIN_TEXT.logIn}</span>
          <span className="lg-tab" title={LOGIN_TEXT.signUpTip}>
            {LOGIN_TEXT.signUp}
          </span>
        </div>
        <label className="lg-label" htmlFor="lg-channel">
          {LOGIN_TEXT.field}
        </label>
        <input
          id="lg-channel"
          ref={field}
          className={`lg-input${why ? ' bad' : ''}${shaking ? ' shake' : ''}`}
          onAnimationEnd={() => setShaking(false)}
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
          onChange={(e) => setValue(e.target.value)}
        />
        <p id="lg-why" className="lg-why" aria-live="polite">
          {why ?? ''}
        </p>
        <span className="lg-label dim" aria-hidden>
          {LOGIN_TEXT.password}
        </span>
        <div className="lg-password" aria-hidden>
          <span className="dots">••••••••••</span>
          <span className="note">{LOGIN_TEXT.passwordNote}</span>
        </div>
        <button type="submit" className="lg-submit">
          {LOGIN_TEXT.button}
          <kbd>↵</kbd>
        </button>
        <p className="lg-hint">{LOGIN_TEXT.enter.replace('{default}', DEFAULT_CHANNEL)}</p>
        <p className="lg-privacy">{LOGIN_TEXT.privacy}</p>
      </form>
    </div>
  )
}
