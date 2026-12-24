import express from 'express';
import { createApiRouter } from './routes.ts';

export function createApp() {
  const app = express();
  app.set('trust proxy', true);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.use(express.urlencoded({ extended: true }));

  // Mount API routes
  app.use('/api', createApiRouter());

  return app;
}
