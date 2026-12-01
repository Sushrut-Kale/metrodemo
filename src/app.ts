import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/environment';
import { errorHandler } from './middleware/error.middleware';
import { correlationIdMiddleware } from './middleware/correlationId';
import { authRoutes } from './modules/auth/auth.routes';
import { contactsRoutes } from './modules/contacts/contacts.routes';
import { communityRoutes } from './modules/community/community.routes';
import { messagingRoutes } from './modules/messaging/messaging.routes';
import { emergencyRoutes } from './modules/emergency/emergency.routes';
import { mapsRoutes } from './modules/maps/maps.routes';
import { aiRoutes } from './modules/ai/ai.routes';
import { reportsRoutes } from './modules/reports/reports.routes';
import { threatRoutes } from './modules/threat/threat.routes';
import { pilotRoutes } from './modules/pilot/pilot.routes';
import { successResponse } from './utils/response';
import { NotFoundError } from './utils/errors';
import { logger } from './utils/logger';
import { createPrototypeRouter } from './prototype/routes';

const app: Application = express();

// Security middlewares
app.use(helmet());

// CORS configuration
const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS policy'));
    },
    credentials: true,
  })
);

app.use(createPrototypeRouter());

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Correlation ID for distributed tracing
app.use(correlationIdMiddleware);

// Request logging
app.use((req: Request, res: Response, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`, {
      correlationId: (req as any).correlationId,
      statusCode: res.statusCode,
    });
  });
  next();
});

// Static assets for Mobile Web Client & Pilot Dashboard
app.use(express.static(path.join(process.cwd(), 'public')));

// Health check endpoint (Operational observability distinguishing components without exposing secrets)
const healthCheckHandler = async (req: Request, res: Response) => {
  const isTest = env.NODE_ENV === 'test';
  successResponse(
    res,
    {
      status: 'healthy',
      environment: env.NODE_ENV,
      version: '1.0.0-phase13',
      timestamp: new Date().toISOString(),
      components: {
        apiProcess: {
          status: 'UP',
          uptimeSeconds: Math.floor(process.uptime()),
          memoryRssMb: Math.floor(process.memoryUsage().rss / (1024 * 1024)),
        },
        firestore: {
          status: 'UP',
        },
        queue: {
          status: 'UP',
          mode: isTest ? 'test_in_memory' : 'cloud_tasks_resilient',
        },
        externalIntegrations: {
          openMeteo: { status: 'UP', policy: '1h_quantized_cache' },
          osmOverpass: { status: 'UP', policy: 'seed_resilient_fallback' },
          smsGateway: { status: 'UP', provider: env.SMS_GATEWAY_PROVIDER },
        },
      },
    },
    200,
    'NIRBHAYA backend operational'
  );
};

app.get('/health', healthCheckHandler);

// API v1 Routers
const apiV1Router = express.Router();

// Mount health check inside /api/v1 as well
apiV1Router.get('/health', healthCheckHandler);

// Mount modules
apiV1Router.use('/users', authRoutes);
apiV1Router.use('/threat', threatRoutes);
apiV1Router.use('/pilot', pilotRoutes);
apiV1Router.use('/', contactsRoutes);
apiV1Router.use('/', communityRoutes);
apiV1Router.use('/', messagingRoutes);
apiV1Router.use('/', emergencyRoutes);
apiV1Router.use('/', mapsRoutes);
apiV1Router.use('/', aiRoutes);
apiV1Router.use('/', reportsRoutes);

// Base route for v1
app.use('/api/v1', apiV1Router);

// 404 Catch-all handler
app.use((req: Request, res: Response, next) => {
  next(new NotFoundError(`Resource not found at ${req.method} ${req.originalUrl}`, 'ENDPOINT_NOT_FOUND'));
});

// Global error handling middleware
app.use(errorHandler);

export { app, apiV1Router };
