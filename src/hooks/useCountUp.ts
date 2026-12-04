import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export function useCountUp(target: number, { duration = 700, decimals = 0 } = {}) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [value, setValue] = useState(reduced ? target : 0)
  const current = useRef(value)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const start = performance.now()
    const from = current.current
    const snap = () => { cancelAnimationFrame(frame); current.current = target; setValue(target) }
    const beforePrint = () => flushSync(snap)
    const preference = () => { if (media.matches) snap() }
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration)
      current.current = progress === 1 ? target : Number((from + (target - from) * (1 - (1 - progress) ** 3)).toFixed(decimals))
      setValue(current.current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    if (media.matches || duration <= 0) snap()
    else frame = requestAnimationFrame(tick)
    window.addEventListener('beforeprint', beforePrint)
    media.addEventListener('change', preference)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('beforeprint', beforePrint); media.removeEventListener('change', preference) }
  }, [target, duration, decimals])
  return reduced ? target : value
}
