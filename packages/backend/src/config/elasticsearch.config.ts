import { Client, ClientOptions } from '@elastic/elasticsearch';

export interface ElasticsearchConfig {
  node: string;
  auth?: {
    username: string;
    password: string;
  };
  tls?: {
    ca: string;
    rejectUnauthorized: boolean;
  };
  maxRetries: number;
  requestTimeout: number;
  sniffOnStart: boolean;
}

export const getElasticsearchConfig = (): ElasticsearchConfig => ({
  node: process.env.ELASTICSEARCH_HOST || 'http://localhost:9200',
  auth: process.env.ELASTICSEARCH_USERNAME && process.env.ELASTICSEARCH_PASSWORD
    ? {
        username: process.env.ELASTICSEARCH_USERNAME,
        password: process.env.ELASTICSEARCH_PASSWORD,
      }
    : undefined,
  tls: process.env.ELASTICSEARCH_CA_PATH
    ? {
        ca: process.env.ELASTICSEARCH_CA_PATH,
        rejectUnauthorized: process.env.NODE_ENV === 'production',
      }
    : undefined,
  maxRetries: parseInt(process.env.ELASTICSEARCH_MAX_RETRIES || '3'),
  requestTimeout: parseInt(process.env.ELASTICSEARCH_REQUEST_TIMEOUT || '30000'),
  sniffOnStart: process.env.ELASTICSEARCH_SNIFF_ON_START === 'true',
});

export const createElasticsearchClient = (): Client => {
  const config = getElasticsearchConfig();
  const clientOptions: ClientOptions = {
    node: config.node,
    maxRetries: config.maxRetries,
    requestTimeout: config.requestTimeout,
    sniffOnStart: config.sniffOnStart,
  };

  if (config.auth) {
    clientOptions.auth = config.auth;
  }

  if (config.tls) {
    clientOptions.tls = config.tls;
  }

  return new Client(clientOptions);
};

// Index names for Orbit App
export const ELASTICSEARCH_INDICES = {
  POSTS: 'posts',
  USERS: 'users',
  HASHTAGS: 'hashtags',
  TRENDS: 'trends',
} as const;

// Index configuration
export const INDEX_CONFIGS = {
  [ELASTICSEARCH_INDICES.POSTS]: {
    settings: {
      number_of_shards: 3,
      number_of_replicas: 1,
      analysis: {
        analyzer: {
          content_analyzer: {
            type: 'custom',
            tokenizer: 'standard',
            filter: ['lowercase', 'asciifolding'],
          },
        },
      },
    },
    mappings: {
      properties: {
        id: { type: 'keyword' },
        userId: { type: 'keyword' },
        content: { 
          type: 'text',
          analyzer: 'content_analyzer',
          fields: {
            keyword: { type: 'keyword' },
          },
        },
        hashtags: { type: 'keyword' },
        createdAt: { type: 'date' },
        updatedAt: { type: 'date' },
      },
    },
  },
  [ELASTICSEARCH_INDICES.USERS]: {
    settings: {
      number_of_shards: 2,
      number_of_replicas: 1,
    },
    mappings: {
      properties: {
        id: { type: 'keyword' },
        username: { 
          type: 'text',
          fields: {
            keyword: { type: 'keyword' },
          },
        },
        email: { type: 'keyword' },
        name: { 
          type: 'text',
          fields: {
            keyword: { type: 'keyword' },
          },
        },
        bio: { type: 'text' },
        createdAt: { type: 'date' },
      },
    },
  },
};