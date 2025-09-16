import { Client } from '@elastic/elasticsearch';
import { getElasticsearchConfig } from './elasticsearch.config';

export interface ElasticsearchShardConfig {
  shards: Array<{
    shardId: number;
    node: string;
    auth?: {
      username: string;
      password: string;
    };
  }>;
  routingStrategy: 'hash' | 'random' | 'round_robin';
}

export const getElasticsearchShardConfig = (): ElasticsearchShardConfig => {
  const shardCount = parseInt(process.env.ELASTICSEARCH_SHARD_COUNT || '3');
  const shards: Array<{ shardId: number; node: string; auth?: any }> = [];

  for (let i = 0; i < shardCount; i++) {
    const node = process.env[`ELASTICSEARCH_SHARD_${i}_NODE`] 
      || process.env.ELASTICSEARCH_HOST 
      || 'http://localhost:9200';

    const auth = process.env[`ELASTICSEARCH_SHARD_${i}_USERNAME`] && process.env[`ELASTICSEARCH_SHARD_${i}_PASSWORD`]
      ? {
          username: process.env[`ELASTICSEARCH_SHARD_${i}_USERNAME`],
          password: process.env[`ELASTICSEARCH_SHARD_${i}_PASSWORD`],
        }
      : undefined;

    shards.push({ shardId: i, node, auth });
  }

  return {
    shards,
    routingStrategy: (process.env.ELASTICSEARCH_ROUTING_STRATEGY as 'hash' | 'random' | 'round_robin') || 'hash',
  };
};

export class ElasticsearchShardManager {
  private clients: Map<number, Client> = new Map();
  private config: ElasticsearchShardConfig;

  constructor() {
    this.config = getElasticsearchShardConfig();
    this.initializeClients();
  }

  private initializeClients(): void {
    this.config.shards.forEach(shard => {
      const clientOptions: any = {
        node: shard.node,
        maxRetries: 3,
        requestTimeout: 30000,
      };

      if (shard.auth) {
        clientOptions.auth = shard.auth;
      }

      this.clients.set(shard.shardId, new Client(clientOptions));
    });
  }

  getClientForShard(shardId: number): Client {
    const client = this.clients.get(shardId);
    if (!client) {
      throw new Error(`Elasticsearch client for shard ${shardId} not found`);
    }
    return client;
  }

  getShardForKey(key: string): number {
    switch (this.config.routingStrategy) {
      case 'hash':
        return this.hashKey(key) % this.config.shards.length;
      case 'random':
        return Math.floor(Math.random() * this.config.shards.length);
      case 'round_robin':
        return this.roundRobin();
      default:
        return this.hashKey(key) % this.config.shards.length;
    }
  }

  private hashKey(key: string): number {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = ((hash << 5) - hash) + key.charCodeAt(i);
      hash |= 0; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  private roundRobin(): number {
    let current = 0;
    return () => {
      const shardId = current;
      current = (current + 1) % this.config.shards.length;
      return shardId;
    };
  }()

  async healthCheck(): Promise<Map<number, boolean>> {
    const health = new Map<number, boolean>();
    
    for (const [shardId, client] of this.clients.entries()) {
      try {
        await client.ping();
        health.set(shardId, true);
      } catch (error) {
        health.set(shardId, false);
      }
    }

    return health;
  }

  async closeAll(): Promise<void> {
    for (const client of this.clients.values()) {
      await client.close();
    }
  }
}