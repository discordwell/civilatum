// The Roblox window's game: hands each build to the view of what it runs on, the open world's engine or its old one.
import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/archivo/standard-italic.css'
import '@fontsource-variable/martian-mono/standard.css'
import { forwardRef } from 'react'
import { DriveView } from './DriveView'
import { ENGINE, buildOfTier, isMouse } from './ladder'
import { MouseView } from './MouseView'
import type { BuildViewHandle, BuildViewProps } from './usePlaytest'
import { WorldGameView } from './WorldGameView'
import './BuildView.css'

export type { BuildViewHandle, BuildViewProps }

export const BuildView = forwardRef<BuildViewHandle, BuildViewProps>(function BuildView(props, ref) {
  const cfg = buildOfTier(props.input.tier)
  if (ENGINE[cfg.id] === 'world') return <WorldGameView key={cfg.id} ref={ref} cfg={cfg} {...props} />
  return isMouse(cfg) ? <MouseView key={cfg.id} ref={ref} cfg={cfg} {...props} /> : <DriveView key={cfg.id} ref={ref} cfg={cfg} {...props} />
})
