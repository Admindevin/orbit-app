import { IAnalyticsEvent, EventType, AnalyticsEvent } from './event.model';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { BigQueryService } from './analytics.bigquery';
import { getEnvironment } from '../../../../config/env';

const env = getEnvironment();
const pubsub = createPubSubClient();
const bigQueryService = new BigQueryService();

export interface AnalyticsEventData {
  eventType: EventType;
  userId?: string;
  sessionId?: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: Date;
  properties?: Record<string, any>;
  location?: {
    country?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  deviceInfo?: {
    type?: string;
    brand?: string;
    model?: string;
    os?: string;
    osVersion?: string;
    browser?: string;
    browserVersion?: string;
  };
  appVersion?: string;
}

export interface EventFilter {
  eventTypes?: EventType[];
  userId?: string;
  sessionId?: string;
  startDate: Date;
  endDate: Date;
  limit?: number;
  offset?: number;
}

export interface AnalyticsSummary {
  totalEvents: number;
  uniqueUsers: number;
  eventsByType: Record<string, number>;
  eventsByHour: Record<string, number>;
  topEvents: Array<{ eventType: string; count: number; uniqueUsers: number }>;
}

export class AnalyticsService {
  async trackEvent(eventData: AnalyticsEventData): Promise<IAnalyticsEvent> {
    const event = new AnalyticsEvent({
      ...eventData,
      timestamp: eventData.timestamp || new Date(),
      isAnonymous: !eventData.userId,
      processed: false
    });

    const savedEvent = await event.save();

    // Publish event to Pub/Sub for real-time processing
    await this.publishEventToPubSub(savedEvent);

    return savedEvent;
  }

  async trackEvents(eventsData: AnalyticsEventData[]): Promise<IAnalyticsEvent[]> {
    const events = eventsData.map(data => new AnalyticsEvent({
      ...data,
      timestamp: data.timestamp || new Date(),
      isAnonymous: !data.userId,
      processed: false
    }));

    const savedEvents = await AnalyticsEvent.insertMany(events);

    // Publish events to Pub/Sub
    await Promise.all(savedEvents.map(event => this.publishEventToPubSub(event)));

    return savedEvents;
  }

  async getEvents(filter: EventFilter): Promise<IAnalyticsEvent[]> {
    const query: any = {
      timestamp: { $gte: filter.startDate, $lte: filter.endDate }
    };

    if (filter.eventTypes?.length) {
      query.eventType = { $in: filter.eventTypes };
    }
    if (filter.userId) query.userId = filter.userId;
    if (filter.sessionId) query.sessionId = filter.sessionId;

    return AnalyticsEvent.find(query)
      .sort({ timestamp: -1 })
      .limit(filter.limit || 100)
      .skip(filter.offset || 0);
  }

  async getEventSummary(
    startDate: Date,
    endDate: Date,
    eventTypes?: EventType[]
  ): Promise<AnalyticsSummary> {
    const match: any = { timestamp: { $gte: startDate, $lte: endDate } };
    if (eventTypes?.length) match.eventType = { $in: eventTypes };

    const [totalEvents, uniqueUsers, eventsByType, eventsByHour] = await Promise.all([
      AnalyticsEvent.countDocuments(match),
      AnalyticsEvent.distinct('userId', match).then(ids => ids.filter(id => id != null).length),
      this.getEventsByType(match),
      this.getEventsByHour(match)
    ]);

    const topEvents = Object.entries(eventsByType)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([eventType, count]) => ({
        eventType,
        count,
        uniqueUsers: 0
      }));

    return { totalEvents, uniqueUsers, eventsByType, eventsByHour, topEvents };
  }

  async getUserActivity(userId: string, startDate: Date, endDate: Date, limit = 100) {
    return AnalyticsEvent.getUserActivity(userId, startDate, endDate, limit);
  }

  async getSessionActivity(sessionId: string) {
    return AnalyticsEvent.getSessionEvents(sessionId);
  }

  async getPopularEvents(startDate: Date, endDate: Date, limit = 10) {
    const result = await AnalyticsEvent.getEventCounts(startDate, endDate);
    return result.sort((a, b) => b.count - a.count).slice(0, limit);
  }

  async getRetentionRate(startDate: Date, endDate: Date, cohort: 'daily' | 'weekly' | 'monthly' = 'weekly') {
    return {
      cohort,
      period: { startDate, endDate },
      retentionRates: this.generateMockRetentionRates(cohort)
    };
  }

