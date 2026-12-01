import { request } from 'node:https';
import type { RequestHandler } from 'express';

export function springProxy(origin: string): RequestHandler {
  const backend = new URL(origin);
  if (backend.protocol !== 'https:') throw new Error('SPRING_API_ORIGIN requires HTTPS');

  return (req, res, next) => {
    const route = req.path;
    if (route.startsWith('/api/ai/') ||
        !(route.startsWith('/api/') || route === '/admin/usuarios' || route.startsWith('/admin/usuarios/'))) {
      return next();
    }

    const upstream = request({
      hostname: backend.hostname,
      port: backend.port || 443,
      path: req.originalUrl,
      method: req.method,
      headers: { ...req.headers, host: backend.host, connection: 'close' },
    }, (response) => {
      res.writeHead(response.statusCode ?? 502, response.headers);
      response.on('error', () => res.destroy());
      response.pipe(res);
    });
    upstream.setTimeout(90000, () => upstream.destroy(new Error('Spring timeout')));
    upstream.on('error', () => {
      if (res.headersSent) return res.destroy();
      res.status(502).json({ mensaje: 'El backend de VetSoft no está disponible.' });
    });
    res.on('close', () => { if (!res.writableEnded) upstream.destroy(); });
    req.pipe(upstream);
  };
}
