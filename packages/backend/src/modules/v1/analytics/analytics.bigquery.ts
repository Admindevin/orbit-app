import { BigQuery } from '@google-cloud/bigquery';
import { getEnvironment } from '../../../../config/env';

const env = getEnvironment();

export interface BigQueryEvent {
  event_id: string;
  event_type: string;
  user_id?: string;
  session_id?: string;
  device_id?: string;
  ip_address?: string;
  user_agent?: string;
  timestamp: Date;
  properties: string;
  location?: string;
  device_info?: string;
  app_version?: string;
  is_anonymous: boolean;
  created_at: Date;
}

export interface BigQueryConfig {
  projectId: string;
  datasetId: string;
  tableId: string;
  keyFilename?: string;
  credentials?: any;
}

export class BigQueryService {
  private bigquery: BigQuery;
  private config: BigQueryConfig;

  constructor() {
    this.config = this.getBigQueryConfig();
    this.bigquery = new BigQuery({
      projectId: this.config.projectId,
      keyFilename: this.config.keyFilename,
      credentials: this.config.credentials
    });
  }

  private getBigQueryConfig(): BigQueryConfig {
    return {
      projectId: process.env.GCP_PROJECT_ID || 'your-project-id',
      datasetId: process.env.BIGQUERY_DATASET_ID || 'analytics',
      tableId: process.env.BIGQUERY_TABLE_ID || 'events',
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS || undefined,
      credentials: process.env.GCP_BIGQUERY_CREDENTIALS 
        ? JSON.parse(process.env.GCP_BIGQUERY_CREDENTIALS)
        : undefined
    };
  }

  async initialize(): Promise<void> {
    try {
      // Check if dataset exists, create if not
      const dataset = this.bigquery.dataset(this.config.datasetId);
      const [datasetExists] = await dataset.exists();
      
      if (!datasetExists) {
        await this.createDataset();
      }

      // Check if table exists, create if not
      const table = dataset.table(this.config.tableId);
      const [tableExists] = await table.exists();
      
      if (!tableExists) {
        await this.createTable();
      }

      console.log('BigQuery initialized successfully');
    } catch (error) {
      console.error('BigQuery initialization failed:', error);
      throw error;
    }
  }

  private async createDataset(): Promise<void> {
    try {
      await this.bigquery.createDataset(this.config.datasetId, {
        location: 'US',
        description: 'Analytics events dataset'
      });
      console.log(`Dataset ${this.config.datasetId} created successfully`);
    } catch (error) {
      console.error('Failed to create dataset:', error);
      throw error;
    }
  }

  private async createTable(): Promise<void> {
    const schema = [
      { name: 'event_id', type: 'STRING', mode: 'REQUIRED' },
      { name: 'event_type', type: 'STRING', mode: 'REQUIRED' },
      { name: 'user_id', type: 'STRING', mode: 'NULLABLE' },
      { name: 'session_id', type: 'STRING', mode: 'NULLABLE' },
      { name: 'device_id', type: 'STRING', mode: 'NULLABLE' },
      { name: 'ip_address', type: 'STRING', mode: 'NULLABLE' },
      { name: 'user_agent', type: 'STRING', mode: 'NULLABLE' },
      { name: 'timestamp', type: 'TIMESTAMP', mode: 'REQUIRED' },
      { name: 'properties', type: 'STRING', mode: 'REQUIRED' },
      { name: 'location', type: 'STRING', mode: 'NULLABLE' },
      { name: 'device_info', type: 'STRING', mode: 'NULLABLE' },
      { name: 'app_version', type: 'STRING', mode: 'NULLABLE' },
      { name: 'is_anonymous', type: 'BOOLEAN', mode: 'REQUIRED' },
      { name: 'created_at', type: 'TIMESTAMP', mode: 'REQUIRED' },
      { name: 'processed_date', type: 'DATE', mode: 'REQUIRED' }
    ];

    try {
      const dataset = this.bigquery.dataset(this.config.datasetId);
      await dataset.createTable(this.config.tableId, {
        schema,
        description: 'Analytics events table',
        timePartitioning: {
          type: 'DAY',
          field: 'timestamp'
        },
        clustering: {
          fields: ['event_type', 'user_id']
        }
      });
      console.log(`Table ${this.config.tableId} created successfully`);
    } catch (error) {
      console.error('Failed to create table:', error);
      throw error;
    }
  }

