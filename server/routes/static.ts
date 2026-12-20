import express from 'express';
import path from 'path';

const MISSING_ASSET_RE = /\.(?:png|jpe?g|gif|webp|svg|pdf|ico|woff2?|ttf|map)$/i;

/**
 * مسارات الإنتاج للملفات الثابتة مع إرجاع 404 صريح لـ /api/* والأصول الثابتة المفقودة
 * (مستخرجة من server.ts — Sprint 4B Slice 3).
 */
export function registerProductionStaticRoutes(app: express.Express, distPath: string): void {
  app.use(
    express.static(distPath, {
      setHeaders: (res) => {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      },
    })
  );
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'المسار البرمجي غير موجود.' });
  });
  app.get('*', (req, res) => {
    if (MISSING_ASSET_RE.test(req.path)) {
      res.status(404).end();
      return;
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}
