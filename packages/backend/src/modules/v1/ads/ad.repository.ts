import { IAd, Ad, AdType, AdStatus, AdTargeting } from './ad.model';
import { createCloudSQLPool } from '../../../../config/cloud-sql.config';

export interface CreateAdData {
  advertiserId: string;
  title: string;
  description: string;
  type: AdType;
  media: IAd['media'];
  destinationUrl: string;
  targeting: AdTargeting;
  budget: {
    total: number;
    daily: number;
    currency: string;
  };
  schedule: {
    startDate: Date;
    endDate?: Date;
    daysOfWeek?: number[];
    hoursOfDay?: number[];
  };
}

export interface UpdateAdData {
  title?: string;
  description?: string;
  media?: IAd['media'];
  destinationUrl?: string;
  targeting?: AdTargeting;
  budget?: {
    total?: number;
    daily?: number;
    currency?: string;
  };
  schedule?: {
    startDate?: Date;
    endDate?: Date;
    daysOfWeek?: number[];
    hoursOfDay?: number[];
  };
  status?: AdStatus;
  approvalNotes?: string;
  rejectionReason?: string;
}

export interface AdFilter {
  advertiserId?: string;
  status?: AdStatus;
  type?: AdType;
  isActive?: boolean;
  minBudget?: number;
  maxBudget?: number;
  startDate?: Date;
  endDate?: Date;
}

export class AdRepository {
  private pool = createCloudSQLPool();

  async createAd(adData: CreateAdData): Promise<IAd> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const query = `
        INSERT INTO ads (
          advertiser_id, title, description, type, media, destination_url, 
          targeting, budget, schedule, status, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        RETURNING *
      `;
      
      const values = [
        adData.advertiserId,
        adData.title,
        adData.description,
        adData.type,
        JSON.stringify(adData.media),
        adData.destinationUrl,
        JSON.stringify(adData.targeting),
        JSON.stringify({
          total: adData.budget.total,
          spent: 0,
          daily: adData.budget.daily,
          currency: adData.budget.currency
        }),
        JSON.stringify(adData.schedule),
        'PENDING'
      ];
      