  async insertEvents(events: BigQueryEvent[]): Promise<number> {
    if (events.length === 0) {
      return 0;
    }

    try {
      const dataset = this.bigquery.dataset(this.config.datasetId);
      const table = dataset.table(this.config.tableId);

      // Prepare data for BigQuery
      const rows = events.map(event => ({
        ...event,
        processed_date: event.timestamp
      }));

      const [apiResponse] = await table.insert(rows, {
        createInsertId: false,
        schemaUpdateOptions: ['ALLOW_FIELD_ADDITION']
      });

      if (apiResponse.insertErrors && apiResponse.insertErrors.length > 0) {
        console.error('BigQuery insert errors:', apiResponse.insertErrors);
        throw new Error('Failed to insert events into BigQuery');
      }

      console.log(`Inserted ${events.length} events into BigQuery`);
      return events.length;
    } catch (error) {
      console.error('BigQuery insert failed:', error);
      throw error;
    }
  }

  async queryEvents(query: string): Promise<any[]> {
    try {
      const [job] = await this.bigquery.createQueryJob({
        query,
        location: 'US'
      });

      const [rows] = await job.getQueryResults();
      return rows;
    } catch (error) {
      console.error('BigQuery query failed:', error);
      throw error;
    }
  }

  async getDailyEvents(startDate: string, endDate: string): Promise<any[]> {
    const query = `
      SELECT
        DATE(timestamp) as date,
        event_type,
        COUNT(*) as event_count,
        COUNT(DISTINCT user_id) as unique_users
      FROM \`${this.config.projectId}.${this.config.datasetId}.${this.config.tableId}\`
      WHERE DATE(timestamp) BETWEEN @startDate AND @endDate
      GROUP BY date, event_type
      ORDER BY date DESC, event_count DESC
    `;

    return this.queryEvents(query, {
      startDate,
      endDate
    });
  }

  async getUserActivity(userId: string, days: number = 30): Promise<any[]> {
    const query = `
      SELECT
        event_type,
        DATE(timestamp) as date,
        COUNT(*) as event_count
      FROM \`${this.config.projectId}.${this.config.datasetId}.${this.config.tableId}\`
      WHERE user_id = @userId
        AND DATE(timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL @days DAY)
      GROUP BY event_type, date
      ORDER BY date DESC, event_count DESC
    `;

    return this.queryEvents(query, {
      userId,
      days
    });
  }

  async getFunnelAnalysis(
    eventSequence: string[],
    startDate: string,
    endDate: string
  ): Promise<any[]> {
    if (eventSequence.length < 2) {
      throw new Error('Event sequence must contain at least 2 events');
    }

    const steps = eventSequence.map((eventType, index) => `
      SELECT
        user_id,
        ${index + 1} as step,
        '${eventType}' as event_type,
        MIN(timestamp) as first_occurrence
      FROM \`${this.config.projectId}.${this.config.datasetId}.${this.config.tableId}\`
      WHERE event_type = '${eventType}'
        AND DATE(timestamp) BETWEEN @startDate AND @endDate
      GROUP BY user_id
    `).join('\nUNION ALL\n');

    const query = `
      WITH funnel_steps AS (
        ${steps}
      ),
      funnel_analysis AS (
        SELECT
          step,
          event_type,
          COUNT(DISTINCT user_id) as user_count,
          ROUND(
            COUNT(DISTINCT user_id) * 100.0 / 
            MAX(COUNT(DISTINCT user_id)) OVER (ORDER BY step),
            2
          ) as conversion_rate
        FROM funnel_steps
        GROUP BY step, event_type
        ORDER BY step
      )
      SELECT * FROM funnel_analysis
    `;

    return this.queryEvents(query, {
      startDate,
      endDate
    });
  }

  async getRetentionRate(
    startDate: string,
    endDate: string,
    period: 'day' | 'week' | 'month' = 'week'
  ): Promise<any[]> {
    const query = `
      WITH cohort AS (
        SELECT
          user_id,
          DATE_TRUNC(DATE(timestamp), ${period.toUpperCase()}) as cohort_${period}
        FROM \`${this.config.projectId}.${this.config.datasetId}.${this.config.tableId}\`
        WHERE event_type = 'USER_SIGNUP'
          AND DATE(timestamp) BETWEEN @startDate AND @endDate
        GROUP BY user_id, cohort_${period}
      ),
      activity AS (
        SELECT
          c.user_id,
          c.cohort_${period},
          DATE_DIFF(DATE(e.timestamp), c.cohort_${period}, ${period.toUpperCase()}) as ${period}_number
        FROM cohort c
        JOIN \`${this.config.projectId}.${this.config.datasetId}.${this.config.tableId}\` e
          ON c.user_id = e.user_id
        WHERE DATE(e.timestamp) BETWEEN @startDate AND @endDate
        GROUP BY c.user_id, c.cohort_${period}, ${period}_number
      )
      SELECT
        cohort_${period},
        ${period}_number,
        COUNT(DISTINCT user_id) as active_users,
        ROUND(
          COUNT(DISTINCT user_id) * 100.0 / 
          FIRST_VALUE(COUNT(DISTINCT user_id)) OVER (
            PARTITION BY cohort_${period} ORDER BY ${period}_number
          ),
          2
        ) as retention_rate
      FROM activity
      GROUP BY cohort_${period}, ${period}_number
      ORDER BY cohort_${period}, ${period}_number
    `;

    return this.queryEvents(query, {
      startDate,
      endDate
    });
  }

