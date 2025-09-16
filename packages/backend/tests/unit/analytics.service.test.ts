import { AnalyticsService } from '../../modules/v1/analytics/analytics.service';
import { BigQuery } from '@google-cloud/bigquery';
import { logger } from '../../logger/logger';
import { eventProducer } from '../../queues/event.producer';

jest.mock('@google-cloud/bigquery');
jest.mock('../../logger/logger');
jest.mock('../../queues/event.producer');

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;
  let mockBigQuery: jest.Mocked<BigQuery>;

  beforeEach(() => {
    mockBigQuery = {
      dataset: jest.fn().mockReturnThis(),
      table: jest.fn().mockReturnThis(),
      insert: jest.fn().mockResolvedValue([{}])
    } as any;

    analyticsService = new AnalyticsService();
    analyticsService['bigquery'] = mockBigQuery;
    
    jest.clearAllMocks();
  });

  describe('trackEvent', () => {
    it('should track event successfully', async () => {
      const eventData = {
        eventType: 'page_view',
        eventName: 'home_page_visit',
        userId: 'user-123',
        properties: { page: 'home' }
      };

      await analyticsService.trackEvent(eventData);

      expect(eventProducer.produceAnalyticsEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: eventData.eventType,
          name: eventData.eventName
        })
      );
    });

    it('should handle event tracking errors', async () => {
      const eventData = {
        eventType: 'page_view',
        eventName: 'home_page_visit',
        userId: 'user-123',
        properties: { page: 'home' }
      };

      (eventProducer.produceAnalyticsEvent as jest.Mock).mockRejectedValue(
        new Error('Kafka error')
      );

      await analyticsService.trackEvent(eventData);

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to track event',
        expect.any(Error)
      );
    });
  });

  describe('insertEvent', () => {
    it('should insert event to BigQuery successfully', async () => {
      const event = {
        eventId: 'event-123',
        eventType: 'page_view',
        eventName: 'home_page_visit',
        userId: 'user-123',
        timestamp: new Date(),
        properties: { page: 'home' }
      };

      await analyticsService['insertEvent'](event);

      expect(mockBigQuery.insert).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({
          eventId: event.eventId,
          eventType: event.eventType
        })])
      );
    });

    it('should handle BigQuery insertion errors', async () => {
      const event = {
        eventId: 'event-123',
        eventType: 'page_view',
        eventName: 'home_page_visit',
        userId: 'user-123',
        timestamp: new Date(),
        properties: { page: 'home' }
      };

      (mockBigQuery.insert as jest.Mock).mockRejectedValue(
        new Error('BigQuery error')
      );

      await analyticsService['insertEvent'](event);

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to insert event into BigQuery',
        expect.any(Error)
      );
    });
  });

  describe('getDailyActiveUsers', () => {
    it('should get daily active users successfully', async () => {
      const date = new Date();
      const mockResponse = [[{ dailyActiveUsers: 100 }]];

      mockBigQuery.query = jest.fn().mockResolvedValue(mockResponse);

      const result = await analyticsService.getDailyActiveUsers(date);

      expect(result).toBe(100);
      expect(mockBigQuery.query).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.stringContaining('SELECT COUNT(DISTINCT userId)')
        })
      );
    });

    it('should handle query errors', async () => {
      const date = new Date();

      (mockBigQuery.query as jest.Mock).mockRejectedValue(
        new Error('Query error')
      );

      const result = await analyticsService.getDailyActiveUsers(date);

      expect(result).toBe(0);
      expect(logger.error).toHaveBeenCalledWith(
        'Failed to query daily active users',
        expect.any(Error)
      );
    });
  });

  describe('getEventCounts', () => {
    it('should get event counts successfully', async () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-01-31');
      const mockResponse = [[
        { eventType: 'page_view', count: '1000' },
        { eventType: 'user_action', count: '500' }
      ]];

      mockBigQuery.query = jest.fn().mockResolvedValue(mockResponse);

      const result = await analyticsService.getEventCountsByType(startDate, endDate);

      expect(result).toEqual({
        page_view: 1000,
        user_action: 500
      });
    });

    it('should handle empty results', async () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-01-31');

      (mockBigQuery.query as jest.Mock).mockResolvedValue([[]]);

      const result = await analyticsService.getEventCountsByType(startDate, endDate);

      expect(result).toEqual({});
    });
  });
});