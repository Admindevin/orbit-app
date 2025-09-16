import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import { SimpleSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { ZipkinExporter } from '@opentelemetry/exporter-zipkin';
import { JaegerExporter } from '@opentelemetry/exporter-jaeger';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { MongoDBInstrumentation } from '@opentelemetry/instrumentation-mongodb';
import { RedisInstrumentation } from '@opentelemetry/instrumentation-redis';
import { getEnvironment } from '../config/env';
import { logger } from '../logger/logger';

const env = getEnvironment();

export class Tracing {
  private static instance: Tracing;
  private tracerProvider: NodeTracerProvider;
  private isInitialized: boolean = false;

  private constructor() {
    this.tracerProvider = new NodeTracerProvider({
      resource: new Resource({
        [SemanticResourceAttributes.SERVICE_NAME]: 'orbit-app',
        [SemanticResourceAttributes.SERVICE_VERSION]: env.APP_VERSION || '1.0.0',
        [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: env.NODE_ENV || 'development'
      })
    });
  }

  public static getInstance(): Tracing {
    if (!Tracing.instance) {
      Tracing.instance = new Tracing();
    }
    return Tracing.instance;
  }

  public initialize(): void {
    if (this.isInitialized) {
      return;
    }

    try {
      // Configure exporters based on environment
      if (env.JAEGER_URL) {
        const jaegerExporter = new JaegerExporter({
          endpoint: env.JAEGER_URL
        });
        this.tracerProvider.addSpanProcessor(new SimpleSpanProcessor(jaegerExporter));
      }

      if (env.ZIPKIN_URL) {
        const zipkinExporter = new ZipkinExporter({
          url: env.ZIPKIN_URL,
          serviceName: 'orbit-app'
        });
        this.tracerProvider.addSpanProcessor(new SimpleSpanProcessor(zipkinExporter));
      }

      // Register instrumentations
      registerInstrumentations({
        instrumentations: [
          new HttpInstrumentation(),
          new ExpressInstrumentation(),
          new MongoDBInstrumentation(),
          new RedisInstrumentation()
        ],
        tracerProvider: this.tracerProvider
      });

      // Register the provider
      this.tracerProvider.register();

      this.isInitialized = true;
      logger.info('Tracing initialized successfully');

    } catch (error) {
      logger.error('Failed to initialize tracing', error);
    }
  }

  public getTracer(name: string = 'orbit-app') {
    return this.tracerProvider.getTracer(name);
  }

  public async shutdown(): Promise<void> {
    if (this.isInitialized) {
      await this.tracerProvider.shutdown();
      this.isInitialized = false;
      logger.info('Tracing shutdown completed');
    }
  }

  public isEnabled(): boolean {
    return this.isInitialized;
  }

  // Middleware to add trace context to requests
  public traceMiddleware() {
    return (req: any, res: any, next: any) => {
      const tracer = this.getTracer();
      const span = tracer.startSpan('http_request');
      
      // Add trace context to request
      req.traceContext = {
        traceId: span.spanContext().traceId,
        spanId: span.spanContext().spanId
      };

      // Add trace headers to response
      res.setHeader('X-Trace-ID', span.spanContext().traceId);

      // End span when response finishes
      res.on('finish', () => {
        span.setAttribute('http.status_code', res.statusCode);
        span.setAttribute('http.method', req.method);
        span.setAttribute('http.route', req.route?.path || req.originalUrl);
        span.end();
      });

      next();
    };
  }

  // Create a child span
  public startSpan(name: string, parentContext?: any) {
    const tracer = this.getTracer();
    return tracer.startSpan(name, parentContext);
  }

  // Record an exception in the current span
  public recordError(error: Error, context: Record<string, any> = {}): void {
    const tracer = this.getTracer();
    const span = tracer.getCurrentSpan();
    
    if (span) {
      span.recordException(error);
      span.setStatus({ code: 2, message: error.message }); // ERROR status
      
      // Add custom attributes
      Object.entries(context).forEach(([key, value]) => {
        span.setAttribute(key, value);
      });
    }
  }

  // Add custom attributes to current span
  public setAttributes(attributes: Record<string, any>): void {
    const tracer = this.getTracer();
    const span = tracer.getCurrentSpan();
    
    if (span) {
      Object.entries(attributes).forEach(([key, value]) => {
        span.setAttribute(key, value);
      });
    }
  }

  // Create a trace context for external calls
  public getTraceContext(): { traceparent: string } {
    const tracer = this.getTracer();
    const span = tracer.getCurrentSpan();
    
    if (span) {
      const traceId = span.spanContext().traceId;
      const spanId = span.spanContext().spanId;
      const flags = span.spanContext().traceFlags.toString(16).padStart(2, '0');
      
      return {
        traceparent: `00-${traceId}-${spanId}-${flags}`
      };
    }
    
    return { traceparent: '' };
  }
}

// Singleton instance
export const tracing = Tracing.getInstance();

// Default export
export default tracing;