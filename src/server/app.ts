import 'express-async-errors';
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

  // Always return JSON for unhandled API errors instead of an HTML error page.
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      const message = err instanceof Error ? err.message : '';
      if (message.includes('Appwrite is not configured')) {
        res.status(503).json({ error: 'Appwrite is not configured.' });
        return;
      }
      if (
        message.includes('api_key_invalid') ||
        message.includes('API key sent in the X-Appwrite-Key header is not valid')
      ) {
        console.error('Unhandled API error:', err);
        res.status(503).json({
          error: 'Appwrite server API key is invalid for the configured project.',
        });
        return;
      }
      console.error('Unhandled API error:', err);
      res.status(500).json({ error: 'Internal server error.' });
    },
  );

  return app;
}
