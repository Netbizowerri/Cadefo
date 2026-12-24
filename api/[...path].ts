import type { Request, Response } from 'express';
import { createApp } from '../src/server/app.ts';

const app = createApp();

export default function handler(req: Request, res: Response): void {
  // Vercel's catch-all function can receive the path without the /api prefix.
  if (req.url && !req.url.startsWith('/api')) {
    const suffix = req.url.startsWith('/') ? req.url : `/${req.url}`;
    req.url = `/api${suffix}`;
  }
  app(req, res);
}
