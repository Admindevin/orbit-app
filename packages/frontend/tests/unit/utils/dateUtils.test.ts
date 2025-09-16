import { formatRelativeTime } from '@/lib/utils'

describe('formatRelativeTime', () => {
  beforeEach(() => {
    // Mock current time to 2023-01-01T12:00:00Z
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2023-01-01T12:00:00Z'))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('formats "just now" for recent times', () => {
    const now = new Date('2023-01-01T11:59:30Z')
    expect(formatRelativeTime(now)).toBe('just now')
  })

  it('formats minutes correctly', () => {
    const fiveMinutesAgo = new Date('2023-01-01T11:55:00Z')
    expect(formatRelativeTime(fiveMinutesAgo)).toBe('5m ago')
    
    const thirtyMinutesAgo = new Date('2023-01-01T11:30:00Z')
    expect(formatRelativeTime(thirtyMinutesAgo)).toBe('30m ago')
  })

  it('formats hours correctly', () => {
    const oneHourAgo = new Date('2023-01-01T11:00:00Z')
    expect(formatRelativeTime(oneHourAgo)).toBe('1h ago')
    
    const fiveHoursAgo = new Date('2023-01-01T07:00:00Z')
    expect(formatRelativeTime(fiveHoursAgo)).toBe('5h ago')
  })

  it('formats days correctly', () => {
    const oneDayAgo = new Date('2022-12-31T12:00:00Z')
    expect(formatRelativeTime(oneDayAgo)).toBe('1d ago')
    
    const threeDaysAgo = new Date('2022-12-29T12:00:00Z')
    expect(formatRelativeTime(threeDaysAgo)).toBe('3d ago')
  })

  it('formats weeks correctly', () => {
    const oneWeekAgo = new Date('2022-12-25T12:00:00Z')
    expect(formatRelativeTime(oneWeekAgo)).toBe('1w ago')
    
    const twoWeeksAgo = new Date('2022-12-18T12:00:00Z')
    expect(formatRelativeTime(twoWeeksAgo)).toBe('2w ago')
  })

  it('formats dates beyond weeks correctly', () => {
    const oneMonthAgo = new Date('2022-12-01T12:00:00Z')
    expect(formatRelativeTime(oneMonthAgo)).toBe('Dec 1, 2022')
    
    const oneYearAgo = new Date('2022-01-01T12:00:00Z')
    expect(formatRelativeTime(oneYearAgo)).toBe('Jan 1, 2022')
  })

  it('handles future dates', () => {
    const futureDate = new Date('2023-01-02T12:00:00Z')
    expect(formatRelativeTime(futureDate)).toBe('in 1d')
  })

  it('handles edge cases', () => {
    expect(formatRelativeTime(new Date('invalid'))).toBe('Invalid Date')
  })
})