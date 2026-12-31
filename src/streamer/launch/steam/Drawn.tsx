/** Drawn below. */
export function Drawn({ t }: { t: number }) {
  return <div data-drawn={t.toFixed(0)}/>
}
