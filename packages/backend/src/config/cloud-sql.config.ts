import { Pool, PoolConfig } from 'pg';

export interface CloudSQLConfig {
  instanceConnectionName: string;
  user: string;
  password: string;
  database: string;
  maxConnections: number;
  enableIAMAuth: boolean;
}

export const getCloudSQLConfig = (): CloudSQLConfig => ({
  instanceConnectionName: process.env.CLOUD_SQL_INSTANCE_CONNECTION_NAME || 'your-project:region:instance',
  user: process.env.CLOUD_SQL_USER || 'orbit-user',
  password: process.env.CLOUD_SQL_PASSWORD || 'your-password',
  database: process.env.CLOUD_SQL_DATABASE || 'orbit-db',
  maxConnections: parseInt(process.env.CLOUD_SQL_MAX_CONNECTIONS || '100'),
  enableIAMAuth: process.env.CLOUD_SQL_IAM_AUTH === 'true',
});

export const createCloudSQLPool = (): Pool => {
  const config = getCloudSQLConfig();
  
  const poolConfig: PoolConfig = {
    user: config.user,
    password: config.password,
    database: config.database,
    max: config.maxConnections,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };

  // For IAM authentication
  if (config.enableIAMAuth) {
    // This would typically use the Cloud SQL Auth Proxy
    // or IAM database authentication
    poolConfig.host = `/cloudsql/${config.instanceConnectionName}`;
  }

  return new Pool(poolConfig);
};

// Connection health check
export const checkCloudSQLConnection = async (pool: Pool): Promise<boolean> => {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return true;
  } catch (error) {
    console.error('Cloud SQL connection check failed:', error);
    return false;
  }
};

// Connection pool metrics
export interface ConnectionPoolMetrics {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
}

export const getConnectionPoolMetrics = (pool: Pool): ConnectionPoolMetrics => ({
  totalCount: pool.totalCount,
  idleCount: pool.idleCount,
  waitingCount: pool.waitingCount,
});

// Database maintenance functions
export const performDatabaseMaintenance = async (pool: Pool): Promise<void> => {
  try {
    // Vacuum analyze to optimize performance
    await pool.query('VACUUM ANALYZE');
    
    // Update statistics
    await pool.query('ANALYZE');
    
    console.log('Database maintenance completed successfully');
  } catch (error) {
    console.error('Database maintenance failed:', error);
    throw error;
  }
};

// Backup functions
export const triggerBackup = async (pool: Pool, backupId: string): Promise<void> => {
  try {
    // This would typically call Cloud SQL's backup API
    // For now, we'll just log the backup request
    console.log(`Backup requested with ID: ${backupId}`);
    
    // You would integrate with GCP's Cloud SQL Admin API here
    // const sql = google.sql('v1beta4');
    // await sql.databases.backup({...});
    
  } catch (error) {
    console.error('Backup trigger failed:', error);
    throw error;
  }
};