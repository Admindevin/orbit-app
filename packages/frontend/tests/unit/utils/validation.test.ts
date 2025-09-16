import { isValidEmail, isValidUrl, truncate } from '@/lib/utils'

describe('Validation Utilities', () => {
  describe('isValidEmail', () => {
    it('validates correct email formats', () => {
      expect(isValidEmail('test@example.com')).toBe(true)
      expect(isValidEmail('user.name@example.com')).toBe(true)
      expect(isValidEmail('user+tag@example.com')).toBe(true)
      expect(isValidEmail('user@sub.domain.com')).toBe(true)
    })

    it('rejects invalid email formats', () => {
      expect(isValidEmail('invalid')).toBe(false)
      expect(isValidEmail('invalid@')).toBe(false)
      expect(isValidEmail('@example.com')).toBe(false)
      expect(isValidEmail('invalid@example')).toBe(false)
      expect(isValidEmail('invalid@.com')).toBe(false)
      expect(isValidEmail('')).toBe(false)
    })

    it('handles edge cases', () => {
      expect(isValidEmail(null as any)).toBe(false)
      expect(isValidEmail(undefined as any)).toBe(false)
      expect(isValidEmail(123 as any)).toBe(false)
    })
  })

  describe('isValidUrl', () => {
    it('validates correct URL formats', () => {
      expect(isValidUrl('https://example.com')).toBe(true)
      expect(isValidUrl('http://example.com')).toBe(true)
      expect(isValidUrl('https://www.example.com/path')).toBe(true)
      expect(isValidUrl('https://example.com:8080/path?query=value')).toBe(true)
      expect(isValidUrl('https://sub.domain.example.com')).toBe(true)
    })

    it('rejects invalid URL formats', () => {
      expect(isValidUrl('invalid')).toBe(false)
      expect(isValidUrl('example.com')).toBe(false)
      expect(isValidUrl('ftp://example.com')).toBe(false) // FTP not supported
      expect(isValidUrl('')).toBe(false)
    })

    it('handles edge cases', () => {
      expect(isValidUrl(null as any)).toBe(false)
      expect(isValidUrl(undefined as any)).toBe(false)
      expect(isValidUrl(123 as any)).toBe(false)
    })
  })

  describe('truncate', () => {
    it('truncates long text correctly', () => {
      const longText = 'This is a very long text that needs to be truncated'
      expect(truncate(longText, 20)).toBe('This is a very long...')
      expect(truncate(longText, 10)).toBe('This is a...')
    })

    it('does not truncate short text', () => {
      const shortText = 'Short text'
      expect(truncate(shortText, 20)).toBe('Short text')
      expect(truncate(shortText, 10)).toBe('Short text')
    })

    it('handles edge cases', () => {
      expect(truncate('', 10)).toBe('')
      expect(truncate(null as any, 10)).toBe('')
      expect(truncate(undefined as any, 10)).toBe('')
    })

    it('uses custom ellipsis', () => {
      const longText = 'This is a very long text'
      expect(truncate(longText, 10, '***')).toBe('This is a***')
    })
  })
})