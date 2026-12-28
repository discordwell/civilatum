// The Roblox window's game: hands each build to the view of the game it is, a car prototype or the mouse on its cheese.
import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/archivo/standard-italic.css'
import '@fontsource-variable/martian-mono/standard.css'
import { forwardRef } from 'react'
import { DriveView } from './DriveView'
import { buildOfTier, isMouse } from './ladder'
import { MouseView } from './MouseView'
import type { BuildViewHandle, BuildViewProps } from './usePlaytest'
import './BuildView.css'

export type { BuildViewHandle, BuildViewProps }

export const BuildView = forwardRef<BuildViewHandle, BuildViewProps>(function BuildView(props, ref) {
  const cfg = buildOfTier(props.input.tier)
  return isMouse(cfg) ? <MouseView key={cfg.id} ref={ref} cfg={cfg} {...props} /> : <DriveView key={cfg.id} ref={ref} cfg={cfg} {...props} />
})
