import { Request, Response } from 'express';
import crypto from 'crypto';

export function extractAdminKey(req: Request, allowQueryKey: boolean): string {
  const headerKey = req.headers['x-admin-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) {
    return headerKey.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (allowQueryKey && typeof req.query.key === 'string' && req.query.key.trim()) {
    return req.query.key.trim();
  }
  return '';
}

export function verifyAdminKey(
  req: Request,
  res: Response,
  opts: { allowQueryKey?: boolean } = {}
): boolean {
  const expectedKey = process.env.ANALYTICS_ADMIN_KEY || '';
  if (!expectedKey) {
    res.status(503).json({ error: 'Analytics admin key is not configured on the server.' });
    return false;
  }

  const providedKey = extractAdminKey(req, Boolean(opts.allowQueryKey));
  const a = Buffer.from(providedKey);
  const b = Buffer.from(expectedKey);
  if (a.length === 0 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Invalid or missing Analytics Admin Key.' });
    return false;
  }
  return true;
}
