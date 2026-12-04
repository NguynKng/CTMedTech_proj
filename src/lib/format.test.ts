import { describe, expect, it } from 'vitest'
import { round1 } from './format'

describe('round1', () => {
  it.each([[1.25, 1.3], [-1.25, -1.3], [64.35, 64.4], [-64.35, -64.4], [1.005, 1], [0.15, 0.2], [-0.15, -0.2], [0, 0], [-0.01, 0], [58.64, 58.6], [48.36, 48.4]])('rounds %s to %s', (value, expected) => {
    expect(round1(value)).toBe(expected)
  })
  it('subtracts the displayed ages rather than rounding the stored difference', () => {
    expect(round1(round1(48.36) - round1(58.64))).toBe(-10.2)
    expect(round1(48.36 - 58.64)).toBe(-10.3)
  })
})
