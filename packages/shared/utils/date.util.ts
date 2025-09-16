import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import duration from 'dayjs/plugin/duration';
import advancedFormat from 'dayjs/plugin/advancedFormat';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import isBetween from 'dayjs/plugin/isBetween';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import isoWeek from 'dayjs/plugin/isoWeek';
import customParseFormat from 'dayjs/plugin/customParseFormat';

// Extend dayjs with plugins
dayjs.extend(relativeTime);
dayjs.extend(timezone);
dayjs.extend(utc);
dayjs.extend(duration);
dayjs.extend(advancedFormat);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(isBetween);
dayjs.extend(weekOfYear);
dayjs.extend(isoWeek);
dayjs.extend(customParseFormat);

export interface DateRange {
  start: Date;
  end: Date;
}

export interface BusinessHours {
  start: string; // HH:mm format
  end: string;   // HH:mm format
  timezone: string;
}

export class DateUtil {
  // Format date with extensive options
  static format(
    date: Date | string | number, 
    format: string = 'YYYY-MM-DD HH:mm:ss',
    timezone?: string
  ): string {
    let d = dayjs(date);
    if (timezone) {
      d = d.tz(timezone);
    }
    return d.format(format);
  }

  // Format date for display (relative time)
  static fromNow(date: Date | string | number, withoutSuffix: boolean = false): string {
    return dayjs(date).fromNow(withoutSuffix);
  }

  // Format date to relative time with threshold
  static fromNowThreshold(
    date: Date | string | number, 
    threshold: { days?: number; hours?: number } = { days: 7 }
  ): string {
    const now = dayjs();
    const target = dayjs(date);
    const diffDays = now.diff(target, 'day');
    const diffHours = now.diff(target, 'hour');

    if (diffDays < (threshold.days || 7)) {
      return target.fromNow();
    } else {
      return target.format('YYYY-MM-DD');
    }
  }

  // Get current timestamp
  static now(): Date {
    return dayjs().toDate();
  }

  // Get current timestamp in milliseconds
  static nowMillis(): number {
    return dayjs().valueOf();
  }

  // Get current timestamp in seconds
  static nowSeconds(): number {
    return Math.floor(dayjs().valueOf() / 1000);
  }

  // Convert to UTC
  static toUTC(date: Date | string | number): Date {
    return dayjs(date).utc().toDate();
  }

  // Convert to specific timezone
  static toTimezone(date: Date | string | number, timezone: string): Date {
    return dayjs(date).tz(timezone).toDate();
  }

  // Get user's local timezone
  static getLocalTimezone(): string {
    return dayjs.tz.guess();
  }

  // Add time to date
  static add(
    date: Date | string | number, 
    value: number, 
    unit: dayjs.ManipulateType
  ): Date {
    return dayjs(date).add(value, unit).toDate();
  }

  // Subtract time from date
  static subtract(
    date: Date | string | number, 
    value: number, 
    unit: dayjs.ManipulateType
  ): Date {
    return dayjs(date).subtract(value, unit).toDate();
  }

  // Difference between two dates
  static diff(
    date1: Date | string | number, 
    date2: Date | string | number, 
    unit: dayjs.QUnitType | dayjs.OpUnitType,
    precise: boolean = false
  ): number {
    return dayjs(date1).diff(dayjs(date2), unit, precise);
  }

  // Check if date is valid
  static isValid(date: any): boolean {
    return dayjs(date).isValid();
  }

  // Check if date is before another date
  static isBefore(
    date: Date | string | number, 
    compareTo: Date | string | number
  ): boolean {
    return dayjs(date).isBefore(compareTo);
  }

  // Check if date is after another date
  static isAfter(
    date: Date | string | number, 
    compareTo: Date | string | number
  ): boolean {
    return dayjs(date).isAfter(compareTo);
  }

  // Check if date is same or before another date
  static isSameOrBefore(
    date: Date | string | number, 
    compareTo: Date | string | number,
    unit?: dayjs.OpUnitType
  ): boolean {
    return dayjs(date).isSameOrBefore(compareTo, unit);
  }

  // Check if date is same or after another date
  static isSameOrAfter(
    date: Date | string | number, 
    compareTo: Date | string | number,
    unit?: dayjs.OpUnitType
  ): boolean {
    return dayjs(date).isSameOrAfter(compareTo, unit);
  }

