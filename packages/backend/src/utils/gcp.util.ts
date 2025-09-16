import { Storage } from '@google-cloud/storage';
import { PubSub } from '@google-cloud/pubsub';
import { BigQuery } from '@google-cloud/bigquery';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import { ErrorReporting } from '@google-cloud/error-reporting';
import { Logging } from '@google-cloud/logging';
import { getEnvironment } from '../config/env';

const env = getEnvironment();

export interface GCPConfig {
  projectId: string;
  keyFilename?: string;
  credentials?: any;
}

export class GCPUtil {
  private readonly config: GCPConfig;
  private storage: Storage | null = null;
  private pubsub: PubSub | null = null;
  private bigquery: BigQuery | null = null;
  private secretManager: SecretManagerServiceClient | null = null;
  private errorReporting: ErrorReporting | null = null;
  private logging: Logging | null = null;

  constructor(config?: Partial<GCPConfig>) {
    this.config = {
      projectId: config?.projectId || env.GCP_PROJECT_ID || '',
      keyFilename: config?.keyFilename || env.GCP_KEY_FILE_PATH,
      credentials: config?.credentials
    };

    if (!this.config.projectId) {
      throw new Error('GCP project ID is required');
    }
  }

  /**
   * Get Cloud Storage instance
   */
  getStorage(): Storage {
    if (!this.storage) {
      this.storage = new Storage({
        projectId: this.config.projectId,
        keyFilename: this.config.keyFilename,
        credentials: this.config.credentials
      });
    }
    return this.storage;
  }

  /**
   * Get Pub/Sub instance
   */
  getPubSub(): PubSub {
    if (!this.pubsub) {
      this.pubsub = new PubSub({
        projectId: this.config.projectId,
        keyFilename: this.config.keyFilename,
        credentials: this.config.credentials
      });
    }
    return this.pubsub;
  }

  /**
   * Get BigQuery instance
   */
  getBigQuery(): BigQuery {
    if (!this.bigquery) {
      this.bigquery = new BigQuery({
        projectId: this.config.projectId,
        keyFilename: this.config.keyFilename,
        credentials: this.config.credentials
      });
    }
    return this.bigquery;
  }

  /**
   * Get Secret Manager instance
   */
  getSecretManager(): SecretManagerServiceClient {
    if (!this.secretManager) {
      this.secretManager = new SecretManagerServiceClient({
        projectId: this.config.projectId,
        keyFilename: this.config.keyFilename,
        credentials: this.config.credentials
      });
    }
    return this.secretManager;
  }

  /**
   * Get Error Reporting instance
   */
  getErrorReporting(): ErrorReporting {
    if (!this.errorReporting) {
      this.errorReporting = new ErrorReporting({
        projectId: this.config.projectId,
        keyFilename: this.config.keyFilename,
        credentials: this.config.credentials,
        serviceContext: {
          service: 'orbit-app',
          version: env.APP_VERSION || '1.0.0'
        }
      });
    }
    return this.errorReporting;
  }

  /**
   * Get Cloud Logging instance
   */
  getLogging(): Logging {
    if (!this.logging) {
      this.logging = new Logging({
        projectId: this.config.projectId,
        keyFilename: this.config.keyFilename,
        credentials: this.config.credentials
      });
    }
    return this.logging;
  }

  /**
   * Upload file to Cloud Storage
   */
  async uploadToStorage(
    bucketName: string,
    filePath: string,
    destination: string,
    options: {
      contentType?: string;
      metadata?: Record<string, string>;
      public?: boolean;
    } = {}
  ): Promise<string> {
    const storage = this.getStorage();
    const bucket = storage.bucket(bucketName);
    
    const uploadOptions: any = {
      destination,
      metadata: {
        contentType: options.contentType || 'application/octet-stream',
        ...options.metadata
      }
    };

    if (options.public) {
      uploadOptions.public = true;
    }

    await bucket.upload(filePath, uploadOptions);

    if (options.public) {
      return `https://storage.googleapis.com/${bucketName}/${destination}`;
    } else {
      return `gs://${bucketName}/${destination}`;
    }
  }

  /**
   * Generate signed URL for Cloud Storage object
   */
  async generateSignedUrl(
    bucketName: string,
    fileName: string,
    expires: number = 15 * 60 * 1000, // 15 minutes
    action: 'read' | 'write' | 'delete' | 'resumable' = 'read'
  ): Promise<string> {
    const storage = this.getStorage();
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(fileName);

    const [url] = await file.getSignedUrl({
      version: 'v4',
      action,
      expires: Date.now() + expires
    });

    return url;
  }

  /**
   * Publish message to Pub/Sub topic
   */
  async publishToPubSub(
    topicName: string,
    message: any,
    attributes: Record<string, string> = {}
  ): Promise<string> {
    const pubsub = this.getPubSub();
    const topic = pubsub.topic(topicName);
    
    const messageBuffer = Buffer.from(
      typeof message === 'string' ? message : JSON.stringify(message)
    );

    const [messageId] = await topic.publishMessage({
      data: messageBuffer,
      attributes
    });

    return messageId;
  }

  /**
   * Get secret from Secret Manager
   */
  async getSecret(
    secretName: string,
    version: string = 'latest'
  ): Promise<string> {
    const secretManager = this.getSecretManager();
    const name = `projects/${this.config.projectId}/secrets/${secretName}/versions/${version}`;

    const [version] = await secretManager.accessSecretVersion({ name });
    
    if (!version.payload || !version.payload.data) {
      throw new Error(`Secret ${secretName} not found or empty`);
    }

    return version.payload.data.toString();
  }

