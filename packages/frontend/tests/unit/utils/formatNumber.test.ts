import { formatNumber } from '@/lib/utils'

describe('formatNumber', () => {
  it('formats numbers less than 1000 correctly', () => {
    expect(formatNumber(0)).toBe('0')
    expect(formatNumber(1)).toBe('1')
    expect(formatNumber(999)).toBe('999')
  })

  it('formats numbers in thousands correctly', () => {
    expect(formatNumber(1000)).toBe('1.0K')
    expect(formatNumber(1500)).toBe('1.5K')
    expect(formatNumber(9999)).toBe('10.0K')
    expect(formatNumber(10500)).toBe('10.5K')
  })

  it('formats numbers in millions correctly', () => {
    expect(formatNumber(1000000)).toBe('1.0M')
    expect(formatNumber(1500000)).toBe('1.5M')
    expect(formatNumber(9999999)).toBe('10.0M')
    expect(formatNumber(10500000)).toBe('10.5M')
  })

  it('formats numbers in billions correctly', () => {
    expect(formatNumber(1000000000)).toBe('1.0B')
    expect(formatNumber(1500000000)).toBe('1.5B')
    expect(formatNumber(9999999999)).toBe('10.0B')
  })

  it('handles decimal precision correctly', () => {
    expect(formatNumber(1234)).toBe('1.2K')
    expect(formatNumber(12345)).toBe('12.3K')
    expect(formatNumber(1234567)).toBe('1.2M')
  })

  it('handles negative numbers correctly', () => {
    expect(formatNumber(-1000)).toBe('-1.0K')
    expect(formatNumber(-1500000)).toBe('-1.5M')
  })

  it('handles edge cases', () => {
    expect(formatNumber(NaN)).toBe('NaN')
    expect(formatNumber(Infinity)).toBe('Infinity')
    expect(formatNumber(-Infinity)).toBe('-Infinity')
  })
})