  async getRealTimeMetrics(minutes: number = 5): Promise<any> {
    const query = `
      SELECT
        event_type,
        COUNT(*) as event_count,
        COUNT(DISTINCT user_id) as unique_users,
        TIMESTAMP_TRUNC(timestamp, MINUTE) as time_window
      FROM \`${this.config.projectId}.${this.config.datasetId}.${this.config.tableId}\`
      WHERE timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL @minutes MINUTE)
      GROUP BY event_type, time_window
      ORDER BY time_window DESC, event_count DESC
    `;

    const results = await this.queryEvents(query, { minutes });
    
    return {
      timeframe: `${minutes} minutes`,
      totalEvents: results.reduce((sum, row) => sum + row.event_count, 0),
      totalUsers: new Set(results.flatMap(row => row.unique_users)).size,
      eventsByType: results.reduce((acc, row) => {
        acc[row.event_type] = (acc[row.event_type] || 0) + row.event_count;
        return acc;
      }, {}),
      timeWindows: results
    };
  }

  async exportToCSV(query: string, filename: string): Promise<string> {
    try {
      const [job] = await this.bigquery.createQueryJob({
        query,
        location: 'US'
      });

      // Wait for query to complete
      await job.getQueryResults();

      // Export to Google Cloud Storage
      const bucketName = process.env.GCS_EXPORT_BUCKET || 'analytics-exports';
      const destination = `gs://${bucketName}/${filename}`;

      const [exportJob] = await this.bigquery
        .dataset(this.config.datasetId)
        .table(this.config.tableId)
        .extract(destination, {
          format: 'CSV',
          compression: 'GZIP'
        });

      await exportJob.getQueryResults();
      return destination;
    } catch (error) {
      console.error('CSV export failed:', error);
      throw error;
    }
  }

  async getTableStats(): Promise<any> {
    const query = `
      SELECT
        table_id,
        size_bytes,
        row_count,
        TIMESTAMP_MILLIS(creation_time) as created,
        TIMESTAMP_MILLIS(last_modified_time) as last_modified
      FROM \`${this.config.datasetId}.__TABLES__\`
      WHERE table_id = @tableId
    `;

    const results = await this.queryEvents(query, {
      tableId: this.config.tableId
    });

    return results[0] || null;
  }

  private async queryEvents(query: string, params: any = {}): Promise<any[]> {
    const options: any = {
      query,
      location: 'US'
    };

    if (Object.keys(params).length > 0) {
      options.params = {};
      for (const [key, value] of Object.entries(params)) {
        options.params[key] = value;
      }
    }

    try {
      const [job] = await this.bigquery.createQueryJob(options);
      const [rows] = await job.getQueryResults();
      return rows;
    } catch (error) {
      console.error('BigQuery query failed:', error);
      throw error;
    }
  }

  async createMaterializedView(viewName: string, query: string): Promise<void> {
    try {
      const dataset = this.bigquery.dataset(this.config.datasetId);
      
      await dataset.createTable(viewName, {
        view: { query },
        materializedView: {
          enableRefresh: true,
          refreshIntervalMs: 3600000 // 1 hour
        }
      });

      console.log(`Materialized view ${viewName} created successfully`);
    } catch (error) {
      console.error('Failed to create materialized view:', error);
      throw error;
    }
  }

  async scheduleQuery(
    query: string,
    schedule: string,
    destinationTable: string
  ): Promise<void> {
    try {
      await this.bigquery.createQueryJob({
        query,
        destination: this.bigquery
          .dataset(this.config.datasetId)
          .table(destinationTable),
        writeDisposition: 'WRITE_TRUNCATE',
        schedule,
        description: `Scheduled query for ${destinationTable}`
      });

      console.log(`Scheduled query created for ${destinationTable}`);
    } catch (error) {
      console.error('Failed to create scheduled query:', error);
      throw error;
    }
  }
}

export const bigQueryService = new BigQueryService();