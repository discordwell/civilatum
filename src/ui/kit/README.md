# UI kit

`import { Button, Meter, … } from '../kit'` (the import also loads fonts, tokens and the reset). Live gallery: `?only=kit&fixture=busy`; the kit composed on the Stage: `?only=kit&kit=stage&fixture=busy`.

Every component takes `world?: 'gov' | 'dev' | 'game'` (work laptop, home laptop, player layer). Leave it out inside `GovWindow`, `DevPane`, `Panel` or `<WorldScope world>`: they set it for everything inside. `tone?` is `neutral | good | warn | bad | info | hype | alarm`, drawn in each world's palette. Use `alarm` only for things that cost job security within seconds. Buttons never take keyboard focus on click, so the player's next Space or Enter is still mashing. Key hints only draw the cap: register the key with `useViewKeys`. Colors and sizes are CSS variables in `theme/tokens.css` (`--work-*`, `--home-*`, `--game-*`, `--hud-h`).

| Component | Props |
|---|---|
| `Stage` | `children`. The 1440x900 board, scaled and letterboxed. `useStageScale()`, `fitStage(w, h)`, `STAGE_W/H`, `HUD_H`. Safe to nest. |
| `WorldScope` | `world`, `fill?`. Sets the world, font and text color inside; no box unless `fill`. |
| `GovWindow` | `title`, `icon?`, `controls?`, `onClose?`, `ring?: 'warn' \| 'alarm'`, `toolbar?`, `status?`, `bodyClassName?`. `ToolbarSep` splits toolbar groups. |
| `DevPane` | `header?`, `glow?: Tone`, `pulse?`, `focused?`, `onClick?`, `label?`, `bodyClassName?`. |
| `Panel` | `world?`, `title?`, `aside?`, `accent?: Tone`. Group box, card, or glass panel. |
| `Button` | `variant?: default \| primary \| danger \| warn \| good`, `size?: sm \| md \| lg`, `keyHint?`, `keyAt?`, `active?`, `block?`, plus any button attribute. Game `lg` is the leaning hero slab. |
| `HoldButton` | Button props, `onFire`, `rate?` (fires per second while held, default 8). For mouse-only typing. |
| `Choice` | `k?` (key, e.g. "1"), `label`, `detail?`, `selected?`, `mark?: 'right' \| 'wrong'`, `onClick`. Ping replies, decision options, pitches. |
| `Kbd` | `k` (a `KeyboardEvent.key` or name: "Enter" draws ↵), `size?: sm \| md \| lg`, `invert?`. |
| `Meter` | `value` 0..1, `tone?`, `size?`, `ghost?` + `ghostTone?` (striped preview), `marks?: {at, label?, side?, tone?}[]`, `fromRight?`, `striped?`, `label?`. |
| `SegmentedMeter` | `segments` (count or weights), `filled` (blocks full, fractional ok), `mode?: level \| stages`, `tone?`, `size?`. |
| `DeadlineBar` | `timeLeft`, `timeTotal`, `label?: true \| ReactNode`, `drain?`, `size?`. Calm, then amber, then red; striped when overdue. |
| `CountdownRing` | `timeLeft`, `timeTotal`, `size?` (px, default 38), `children?` replaces the time. Rings red in its last quarter. |
| `StatusPill` | `tone?`, `solid?`, `dot?`, `pulse?`, `tilt?`, `children`. |
| `Badge` | `children` (number hides at 0, or text like "LIVE"), `tone?` (default bad), `max?`, `showZero?`. |
| `TabBar` | `tabs: {id, label, count?, countTone?, keyHint?, disabled?}[]`, `value`, `onChange`, `aside?`. Controlled. |
| `Toast`, `ToastStack` | `Toast`: `tone`, `title?` (gov), `leaving?`, `onClose?`. `ToastStack`: `toasts={s.toasts}`, `side?`, `world?`, `max?`; fades each out at the end of its ttl. |
| `NumberPop` | `value`, `format?`, `formatDelta?`, `minDelta?` (default 1), `upIs?: good \| bad \| neutral \| gamble`, `at?: above \| below \| right`. Counts up, bumps, floats the signed change. |
| `Delta` | `value`, `format?` (gets the absolute value), `upIs?`, `suffix?`. "+12 rapport", "−$24", "±25". |
| helpers | `fmtTimer(sec)` "0:09", `signed(n, fmt)`, `deltaTone(n, upIs)`, `deadlineTone(left, total)`, `keyLabel(key)`, `cx(...)`, `useWorld()`. |

Text classes: `k-casual` (Recursive's agent voice), `k-mono` (terminal), `k-hype-num` (italic heavy Anybody numerals).
