import crypto from 'crypto';
import { query } from '../db.js';

const DEFAULT_FALLBACK_SECRET = 'tiger_muthuvel_pandian_hukum_secret_key_2026_mass';
const DEFAULT_PUBLIC_SITE_URL = 'https://kash.sh';

function getOutreachTokenSecret(): string {
  return process.env.OUTREACH_TOKEN_SECRET || process.env.JWT_SECRET || DEFAULT_FALLBACK_SECRET;
}

export function getPublicSiteUrl(): string {
  return (process.env.PUBLIC_SITE_URL || DEFAULT_PUBLIC_SITE_URL).replace(/\/+$/, '');
}

/**
 * Strip sensitive credential and internal outreach token fields before returning a profile row to clients.
 */
export function sanitizeProfile<T extends Record<string, any> | null | undefined>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  const {
    password_hash: _pw,
    outreach_token_nonce: _nonce,
    outreach_unsubscribe_token_hash: _hash,
    ...safe
  } = row;
  return safe as T;
}

/**
 * Normalize consent source identifiers (e.g. hukum2_signup, stocks_signup, mortgage_signup, timer_signup).
 */
export function normalizeConsentSource(
  rawSource?: unknown,
  sourceApp?: unknown,
  fallback = 'hukum2_signup'
): string {
  const candidate =
    typeof rawSource === 'string' && rawSource.trim()
      ? rawSource.trim()
      : typeof sourceApp === 'string' && sourceApp.trim()
      ? `${sourceApp.trim()}_signup`
      : fallback;

  const cleaned = candidate
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);

  return cleaned || fallback;
}

/**
 * Generate a 192-bit random per-user nonce. Combined with the server-only secret via HMAC-SHA256,
 * this derives an unguessable per-user unsubscribe token without ever storing plaintext tokens in PostgreSQL.
 */
export function generateOutreachNonce(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function deriveUnsubscribeToken(userId: string, nonce: string): string {
  const idPart = Buffer.from(userId, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOutreachTokenSecret())
    .update(`unsub:v1:${userId}:${nonce}`)
    .digest('base64url');
  return `v1.${idPart}.${sig}`;
}

export function hashUnsubscribeToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateOutreachTokenRecord(userId: string): {
  nonce: string;
  tokenHash: string;
} {
  const nonce = generateOutreachNonce();
  const token = deriveUnsubscribeToken(userId, nonce);
  const tokenHash = hashUnsubscribeToken(token);
  return { nonce, tokenHash };
}

export function buildUnsubscribeUrl(token: string): string {
  return `${getPublicSiteUrl()}/api/outreach/unsubscribe?token=${encodeURIComponent(token)}`;
}

export interface OutreachCounts {
  totalProfiles: number;
  consented: number;
  notConsented: number;
  unsubscribed: number;
  consentedLast24h: number;
  consentedLast7d: number;
}

/**
 * Strictly PII-free aggregate outreach consent counts across public.profiles.
 * Partitions totalProfiles into mutually exclusive buckets:
 *   consented + notConsented + unsubscribed === totalProfiles
 */
export async function getOutreachCounts(): Promise<OutreachCounts> {
  const res = await query(`
    SELECT
      COUNT(*)::int AS total_profiles,
      COUNT(*) FILTER (WHERE outreach_consent = TRUE AND outreach_unsubscribed_at IS NULL)::int AS consented,
      COUNT(*) FILTER (WHERE outreach_consent = FALSE AND outreach_unsubscribed_at IS NULL)::int AS not_consented,
      COUNT(*) FILTER (WHERE outreach_unsubscribed_at IS NOT NULL AND outreach_consent = FALSE)::int AS unsubscribed,
      COUNT(*) FILTER (
        WHERE outreach_consent = TRUE
          AND outreach_unsubscribed_at IS NULL
          AND outreach_consented_at >= NOW() - INTERVAL '24 hours'
      )::int AS consented_last_24h,
      COUNT(*) FILTER (
        WHERE outreach_consent = TRUE
          AND outreach_unsubscribed_at IS NULL
          AND outreach_consented_at >= NOW() - INTERVAL '7 days'
      )::int AS consented_last_7d
    FROM public.profiles
  `);

  const row = res.rows[0] || {};
  return {
    totalProfiles: Number(row.total_profiles || 0),
    consented: Number(row.consented || 0),
    notConsented: Number(row.not_consented || 0),
    unsubscribed: Number(row.unsubscribed || 0),
    consentedLast24h: Number(row.consented_last_24h || 0),
    consentedLast7d: Number(row.consented_last_7d || 0)
  };
}