  /**
   * Create secret in Secret Manager
   */
  async createSecret(
    secretName: string,
    secretValue: string
  ): Promise<void> {
    const secretManager = this.getSecretManager();
    const parent = `projects/${this.config.projectId}`;

    // Create secret
    await secretManager.createSecret({
      parent,
      secretId: secretName,
      secret: {
        replication: {
          automatic: {}
        }
      }
    });

    // Add secret version
    await secretManager.addSecretVersion({
      parent: `projects/${this.config.projectId}/secrets/${secretName}`,
      payload: {
        data: Buffer.from(secretValue, 'utf8')
      }
    });
  }

  /**
   * Query BigQuery
   */
  async queryBigQuery(
    query: string,
    parameters?: any[]
  ): Promise<any[]> {
    const bigquery = this.getBigQuery();
    const options: any = { query };

    if (parameters && parameters.length > 0) {
      options.params = parameters;
    }

    const [rows] = await bigquery.query(options);
    return rows;
  }

  /**
   * Insert rows into BigQuery table
   */
  async insertIntoBigQuery(
    datasetId: string,
    tableId: string,
    rows: any[]
  ): Promise<void> {
    const bigquery = this.getBigQuery();
    const dataset = bigquery.dataset(datasetId);
    const table = dataset.table(tableId);

    await table.insert(rows);
  }

  /**
   * Report error to Error Reporting
   */
  async reportError(
    error: Error,
    context: any = {}
  ): Promise<void> {
    const errorReporting = this.getErrorReporting();
    errorReporting.report(error, context);
  }

  /**
   * Write log to Cloud Logging
   */
  async writeLog(
    logName: string,
    message: string,
    severity: 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL' = 'INFO',
    metadata: any = {}
  ): Promise<void> {
    const logging = this.getLogging();
    const log = logging.log(logName);

    const entry = log.entry(
      {
        resource: { type: 'global' },
        severity,
        ...metadata
      },
      message
    );

    await log.write(entry);
  }

  /**
   * Check if GCP services are available
   */
  async healthCheck(): Promise<{
    storage: boolean;
    pubsub: boolean;
    bigquery: boolean;
    secretManager: boolean;
    errorReporting: boolean;
    logging: boolean;
  }> {
    const results = {
      storage: false,
      pubsub: false,
      bigquery: false,
      secretManager: false,
      errorReporting: false,
      logging: false
    };

    try {
      // Test Storage
      const storage = this.getStorage();
      const [buckets] = await storage.getBuckets();
      results.storage = Array.isArray(buckets);
    } catch (error) {
      console.error('Storage health check failed:', error);
    }

    try {
      // Test Pub/Sub
      const pubsub = this.getPubSub();
      const [topics] = await pubsub.getTopics();
      results.pubsub = Array.isArray(topics);
    } catch (error) {
      console.error('Pub/Sub health check failed:', error);
    }

    try {
      // Test BigQuery
      const bigquery = this.getBigQuery();
      const [datasets] = await bigquery.getDatasets();
      results.bigquery = Array.isArray(datasets);
    } catch (error) {
      console.error('BigQuery health check failed:', error);
    }

    try {
      // Test Secret Manager
      const secretManager = this.getSecretManager();
      const [secrets] = await secretManager.listSecrets({
        parent: `projects/${this.config.projectId}`
      });
      results.secretManager = Array.isArray(secrets);
    } catch (error) {
      console.error('Secret Manager health check failed:', error);
    }

    try {
      // Test Error Reporting (simple instantiation test)
      this.getErrorReporting();
      results.errorReporting = true;
    } catch (error) {
      console.error('Error Reporting health check failed:', error);
    }

    try {
      // Test Cloud Logging
      const logging = this.getLogging();
      const [entries] = await logging.getEntries({
        pageSize: 1
      });
      results.logging = Array.isArray(entries);
    } catch (error) {
      console.error('Cloud Logging health check failed:', error);
    }

    return results;
  }

  /**
   * Get project information
   */
  async getProjectInfo(): Promise<{
    projectId: string;
    projectNumber: string;
    name: string;
    createTime: Date;
  }> {
    // This would typically use Cloud Resource Manager API
    // For simplicity, we'll return basic info
    return {
      projectId: this.config.projectId,
      projectNumber: '', // Would need additional API call
      name: this.config.projectId,
      createTime: new Date()
    };
  }

  /**
   * Get service account email
   */
  async getServiceAccountEmail(): Promise<string> {
    // This would typically use IAM API
    // For now, construct default service account email
    return `${this.config.projectId}@appspot.gserviceaccount.com`;
  }

  /**
   * Get quota information
   */
  async getQuotaInfo(): Promise<Record<string, any>> {
    // This would use Service Usage API
    // Return mock data for now
    return {
      storage: { limit: 5 * 1024 * 1024 * 1024, usage: 0 }, // 5GB
      bigquery: { limit: 1 * 1024 * 1024 * 1024, usage: 0 }, // 1GB
      pubsub: { limit: 10000, usage: 0 } // 10,000 messages
    };
  }
}

// Default export for convenience
export default GCPUtil;

// Singleton instance for easy access
export const gcpUtil = new GCPUtil();