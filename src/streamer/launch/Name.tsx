import { useLayoutEffect, useRef } from 'react'

// Keep a short handle at the surrounding type size. Fit the whole handle, including wide emoji, in a single line.
export function Name({ name }: { name: string }) {
  const box = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const host = box.current!
    const text = host.firstElementChild as HTMLElement
    function fit() {
      text.style.fontSize = ''
      const k = host.clientWidth / text.offsetWidth
      if (k < 1) text.style.fontSize = `${k * .98}em`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [name])
  return <span ref={box} style={{ display: 'block', minWidth: 0, whiteSpace: 'nowrap' }}>
    <bdi style={{ display: 'inline-block' }}>{name}</bdi>
  </span>
}
