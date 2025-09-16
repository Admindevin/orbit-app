export class DateUtil {
  /**
   * Get current timestamp
   */
  static now(): Date {
    return new Date();
  }

  /**
   * Get current timestamp in milliseconds
   */
  static nowMillis(): number {
    return Date.now();
  }

  /**
   * Get current timestamp in seconds
   */
  static nowSeconds(): number {
    return Math.floor(Date.now() / 1000);
  }

  /**
   * Format date to string
   */
  static format(
    date: Date,
    format: string = 'YYYY-MM-DD HH:mm:ss',
    timezone: string = 'UTC'
  ): string {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const parts = formatter.formatToParts(date);
    const partMap: Record<string, string> = {};

    parts.forEach(part => {
      partMap[part.type] = part.value;
    });

    return format
      .replace('YYYY', partMap.year)
      .replace('MM', partMap.month)
      .replace('DD', partMap.day)
      .replace('HH', partMap.hour)
      .replace('mm', partMap.minute)
      .replace('ss', partMap.second);
  }

  /**
   * Parse date from string
   */
  static parse(dateString: string): Date | null {
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
  }

  /**
   * Add time to date
   */
  static add(
    date: Date,
    amount: number,
    unit: 'milliseconds' | 'seconds' | 'minutes' | 'hours' | 'days' | 'months' | 'years'
  ): Date {
    const result = new Date(date);

    switch (unit) {
      case 'milliseconds':
        result.setMilliseconds(result.getMilliseconds() + amount);
        break;
      case 'seconds':
        result.setSeconds(result.getSeconds() + amount);
        break;
      case 'minutes':
        result.setMinutes(result.getMinutes() + amount);
        break;
      case 'hours':
        result.setHours(result.getHours() + amount);
        break;
      case 'days':
        result.setDate(result.getDate() + amount);
        break;
      case 'months':
        result.setMonth(result.getMonth() + amount);
        break;
      case 'years':
        result.setFullYear(result.getFullYear() + amount);
        break;
    }

    return result;
  }

  /**
   * Subtract time from date
   */
  static subtract(
    date: Date,
    amount: number,
    unit: 'milliseconds' | 'seconds' | 'minutes' | 'hours' | 'days' | 'months' | 'years'
  ): Date {
    return this.add(date, -amount, unit);
  }

  /**
   * Get difference between two dates
   */
  static diff(
    date1: Date,
    date2: Date,
    unit: 'milliseconds' | 'seconds' | 'minutes' | 'hours' | 'days'
  ): number {
    const diffMs = date1.getTime() - date2.getTime();

    switch (unit) {
      case 'milliseconds':
        return diffMs;
      case 'seconds':
        return Math.floor(diffMs / 1000);
      case 'minutes':
        return Math.floor(diffMs / (1000 * 60));
      case 'hours':
        return Math.floor(diffMs / (1000 * 60 * 60));
      case 'days':
        return Math.floor(diffMs / (1000 * 60 * 60 * 24));
      default:
        return diffMs;
    }
  }

  /**
   * Check if date is in the past
   */
  static isPast(date: Date): boolean {
    return date.getTime() < Date.now();
  }

  /**
   * Check if date is in the future
   */
  static isFuture(date: Date): boolean {
    return date.getTime() > Date.now();
  }

  /**
   * Check if date is today
   */
  static isToday(date: Date): boolean {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  }

  /**
   * Check if date is weekend
   */
  static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6;
  }

  /**
   * Get start of day
   */
  static startOfDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  /**
   * Get end of day
   */
  static endOfDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(23, 59, 59, 999);
    return result;
  }

  /**
   * Get start of week
   */
  static startOfWeek(date: Date, firstDayOfWeek: number = 0): Date {
    const result = new Date(date);
    const day = result.getDay();
    const diff = (day < firstDayOfWeek ? 7 : 0) + day - firstDayOfWeek;
    result.setDate(result.getDate() - diff);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  /**
   * Get end of week
   */
  static endOfWeek(date: Date, firstDayOfWeek: number = 0): Date {
    const result = this.startOfWeek(date, firstDayOfWeek);
    result.setDate(result.getDate() + 6);
    result.setHours(23, 59, 59, 999);
    return result;
  }

  /**
   * Get start of month
   */
  static startOfMonth(date: Date): Date {
    const result = new Date(date);
    result.setDate(1);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  /**
   * Get end of month
   */
  static endOfMonth(date: Date): Date {
    const result = new Date(date);
    result.setMonth(result.getMonth() + 1);
    result.setDate(0);
    result.setHours(23, 59, 59, 999);
    return result;
  }

  /**
   * Convert date to ISO string
   */
  static toISO(date: Date): string {
    return date.toISOString();
  }

  /**
   * Convert date to UTC string
   */
  static toUTC(date: Date): string {
    return date.toUTCString();
  }

  /**
   * Convert date to local string
   */
  static toLocal(date: Date): string {
    return date.toLocaleString();
  }

  /**
   * Get timezone offset in minutes
   */
  static getTimezoneOffset(date: Date): number {
    return date.getTimezoneOffset();
  }

  /**
   * Convert to different timezone
   */
  static toTimezone(date: Date, timezone: string): Date {
    const options: Intl.DateTimeFormatOptions = {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric'
    };

    const formatter = new Intl.DateTimeFormat('en-US', options);
    const parts = formatter.formatToParts(date);
    const partMap: Record<string, string> = {};

    parts.forEach(part => {
      partMap[part.type] = part.value;
    });

    return new Date(
      parseInt(partMap.year),
      parseInt(partMap.month) - 1,
      parseInt(partMap.day),
      parseInt(partMap.hour),
      parseInt(partMap.minute),
      parseInt(partMap.second)
    );
  }

  /**
   * Get human readable difference
   */
  static humanizeDiff(date1: Date, date2: Date): string {
    const diffMs = Math.abs(date1.getTime() - date2.getTime());
    const seconds = Math.floor(diffMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} day${days !== 1 ? 's' : ''}`;
    } else if (hours > 0) {
      return `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else if (minutes > 0) {
      return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else {
      return `${seconds} second${seconds !== 1 ? 's' : ''}`;
    }
  }

  /**
   * Get age from birth date
   */
  static getAge(birthDate: Date): number {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age;
  }

  /**
   * Check if year is leap year
   */
  static isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  /**
   * Get days in month
   */
  static daysInMonth(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate();
  }

  /**
   * Get week number
   */
  static getWeekNumber(date: Date): number {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  }

  /**
   * Get business days between two dates
   */
  static getBusinessDays(startDate: Date, endDate: Date): number {
    let count = 0;
    const current = new Date(startDate);
    
    while (current <= endDate) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }
    
    return count;
  }
}

// Default export for convenience
export default DateUtil;