import type { FC } from 'react'

/** The bar of the window called Trash. */
export const Bar: FC<{ says?: string | null; close?(): void }> = ({ says, close }) => <header><b>Trash</b>{says && <span>{says}</span>}
  <button type="button" aria-label="Close" tabIndex={-1} onClick={close}><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button></header>
