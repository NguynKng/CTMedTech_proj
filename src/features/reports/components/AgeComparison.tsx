import { formatAge, round1 } from '@/lib/format'
import type { AgeResult } from '@/types/lab'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'

export function AgeComparison({ result, animate = false }: { result: AgeResult; animate?: boolean }) {
  const { chronologicalAge, biologicalAge } = result
  const shownChrono = round1(chronologicalAge)
  const shownBio = round1(biologicalAge)
  const shownDiff = round1(shownBio - shownChrono)
  const low = Math.floor((Math.min(chronologicalAge, biologicalAge) - 8) / 10) * 10
  const high = Math.max(low + 40, Math.ceil((Math.max(chronologicalAge, biologicalAge) + 8) / 10) * 10)
  const position = (age: number) => `${(age - low) / (high - low) * 100}%`
  const ticks = Array.from({ length: 5 }, (_, index) => low + (high - low) / 4 * index)
  const nearlyEqual = shownDiff === 0
  const biologicalLeft = biologicalAge <= chronologicalAge

  return <section className="age-comparison" aria-label="So sánh tuổi theo năm sinh và tuổi sinh học">
    <div className="age-values">
      <div><h2>Tuổi theo năm sinh:</h2><p>{animate ? <AnimatedNumber value={shownChrono} format={formatAge} decimals={1} /> : formatAge(shownChrono)}</p></div>
      <div><h2>Tuổi sinh học ước tính:</h2><p>{animate ? <AnimatedNumber value={shownBio} format={formatAge} decimals={1} /> : formatAge(shownBio)}</p></div>
    </div>
    <div className="age-scale" role="img" aria-label={`Tuổi theo năm sinh ${formatAge(chronologicalAge)}; tuổi sinh học ước tính ${formatAge(biologicalAge)}.`}>
      <div className="age-axis" />
      <div className="age-range" style={{ left: position(Math.min(chronologicalAge, biologicalAge)), width: `${Math.abs(shownDiff) / (high - low) * 100}%` }} />
      {ticks.map(tick => <div className="age-tick" key={tick} style={{ left: position(tick) }}><span />{Math.round(tick)}</div>)}
      <div className="age-marker marker-biological" style={{ left: position(biologicalAge) }}><span className={`marker-label ${biologicalLeft ? 'label-left' : 'label-right'}`}>{formatAge(biologicalAge)}</span><span className="marker-dot" /></div>
      <div className="age-marker marker-chronological" style={{ left: position(chronologicalAge) }}><span className={`marker-label ${biologicalLeft ? 'label-right' : 'label-left'}`}>{formatAge(chronologicalAge)}</span><span className="marker-dot" /></div>
    </div>
    <p className="age-insight">{nearlyEqual ? 'Tuổi sinh học ước tính của Anh/Chị gần bằng tuổi theo năm sinh.' : <>Tuổi sinh học ước tính của Anh/Chị {shownDiff < 0 ? 'thấp' : 'cao'} hơn khoảng <strong>{formatAge(Math.abs(shownDiff))} năm</strong> so với tuổi theo năm sinh.</>}{shownDiff > 0 && ' Đây là ước tính tại thời điểm lấy mẫu. Anh/Chị có thể trao đổi với bác sĩ về chế độ ăn uống, vận động và giấc ngủ phù hợp.'}</p>
  </section>
}
