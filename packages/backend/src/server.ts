import { createApp } from './app';
import { env } from './config/env';

const startServer = async () => {
  try {
    const app = await createApp();
    
    const server = app.listen(env.PORT, () => {
      console.log(`
        🚀 Server running in ${env.NODE_ENV} mode
        📍 Listening on port ${env.PORT}
        🔗 Health check: http://localhost:${env.PORT}/health
        ⏰ Started at: ${new Date().toISOString()}
      `);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n${signal} received, shutting down gracefully...`);
      
      server.close(async () => {
        console.log('HTTP server closed');
        
        // Close database connections
        const { disconnectDB } = await import('./config/db.config');
        const { getRedisClient } = await import('./config/redis.config');
        
        await disconnectDB();
        await getRedisClient().quit();
        
        console.log('All connections closed. Goodbye!');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();