import CryptoUtil from '../../utils/crypto.util';
import ResponseUtil from '../../utils/response.util';
import ValidatorUtil from '../../utils/validator.util';
import DateUtil from '../../utils/date.util';

describe('Utility Functions', () => {
  describe('CryptoUtil', () => {
    it('should hash password correctly', async () => {
      const password = 'Password123!';
      const hash = await CryptoUtil.hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
    });

    it('should compare password correctly', async () => {
      const password = 'Password123!';
      const hash = await CryptoUtil.hashPassword(password);
      
      const result = await CryptoUtil.comparePassword(password, hash);
      expect(result).toBe(true);

      const wrongResult = await CryptoUtil.comparePassword('wrong', hash);
      expect(wrongResult).toBe(false);
    });

    it('should generate and verify JWT token', () => {
      const payload = { userId: '123', email: 'test@example.com' };
      const token = CryptoUtil.generateToken(payload);
      
      expect(token).toBeDefined();

      const decoded = CryptoUtil.verifyToken(token);
      expect(decoded.userId).toBe(payload.userId);
    });

    it('should generate random strings', () => {
      const randomString = CryptoUtil.generateRandomString(16);
      expect(randomString).toHaveLength(32); // 16 bytes = 32 hex chars

      const otp = CryptoUtil.generateOTP(6);
      expect(otp).toHaveLength(6);
      expect(otp).toMatch(/^\d+$/);
    });
  });

  describe('ResponseUtil', () => {
    it('should create success response', () => {
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      const data = { message: 'Success' };
      ResponseUtil.success(mockRes as any, data);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data,
        message: 'Success'
      });
    });

    it('should create error response', () => {
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      ResponseUtil.error(mockRes as any, 'Error message', 'ERROR_CODE', 400);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'Error message',
        code: 'ERROR_CODE'
      });
    });

    it('should create paginated response', () => {
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      const data = [{ id: 1 }, { id: 2 }];
      const pagination = {
        page: 1,
        limit: 10,
        total: 2,
        pages: 1,
        hasNext: false,
        hasPrev: false
      };

      ResponseUtil.paginated(mockRes as any, data, pagination);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data,
        message: 'Success',
        pagination
      });
    });
  });

  describe('ValidatorUtil', () => {
    it('should validate email correctly', () => {
      expect(ValidatorUtil.isValidEmail('test@example.com')).toBe(true);
      expect(ValidatorUtil.isValidEmail('invalid-email')).toBe(false);
    });

    it('should validate password strength', () => {
      expect(ValidatorUtil.isStrongPassword('Password123!')).toBe(true);
      expect(ValidatorUtil.isStrongPassword('weak')).toBe(false);
    });

    it('should validate URLs', () => {
      expect(ValidatorUtil.isValidUrl('https://example.com')).toBe(true);
      expect(ValidatorUtil.isValidUrl('invalid-url')).toBe(false);
    });

    it('should validate phone numbers', () => {
      expect(ValidatorUtil.isValidPhone('+1234567890')).toBe(true);
      expect(ValidatorUtil.isValidPhone('invalid-phone')).toBe(false);
    });

    it('should sanitize HTML', () => {
      const html = '<script>alert("xss")</script><p>Safe content</p>';
      const sanitized = ValidatorUtil.sanitizeHtml(html);
      
      expect(sanitized).not.toContain('script');
      expect(sanitized).toContain('Safe content');
    });
  });

  describe('DateUtil', () => {
    it('should format dates correctly', () => {
      const date = new Date('2023-01-01T12:00:00Z');
      const formatted = DateUtil.format(date, 'YYYY-MM-DD HH:mm:ss');
      
      expect(formatted).toContain('2023-01-01');
    });

    it('should calculate date differences', () => {
      const date1 = new Date('2023-01-01T12:00:00Z');
      const date2 = new Date('2023-01-01T13:00:00Z');
      
      const diff = DateUtil.diff(date2, date1, 'hours');
      expect(diff).toBe(1);
    });

    it('should add/subtract time', () => {
      const date = new Date('2023-01-01T12:00:00Z');
      const newDate = DateUtil.add(date, 1, 'days');
      
      expect(newDate.getDate()).toBe(2);
    });

    it('should check date conditions', () => {
      const pastDate = new Date('2020-01-01');
      const futureDate = new Date('2030-01-01');
      
      expect(DateUtil.isPast(pastDate)).toBe(true);
      expect(DateUtil.isFuture(futureDate)).toBe(true);
      expect(DateUtil.isToday(new Date())).toBe(true);
    });
  });
});