  // Check if date is between two dates
  static isBetween(
    date: Date | string | number, 
    start: Date | string | number, 
    end: Date | string | number,
    unit?: dayjs.OpUnitType,
    inclusivity?: '()' | '[)' | '(]' | '[]'
  ): boolean {
    return dayjs(date).isBetween(start, end, unit, inclusivity);
  }

  // Get start of time unit
  static startOf(
    date: Date | string | number, 
    unit: dayjs.OpUnitType
  ): Date {
    return dayjs(date).startOf(unit).toDate();
  }

  // Get end of time unit
  static endOf(
    date: Date | string | number, 
    unit: dayjs.OpUnitType
  ): Date {
    return dayjs(date).endOf(unit).toDate();
  }

  // Create duration from milliseconds
  static duration(milliseconds: number): dayjs.Duration {
    return dayjs.duration(milliseconds);
  }

  // Format duration
  static formatDuration(duration: dayjs.Duration, format: string = 'HH:mm:ss'): string {
    const days = Math.floor(duration.asDays());
    const hours = duration.hours();
    const minutes = duration.minutes();
    const seconds = duration.seconds();

    return format
      .replace('DD', days.toString().padStart(2, '0'))
      .replace('HH', hours.toString().padStart(2, '0'))
      .replace('mm', minutes.toString().padStart(2, '0'))
      .replace('ss', seconds.toString().padStart(2, '0'));
  }

  // Get business days between two dates
  static businessDaysBetween(
    start: Date | string | number, 
    end: Date | string | number,
    holidays: Date[] = []
  ): number {
    let count = 0;
    const startDate = dayjs(start);
    const endDate = dayjs(end);
    
    let current = startDate;
    
    while (current.isBefore(endDate) || current.isSame(endDate, 'day')) {
      const day = current.day();
      const isHoliday = holidays.some(holiday => 
        dayjs(holiday).isSame(current, 'day')
      );
      
      if (day !== 0 && day !== 6 && !isHoliday) { // Skip weekends and holidays
        count++;
      }
      
      current = current.add(1, 'day');
    }
    
    return count;
  }

  // Check if date is a weekend
  static isWeekend(date: Date | string | number): boolean {
    const day = dayjs(date).day();
    return day === 0 || day === 6;
  }

  // Check if date is a weekday
  static isWeekday(date: Date | string | number): boolean {
    return !this.isWeekend(date);
  }

  // Check if date is a holiday (US holidays by default)
  static isHoliday(date: Date | string | number, country: string = 'US'): boolean {
    const d = dayjs(date);
    const year = d.year();
    
    // US holidays
    if (country === 'US') {
      const holidays = [
        // Fixed dates
        `${year}-01-01`, // New Year's Day
        `${year}-07-04`, // Independence Day
        `${year}-12-25`, // Christmas Day
        `${year}-12-31`, // New Year's Eve
        
        // Variable dates (approximations)
        this.getNthWeekdayOfMonth(year, 1, 1, 3), // MLK Day (3rd Monday of January)
        this.getNthWeekdayOfMonth(year, 2, 1, 3), // Presidents Day (3rd Monday of February)
        this.getNthWeekdayOfMonth(year, 5, 1, -1), // Memorial Day (last Monday of May)
        this.getNthWeekdayOfMonth(year, 9, 1, 1), // Labor Day (1st Monday of September)
        this.getNthWeekdayOfMonth(year, 10, 1, 2), // Columbus Day (2nd Monday of October)
        this.getNthWeekdayOfMonth(year, 11, 4, 4), // Thanksgiving (4th Thursday of November)
      ];
      
      return holidays.some(holiday => dayjs(holiday).isSame(d, 'day'));
    }
    
    return false;
  }

  // Get nth weekday of month
  static getNthWeekdayOfMonth(
    year: number, 
    month: number, 
    weekday: number, // 0 = Sunday, 1 = Monday, etc.
    n: number // nth occurrence (negative for last)
  ): string {
    let date: dayjs.Dayjs;
    
    if (n > 0) {
      // First day of the month
      date = dayjs(`${year}-${month.toString().padStart(2, '0')}-01`);
      // Find first occurrence of the weekday
      while (date.day() !== weekday) {
        date = date.add(1, 'day');
      }
      // Add weeks to get to the nth occurrence
      date = date.add((n - 1) * 7, 'days');
    } else {
      // Last day of the month
      date = dayjs(`${year}-${month.toString().padStart(2, '0')}-01`)
        .endOf('month');
      // Find last occurrence of the weekday
      while (date.day() !== weekday) {
        date = date.subtract(1, 'day');
      }
      // Subtract weeks to get to the nth last occurrence
      date = date.add((n + 1) * 7, 'days');
    }
    
    return date.format('YYYY-MM-DD');
  }

