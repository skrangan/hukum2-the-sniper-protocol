import { Router, Request, Response } from 'express';
import { query } from '../db.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { verifyAdminKey } from '../middleware/adminAuth.js';
import {
  buildUnsubscribeUrl,
  deriveUnsubscribeToken,
  generateOutreachTokenRecord,
  getOutreachCounts,
  getPublicSiteUrl,
  hashUnsubscribeToken,
  normalizeConsentSource,
  sanitizeProfile
} from '../utils/outreach.js';

const router = Router();

const UNSUBSCRIBED_MESSAGE =
  'Your email preferences have been updated. You will not receive new game or level announcement emails from kash.sh.';

function applyNoStoreHeaders(res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function wantsJsonResponse(req: Request): boolean {
  if (req.query.format === 'json') return true;
  if (req.is('application/json')) return true;
  const accept = String(req.headers.accept || '').toLowerCase();
  if (accept.includes('application/json') && !accept.includes('text/html')) {
    return true;
  }
  if (req.method === 'POST' && !accept.includes('text/html')) {
    return true;
  }
  return false;
}

function renderUnsubscribeHtml(title: string, message: string): string {
  const homeUrl = getPublicSiteUrl();
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${title} — kash.sh</title>
  <style>
    :root { color-scheme: dark; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: #0b0f19;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      max-width: 440px;
      width: 100%;
      background: #111827;
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
    }
    .eyebrow {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #fbbf24;
      margin: 0 0 8px;
    }
    h1 {
      margin: 0 0 12px;
      font-size: 22px;
      line-height: 1.25;
      color: #ffffff;
    }
    p {
      margin: 0 0 20px;
      font-size: 14px;
      line-height: 1.6;
      color: #cbd5e1;
    }
    a.btn {
      display: inline-block;
      padding: 10px 18px;
      border-radius: 10px;
      background: #f59e0b;
      color: #0f172a;
      font-weight: 700;
      font-size: 14px;
      text-decoration: none;
    }
    a.btn:hover { background: #fbbf24; }
  </style>
</head>
<body>
  <main class="card">
    <p class="eyebrow">kash.sh Email Preferences</p>
    <h1>${title}</h1>
    <p>${message}</p>
    <a class="btn" href="${homeUrl}/">Return to kash.sh</a>
  </main>
</body>
</html>`;
}

function extractUnsubscribeToken(req: Request): string {
  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  if (req.body && typeof req.body === 'object' && typeof req.body.token === 'string' && req.body.token.trim()) {
    return req.body.token.trim();
  }
  return '';
}

/**
 * Public, idempotent one-click unsubscribe handler supporting:
 *   - GET /api/outreach/unsubscribe?token=<TOKEN>
 *   - POST /api/outreach/unsubscribe?token=<TOKEN> (including RFC 8058 List-Unsubscribe=One-Click)
 *   - POST /api/outreach/unsubscribe with JSON { "token": "<TOKEN>" } or form token=<TOKEN>
 * Never reveals whether an email or token exists and never logs tokens or emails.
 */
async function handleUnsubscribe(req: Request, res: Response) {
  applyNoStoreHeaders(res);

  const token = extractUnsubscribeToken(req);
  if (!token) {
    const missingMsg = 'A valid unsubscribe link is required to update email preferences.';
    if (wantsJsonResponse(req)) {
      return res.status(400).json({ ok: false, error: missingMsg });
    }
    return res
      .status(400)
      .type('text/html; charset=utf-8')
      .send(renderUnsubscribeHtml('Missing Unsubscribe Link', missingMsg));
  }

  try {
    if (token.length <= 512) {
      const tokenHash = hashUnsubscribeToken(token);
      await query(
        `UPDATE public.profiles
         SET
           outreach_consent = FALSE,
           outreach_unsubscribed_at = COALESCE(outreach_unsubscribed_at, NOW())
         WHERE outreach_unsubscribe_token_hash = $1`,
        [tokenHash]
      );
    }

    if (wantsJsonResponse(req)) {
      return res.status(200).json({
        ok: true,
        unsubscribed: true,
        message: UNSUBSCRIBED_MESSAGE
      });
    }

    return res
      .status(200)
      .type('text/html; charset=utf-8')
      .send(renderUnsubscribeHtml('Unsubscribed', UNSUBSCRIBED_MESSAGE));
  } catch {
    console.error('Error in /api/outreach/unsubscribe: database update failed');
    const errMsg = 'Unable to update email preferences right now. Please try again shortly.';
    if (wantsJsonResponse(req)) {
      return res.status(500).json({ ok: false, error: errMsg });
    }
    return res
      .status(500)
      .type('text/html; charset=utf-8')
      .send(renderUnsubscribeHtml('Temporary Error', errMsg));
  }
}

router.get('/unsubscribe', handleUnsubscribe);
router.post('/unsubscribe', handleUnsubscribe);

/**
 * Authenticated member preference update (allows signed-in users to opt in or withdraw consent).
 */
router.post('/preference', authMiddleware, async (req: AuthenticatedRequest, res) => {
  applyNoStoreHeaders(res);

  const userId = req.user!.id;
  if (typeof req.body?.outreachConsent !== 'boolean') {
    return res.status(400).json({ error: 'outreachConsent must be a boolean.' });
  }

  const wantsConsent = req.body.outreachConsent === true;
  const source = normalizeConsentSource(req.body?.outreachSource, req.body?.sourceApp, 'hukum2_profile');

  try {
    const existingRes = await query(
      'SELECT id, outreach_token_nonce, outreach_unsubscribe_token_hash FROM public.profiles WHERE id = $1',
      [userId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const existing = existingRes.rows[0];
    let updatedRes;

    if (wantsConsent) {
      let nonce: string = existing.outreach_token_nonce;
      let tokenHash: string = existing.outreach_unsubscribe_token_hash;

      if (!nonce || !tokenHash) {
        const pair = generateOutreachTokenRecord(userId);
        nonce = pair.nonce;
        tokenHash = pair.tokenHash;
      }

      updatedRes = await query(
        `UPDATE public.profiles
         SET
           outreach_consent = TRUE,
           outreach_consented_at = NOW(),
           outreach_consent_source = $2,
           outreach_unsubscribed_at = NULL,
           outreach_token_nonce = $3,
           outreach_unsubscribe_token_hash = $4
         WHERE id = $1
         RETURNING *`,
        [userId, source, nonce, tokenHash]
      );
    } else {
      updatedRes = await query(
        `UPDATE public.profiles
         SET
           outreach_consent = FALSE,
           outreach_unsubscribed_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [userId]
      );
    }

    return res.json({
      ok: true,
      profile: sanitizeProfile(updatedRes.rows[0])
    });
  } catch {
    console.error('Error in /api/outreach/preference: failed to update preference');
    return res.status(500).json({ error: 'Failed to update email preference.' });
  }
});