      const result = await client.query(query, values);
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findById(id: string): Promise<IAd | null> {
    const query = `
      SELECT a.*, u.username, u.company_name, u.email 
      FROM ads a
      LEFT JOIN users u ON a.advertiser_id = u.id
      WHERE a.id = $1
    `;
    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  async findByAdvertiserId(advertiserId: string, page: number = 1, limit: number = 20): Promise<IAd[]> {
    const offset = (page - 1) * limit;
    const query = `
      SELECT a.*, u.username, u.company_name 
      FROM ads a
      LEFT JOIN users u ON a.advertiser_id = u.id
      WHERE a.advertiser_id = $1
      ORDER BY a.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    const result = await this.pool.query(query, [advertiserId, limit, offset]);
    return result.rows;
  }

  async findByFilter(filter: AdFilter, page: number = 1, limit: number = 20): Promise<IAd[]> {
    const offset = (page - 1) * limit;
    let whereClauses: string[] = [];
    let values: any[] = [];
    let paramCount = 1;

    if (filter.advertiserId) {
      whereClauses.push(`a.advertiser_id = $${paramCount}`);
      values.push(filter.advertiserId);
      paramCount++;
    }

    if (filter.status) {
      whereClauses.push(`a.status = $${paramCount}`);
      values.push(filter.status);
      paramCount++;
    }

    if (filter.type) {
      whereClauses.push(`a.type = $${paramCount}`);
      values.push(filter.type);
      paramCount++;
    }

    if (filter.isActive !== undefined) {
      whereClauses.push(`a.is_active = $${paramCount}`);
      values.push(filter.isActive);
      paramCount++;
    }

    if (filter.minBudget) {
      whereClauses.push(`(a.budget->>'total')::numeric >= $${paramCount}`);
      values.push(filter.minBudget);
      paramCount++;
    }

    if (filter.maxBudget) {
      whereClauses.push(`(a.budget->>'total')::numeric <= $${paramCount}`);
      values.push(filter.maxBudget);
      paramCount++;
    }

    if (filter.startDate) {
      whereClauses.push(`a.schedule->>'startDate' >= $${paramCount}`);
      values.push(filter.startDate.toISOString());
      paramCount++;
    }

    if (filter.endDate) {
      whereClauses.push(`(a.schedule->>'endDate' IS NULL OR a.schedule->>'endDate' <= $${paramCount})`);
      values.push(filter.endDate.toISOString());
      paramCount++;
    }

    const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    
    const query = `
      SELECT a.*, u.username, u.company_name 
      FROM ads a
      LEFT JOIN users u ON a.advertiser_id = u.id
      ${whereClause}
      ORDER BY a.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    values.push(limit, offset);
    const result = await this.pool.query(query, values);
    return result.rows;
  }

  async updateAd(id: string, updateData: UpdateAdData): Promise<IAd> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const fields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      Object.entries(updateData).forEach(([key, value]) => {
        if (value !== undefined) {
          if (['media', 'targeting', 'budget', 'schedule'].includes(key)) {
            fields.push(`${key} = $${paramCount}`);
            values.push(JSON.stringify(value));
          } else {
            fields.push(`${key} = $${paramCount}`);
            values.push(value);
          }
          paramCount++;
        }
      });

      if (fields.length === 0) {
        throw new Error('No valid fields to update');
      }

      fields.push('updated_at = NOW()');
      values.push(id);

      const query = `
        UPDATE ads 
        SET ${fields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING *
      `;

      const result = await client.query(query, values);
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateAdStatus(id: string, status: AdStatus, notes?: string): Promise<IAd> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      let query: string;
      let values: any[];

      if (status === 'APPROVED') {
        query = `
          UPDATE ads 
          SET status = $1, approval_notes = $2, updated_at = NOW()
          WHERE id = $3
          RETURNING *
        `;
        values = [status, notes, id];
      } else if (status === 'REJECTED') {
        query = `
          UPDATE ads 
          SET status = $1, rejection_reason = $2, updated_at = NOW()
          WHERE id = $3
          RETURNING *
        `;
        values = [status, notes, id];
      } else {
        query = `
          UPDATE ads 
          SET status = $1, updated_at = NOW()
          WHERE id = $2
          RETURNING *
        `;
        values = [status, id];
      }

      const result = await client.query(query, values);
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async recordImpression(id: string): Promise<void> {
    const query = `
      UPDATE ads 
      SET metrics = jsonb_set(
        metrics,
        '{impressions}',
        to_jsonb(COALESCE((metrics->>'impressions')::int, 0) + 1
      ), updated_at = NOW()
      WHERE id = $1
    `;
    await this.pool.query(query, [id]);
  }

  async recordClick(id: string, cost: number = 0): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Update clicks
      const clickQuery = `
        UPDATE ads 
        SET metrics = jsonb_set(
          jsonb_set(
            metrics,
            '{clicks}',
            to_jsonb(COALESCE((metrics->>'clicks')::int, 0) + 1
          ),
          '{spent}',
          to_jsonb(COALESCE((budget->>'spent')::numeric, 0) + $2
        ), updated_at = NOW()
        WHERE id = $1
      `;
      
      await this.pool.query(clickQuery, [id, cost]);
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async recordConversion(id: string, revenue: number = 0): Promise<void> {
    const query = `
      UPDATE ads 
      SET metrics = jsonb_set(
        metrics,
        '{conversions}',
        to_jsonb(COALESCE((metrics->>'conversions')::int, 0) + 1
      ), updated_at = NOW()
      WHERE id = $1
    `;
    await this.pool.query(query, [id]);
  }

  async getActiveAdsForTargeting(targeting: Partial<AdTargeting>): Promise<IAd[]> {
    let query = `
      SELECT a.*, u.username, u.company_name 
      FROM ads a
      LEFT JOIN users u ON a.advertiser_id = u.id
      WHERE a.status = 'ACTIVE' 
        AND a.is_active = true
        AND (a.budget->>'spent')::numeric < (a.budget->>'total')::numeric
        AND (a.schedule->>'startDate')::timestamp <= NOW()
        AND (a.schedule->>'endDate' IS NULL OR (a.schedule->>'endDate')::timestamp >= NOW())
    `;

    const values: any[] = [];
    let paramCount = 1;

    // Add targeting filters
    if (targeting.ageRange) {
      query += ` AND (a.targeting->'ageRange'->>'min')::int <= $${paramCount}`;
      values.push(targeting.ageRange.max);
      paramCount++;
      
      query += ` AND (a.targeting->'ageRange'->>'max')::int >= $${paramCount}`;
      values.push(targeting.ageRange.min);
      paramCount++;
    }

    if (targeting.genders && targeting.genders.length > 0) {
      query += ` AND (a.targeting->>'genders')::jsonb ?| $${paramCount}`;
      values.push(targeting.genders);
      paramCount++;
    }

    if (targeting.locations && targeting.locations.length > 0) {
      query += ` AND (a.targeting->>'locations')::jsonb ?| $${paramCount}`;
      values.push(targeting.locations);
      paramCount++;
    }

    query += ` ORDER BY (a.metrics->>'ctr')::numeric DESC, (a.budget->>'daily')::numeric DESC`;

    const result = await this.pool.query(query, values);
    return result.rows;
  }

  async getAdvertiserStats(advertiserId: string): Promise<any> {
    const query = `
      SELECT 
        status,
        COUNT(*) as count,
        SUM((budget->>'spent')::numeric) as total_spent,
        SUM((metrics->>'impressions')::numeric) as total_impressions,
        SUM((metrics->>'clicks')::numeric) as total_clicks,
        SUM((metrics->>'conversions')::numeric) as total_conversions
      FROM ads
      WHERE advertiser_id = $1
      GROUP BY status
    `;
    
    const result = await this.pool.query(query, [advertiserId]);
    return result.rows;
  }

  async getPlatformStats(): Promise<any> {
    const query = `
      SELECT 
        COUNT(*) as total_ads,
        SUM((budget->>'total')::numeric) as total_budget,
        SUM((budget->>'spent')::numeric) as total_spent,
        SUM((metrics->>'impressions')::numeric) as total_impressions,
        SUM((metrics->>'clicks')::numeric) as total_clicks,
        SUM((metrics->>'conversions')::numeric) as total_conversions,
        AVG((metrics->>'ctr')::numeric) as avg_ctr,
        AVG((metrics->>'conversionRate')::numeric) as avg_conversion_rate
      FROM ads
      WHERE status = 'ACTIVE'
    `;
    
    const result = await this.pool.query(query);
    return result.rows[0];
  }

  async deleteAd(id: string): Promise<boolean> {
    const query = 'DELETE FROM ads WHERE id = $1';
    const result = await this.pool.query(query, [id]);
    return result.rowCount > 0;
  }
}

export const adRepository = new AdRepository();