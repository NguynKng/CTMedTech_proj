import { useCountUp } from '@/hooks/useCountUp'
import { formatCount } from '@/lib/format'

export function AnimatedNumber({ value, format = formatCount, decimals = 0 }: { value: number; format?: (value: number) => string; decimals?: number }) {
  const animated = useCountUp(value, { decimals })
  const final = format(value)
  return <><span aria-hidden="true" className="animated-number tabular-nums" style={{ minWidth: `${final.length}ch` }}>{format(animated)}</span><span className="sr-only">{final}</span><span className="print-number" aria-hidden="true">{final}</span></>
}
