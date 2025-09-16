import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

export interface SecretConfig {
  projectId: string;
  defaultVersion: string;
  cacheEnabled: boolean;
  cacheTTL: number;
}

export const getSecretConfig = (): SecretConfig => ({
  projectId: process.env.GCP_PROJECT_ID || 'your-project-id',
  defaultVersion: 'latest',
  cacheEnabled: process.env.SECRET_CACHE_ENABLED !== 'false', // enabled by default
  cacheTTL: parseInt(process.env.SECRET_CACHE_TTL || '300000'), // 5 minutes
});

export const createSecretManagerClient = (): SecretManagerServiceClient => {
  return new SecretManagerServiceClient();
};

// Secret names for Orbit App
export const SECRET_NAMES = {
  JWT_SECRET: 'jwt-secret',
  DB_PASSWORD: 'db-password',
  REDIS_PASSWORD: 'redis-password',
  AWS_ACCESS_KEY: 'aws-access-key',
  AWS_SECRET_KEY: 'aws-secret-key',
  ENCRYPTION_KEY: 'encryption-key',
} as const;

// Cache for secrets
const secretCache = new Map<string, { value: string; expiry: number }>();

export class SecretManager {
  private client: SecretManagerServiceClient;
  private config: SecretConfig;

  constructor() {
    this.client = createSecretManagerClient();
    this.config = getSecretConfig();
  }

  async getSecret(name: string, version?: string): Promise<string> {
    const secretVersion = version || this.config.defaultVersion;
    const cacheKey = `${name}-${secretVersion}`;

    // Check cache first
    if (this.config.cacheEnabled) {
      const cached = secretCache.get(cacheKey);
      if (cached && cached.expiry > Date.now()) {
        return cached.value;
      }
    }

    try {
      const [secret] = await this.client.accessSecretVersion({
        name: `projects/${this.config.projectId}/secrets/${name}/versions/${secretVersion}`,
      });

      const value = secret.payload?.data?.toString() || '';

      // Cache the secret
      if (this.config.cacheEnabled && value) {
        secretCache.set(cacheKey, {
          value,
          expiry: Date.now() + this.config.cacheTTL,
        });
      }

      return value;
    } catch (error) {
      console.error(`Failed to access secret ${name}:`, error);
      throw new Error(`Secret ${name} not found`);
    }
  }

  async createSecret(name: string, value: string): Promise<void> {
    try {
      // Create the secret
      await this.client.createSecret({
        parent: `projects/${this.config.projectId}`,
        secretId: name,
        secret: {
          replication: {
            automatic: {},
          },
        },
      });

      // Add the secret version
      await this.client.addSecretVersion({
        parent: `projects/${this.config.projectId}/secrets/${name}`,
        payload: {
          data: Buffer.from(value, 'utf8'),
        },
      });
    } catch (error) {
      console.error(`Failed to create secret ${name}:`, error);
      throw error;
    }
  }

  async listSecrets(): Promise<string[]> {
    try {
      const [secrets] = await this.client.listSecrets({
        parent: `projects/${this.config.projectId}`,
      });

      return secrets.map(secret => {
        const parts = secret.name?.split('/') || [];
        return parts[parts.length - 1] || '';
      }).filter(Boolean);
    } catch (error) {
      console.error('Failed to list secrets:', error);
      return [];
    }
  }

  clearCache(): void {
    secretCache.clear();
  }

  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: secretCache.size,
      keys: Array.from(secretCache.keys()),
    };
  }
}

// Utility function to load all required secrets
export const loadAllSecrets = async (): Promise<Record<string, string>> => {
  const secretManager = new SecretManager();
  const secrets: Record<string, string> = {};

  try {
    const secretNames = Object.values(SECRET_NAMES);
    
    for (const name of secretNames) {
      secrets[name] = await secretManager.getSecret(name);
    }

    return secrets;
  } catch (error) {
    console.error('Failed to load secrets:', error);
    throw error;
  }
};