  async getFunnelAnalysis(eventSequence: EventType[], startDate: Date, endDate: Date) {
    const funnel: any[] = [];
    for (const eventType of eventSequence) {
      const count = await AnalyticsEvent.countDocuments({ eventType, timestamp: { $gte: startDate, $lte: endDate } });
      funnel.push({
        eventType,
        count,
        conversionRate: funnel.length > 0 ? (count / funnel[0].count) * 100 : 100
      });
    }

    return {
      eventSequence,
      period: { startDate, endDate },
      funnel,
      overallConversionRate: funnel.length > 0 ? (funnel[funnel.length - 1].count / funnel[0].count) * 100 : 0
    };
  }

  async exportToBigQuery() {
    try {
      const unprocessedEvents = await AnalyticsEvent.find({
        processed: false,
        timestamp: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }).limit(1000);

      if (!unprocessedEvents.length) return { success: true, count: 0 };

      const bigQueryData = unprocessedEvents.map(event => ({
        event_id: event._id.toString(),
        event_type: event.eventType,
        user_id: event.userId?.toString(),
        session_id: event.sessionId,
        device_id: event.deviceId,
        ip_address: event.ipAddress,
        user_agent: event.userAgent,
        timestamp: event.timestamp,
        properties: JSON.stringify(event.properties),
        location: event.location ? JSON.stringify(event.location) : null,
        device_info: event.deviceInfo ? JSON.stringify(event.deviceInfo) : null,
        app_version: event.appVersion,
        is_anonymous: event.isAnonymous,
        created_at: event.createdAt
      }));

      await bigQueryService.insertEvents(bigQueryData);

      const eventIds = unprocessedEvents.map(e => e._id);
      await AnalyticsEvent.updateMany({ _id: { $in: eventIds } }, { processed: true, processedAt: new Date() });

      return { success: true, count: unprocessedEvents.length };
    } catch (error) {
      console.error('BigQuery export failed:', error);
      return { success: false, count: 0 };
    }
  }

  async getRealtimeMetrics() {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [hourlyEvents, dailyEvents, activeUsersNow, activeUsersToday] = await Promise.all([
      AnalyticsEvent.countDocuments({ timestamp: { $gte: oneHourAgo } }),
      AnalyticsEvent.countDocuments({ timestamp: { $gte: oneDayAgo } }),
      AnalyticsEvent.distinct('userId', { timestamp: { $gte: new Date(now.getTime() - 5 * 60 * 1000) } }),
      AnalyticsEvent.distinct('userId', { timestamp: { $gte: oneDayAgo } })
    ]);

    return {
      hourly: { events: hourlyEvents, activeUsers: activeUsersNow.length },
      daily: { events: dailyEvents, activeUsers: activeUsersToday.length },
      timestamp: now
    };
  }

  async cleanupOldEvents(olderThanDays = 30) {
    const result = await AnalyticsEvent.cleanupProcessedEvents(olderThanDays);
    return result.deletedCount || 0;
  }

  private async publishEventToPubSub(event: IAnalyticsEvent) {
    try {
      await pubsub.topic(PUBSUB_TOPICS.ANALYTICS_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'ANALYTICS_EVENT',
          eventId: event._id.toString(),
          eventType: event.eventType,
          userId: event.userId?.toString(),
          timestamp: event.timestamp.toISOString(),
          properties: event.properties
        })),
        attributes: {
          event_type: 'ANALYTICS_EVENT',
          analytics_event_type: event.eventType
        }
      });
    } catch (error) {
      console.error('Failed to publish event to Pub/Sub:', error);
    }
  }

  private async getEventsByType(match: any) {
    const results = await AnalyticsEvent.aggregate([
      { $match: match },
      { $group: { _id: '$eventType', count: { $sum: 1 } } }
    ]);
    return results.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {} as Record<string, number>);
  }

  private async getEventsByHour(match: any) {
    const results = await AnalyticsEvent.aggregate([
      { $match: match },
      { $group: {
        _id: {
          hour: { $hour: '$timestamp' },
          date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }
        },
        count: { $sum: 1 }
      }},
      { $sort: { '_id.date': 1, '_id.hour': 1 } }
    ]);
    return results.reduce((acc, curr) => {
      const key = `${curr._id.date} ${curr._id.hour}:00`;
      acc[key] = curr.count;
      return acc;
    }, {} as Record<string, number>);
  }

  private generateMockRetentionRates(cohort: string) {
    const periods = cohort === 'daily' ? 7 : cohort === 'weekly' ? 4 : 3;
    return Array.from({ length: periods }, (_, i) => ({
      period: i + 1,
      retention: Math.max(0, 100 - i * (cohort === 'daily' ? 10 : 20))
    }));
  }
}
