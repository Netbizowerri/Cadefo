import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApiRouter } from './src/server/routes.ts';

dotenv.config();

async function startServer() {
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

  // SEO endpoints (sitemap.xml & robots.txt)
  app.get('/robots.txt', (req, res) => {
    const host = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /business-club/account\nSitemap: ${host}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const host = `${req.protocol}://${req.get('host')}`;
    const paths = [
      '/',
      '/about',
      '/business-club',
      '/business-club/join',
      '/business-club/login',
      '/bookshop',
      '/challenge-college',
      '/chaplains',
      '/news',
      '/insurance',
      '/contact',
      '/privacy-policy',
      '/terms',
    ];
    const urls = paths
      .map(
        (p) =>
          `<url><loc>${host}${p}</loc><changefreq>weekly</changefreq><priority>${
            p === '/' ? '1.0' : '0.8'
          }</priority></url>`,
      )
      .join('');
    res.type('application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  });

  // Mount API routes
  app.use('/api', createApiRouter());

  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`CADEFO server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CADEFO server:', err);
  process.exit(1);
});
