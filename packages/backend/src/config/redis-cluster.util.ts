import { Cluster, ClusterOptions } from 'ioredis';
import { RedisConfig } from './redis.config';

export interface RedisClusterConfig {
  nodes: Array<{ host: string; port: number }>;
  options: ClusterOptions;
}

export const getRedisClusterConfig = (): RedisClusterConfig => {
  const nodes = process.env.REDIS_CLUSTER_NODES 
    ? process.env.REDIS_CLUSTER_NODES.split(',').map(node => {
        const [host, port] = node.split(':');
        return { host, port: parseInt(port || '6379') };
      })
    : [{ host: process.env.REDIS_HOST || 'localhost', port: parseInt(process.env.REDIS_PORT || '6379') }];

  return {
    nodes,
    options: {
      redisOptions: {
        password: process.env.REDIS_PASSWORD || undefined,
        db: parseInt(process.env.REDIS_DB || '0'),
        keyPrefix: process.env.REDIS_KEY_PREFIX || 'orbit:',
      },
      scaleReads: 'slave',
      clusterRetryStrategy: (times: number) => {
        const delay = Math.min(100 + times * 2, 3000);
        return delay;
      },
    },
  };
};

export const createRedisCluster = (): Cluster => {
  const config = getRedisClusterConfig();
  return new Cluster(config.nodes, config.options);
};