/**
 * Admin-only, strictly PII-free outreach consent counts (protected by ANALYTICS_ADMIN_KEY header).
 */
router.get('/stats', async (req, res) => {
  applyNoStoreHeaders(res);

  if (!verifyAdminKey(req, res, { allowQueryKey: false })) {
    return;
  }

  try {
    const outreach = await getOutreachCounts();
    return res.json({
      asOf: new Date().toISOString(),
      timezone: 'UTC',
      scope: 'shared_kash_profiles',
      containsPii: false,
      outreach,
      definitions: {
        consented: 'outreach_consent = TRUE AND outreach_unsubscribed_at IS NULL',
        notConsented: 'outreach_consent = FALSE AND outreach_unsubscribed_at IS NULL',
        unsubscribed: 'outreach_consent = FALSE AND outreach_unsubscribed_at IS NOT NULL'
      }
    });
  } catch {
    console.error('Error in /api/outreach/stats: query failed');
    return res.status(500).json({ error: 'Failed to load outreach statistics' });
  }
});

/**
 * Admin-only, PII-bearing export of ONLY currently consented, non-unsubscribed users.
 * Protected by ANALYTICS_ADMIN_KEY header (x-admin-key or Authorization: Bearer; no query-string key).
 * Includes per-user unsubscribeUrl derived in memory from per-user nonce + server secret (raw tokens
 * are never stored in PostgreSQL and never logged).
 */
router.get('/export', async (req, res) => {
  applyNoStoreHeaders(res);

  if (!verifyAdminKey(req, res, { allowQueryKey: false })) {
    return;
  }

  try {
    const consentedRes = await query(`
      SELECT
        id,
        email,
        outreach_consented_at,
        outreach_consent_source,
        outreach_token_nonce,
        outreach_unsubscribe_token_hash
      FROM public.profiles
      WHERE outreach_consent = TRUE
        AND outreach_unsubscribed_at IS NULL
        AND email IS NOT NULL
        AND email NOT LIKE '%@hukum2.local'
      ORDER BY outreach_consented_at ASC NULLS LAST, id ASC
    `);

    const recipients: Array<{
      email: string;
      consentedAt: string | null;
      consentSource: string | null;
      unsubscribeUrl: string;
    }> = [];

    for (const row of consentedRes.rows) {
      let nonce: string | null = row.outreach_token_nonce || null;
      let tokenHash: string | null = row.outreach_unsubscribe_token_hash || null;
      let token = '';

      if (nonce && tokenHash) {
        const candidate = deriveUnsubscribeToken(row.id, nonce);
        if (hashUnsubscribeToken(candidate) === tokenHash) {
          token = candidate;
        }
      }

      if (!token) {
        const fresh = generateOutreachTokenRecord(row.id);
        nonce = fresh.nonce;
        tokenHash = fresh.tokenHash;
        await query(
          `UPDATE public.profiles
           SET outreach_token_nonce = $2, outreach_unsubscribe_token_hash = $3
           WHERE id = $1`,
          [row.id, nonce, tokenHash]
        );
        token = deriveUnsubscribeToken(row.id, nonce);
      }

      recipients.push({
        email: row.email,
        consentedAt: row.outreach_consented_at ? new Date(row.outreach_consented_at).toISOString() : null,
        consentSource: row.outreach_consent_source || null,
        unsubscribeUrl: buildUnsubscribeUrl(token)
      });
    }

    return res.json({
      asOf: new Date().toISOString(),
      timezone: 'UTC',
      scope: 'consented_active_only',
      containsPii: true,
      warning: 'PII-bearing admin export. Do not cache, log, or expose publicly.',
      unsubscribeUrlFormat: `${getPublicSiteUrl()}/api/outreach/unsubscribe?token=<PER_USER_TOKEN>`,
      listUnsubscribePostHeader: 'List-Unsubscribe=One-Click',
      count: recipients.length,
      recipients
    });
  } catch {
    console.error('Error in /api/outreach/export: export query failed');
    return res.status(500).json({ error: 'Failed to export consented recipients' });
  }
});

export default router;