  // Set time on a date
  static setTime(
    date: Date | string | number, 
    hours: number, 
    minutes: number, 
    seconds: number = 0, 
    milliseconds: number = 0
  ): Date {
    return dayjs(date)
      .set('hour', hours)
      .set('minute', minutes)
      .set('second', seconds)
      .set('millisecond', milliseconds)
      .toDate();
  }

  // Get timezone offset in minutes
  static getTimezoneOffset(timezone: string = dayjs.tz.guess()): number {
    return dayjs().tz(timezone).utcOffset();
  }

  // Convert time between timezones
  static convertTimezone(
    date: Date | string | number,
    fromTimezone: string,
    toTimezone: string
  ): Date {
    return dayjs.tz(date, fromTimezone).tz(toTimezone).toDate();
  }

  // Check if within business hours
  static isWithinBusinessHours(
    date: Date | string | number,
    businessHours: BusinessHours
  ): boolean {
    const d = dayjs(date).tz(businessHours.timezone);
    const [startHour, startMinute] = businessHours.start.split(':').map(Number);
    const [endHour, endMinute] = businessHours.end.split(':').map(Number);
    
    const startTime = d.set('hour', startHour).set('minute', startMinute);
    const endTime = d.set('hour', endHour).set('minute', endMinute);
    
    return d.isBetween(startTime, endTime, 'minute', '[)');
  }

  // Get age from birth date
  static getAge(birthDate: Date | string | number): number {
    return dayjs().diff(birthDate, 'year');
  }

  // Get human-readable time difference
  static getTimeDifference(
    date1: Date | string | number,
    date2: Date | string | number
  ): string {
    const d1 = dayjs(date1);
    const d2 = dayjs(date2);
    const diff = Math.abs(d1.diff(d2));
    
    const duration = dayjs.duration(diff);
    
    if (duration.asSeconds() < 60) {
      return `${Math.floor(duration.asSeconds())} seconds`;
    } else if (duration.asMinutes() < 60) {
      return `${Math.floor(duration.asMinutes())} minutes`;
    } else if (duration.asHours() < 24) {
      return `${Math.floor(duration.asHours())} hours`;
    } else {
      return `${Math.floor(duration.asDays())} days`;
    }
  }

  // Parse date from string with custom format
  static parse(dateString: string, format: string): Date {
    return dayjs(dateString, format).toDate();
  }

  // Check if date is today
  static isToday(date: Date | string | number): boolean {
    return dayjs(date).isSame(dayjs(), 'day');
  }

  // Check if date is tomorrow
  static isTomorrow(date: Date | string | number): boolean {
    return dayjs(date).isSame(dayjs().add(1, 'day'), 'day');
  }

  // Check if date is yesterday
  static isYesterday(date: Date | string | number): boolean {
    return dayjs(date).isSame(dayjs().subtract(1, 'day'), 'day');
  }

  // Get week number
  static getWeekNumber(date: Date | string | number): number {
    return dayjs(date).week();
  }

  // Get ISO week number
  static getISOWeekNumber(date: Date | string | number): number {
    return dayjs(date).isoWeek();
  }

  // Get quarter
  static getQuarter(date: Date | string | number): number {
    const month = dayjs(date).month();
    return Math.floor(month / 3) + 1;
  }

  // List of available timezones
  static getTimezones(): string[] {
    return (dayjs as any).tz?.names?.() || [];
  }

  // Get timezone abbreviation
  static getTimezoneAbbreviation(timezone: string = dayjs.tz.guess()): string {
    return dayjs().tz(timezone).format('z');
  }

  // Check if daylight saving time is active
  static isDST(date: Date | string | number, timezone: string = dayjs.tz.guess()): boolean {
    const jan = dayjs.tz(`${dayjs(date).year()}-01-01`, timezone);
    const jul = dayjs.tz(`${dayjs(date).year()}-07-01`, timezone);
    return dayjs(date).tz(timezone).utcOffset() !== jan.utcOffset() ||
           dayjs(date).tz(timezone).utcOffset() !== jul.utcOffset();
  }
}

export default DateUtil;