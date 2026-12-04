import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AgeComparison } from './AgeComparison'

describe('displayed age comparison', () => {
  it('uses the difference of the two displayed ages', () => {
    const html = renderToStaticMarkup(<AgeComparison result={{ chronologicalAge: 58.64, biologicalAge: 48.36, difference: -10.28 }} />)
    expect(html).toContain('58,6')
    expect(html).toContain('48,4')
    expect(html).toContain('<strong>10,2 năm</strong>')
    expect(html).not.toContain('10,3')
  })
  it('calls equal displayed ages nearly equal', () => {
    const html = renderToStaticMarkup(<AgeComparison result={{ chronologicalAge: 50.01, biologicalAge: 50.04, difference: 0.03 }} />)
    expect(html).toContain('gần bằng tuổi theo năm sinh.')
    expect(html).not.toContain('Đây là ước tính')
  })
  it('adds calm guidance only for a higher displayed biological age', () => {
    const html = renderToStaticMarkup(<AgeComparison result={{ chronologicalAge: 50, biologicalAge: 53.1, difference: 3.1 }} />)
    expect(html).toContain('Đây là ước tính tại thời điểm lấy mẫu. Anh/Chị có thể trao đổi với bác sĩ về chế độ ăn uống, vận động và giấc ngủ phù hợp.')
  })
})
