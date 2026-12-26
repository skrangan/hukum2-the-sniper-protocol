import { Router, Request } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'tiger_muthuvel_pandian_hukum_secret_key_2026_mass';

function getVisitorHash(req: Request): string {
  const xff = (req.headers['x-forwarded-for'] as string) || '';
  const ip = xff.split(',')[0].trim() || req.ip || 'unknown';
  const ua = (req.headers['user-agent'] || '').slice(0, 180);
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash('sha256')
    .update(`${ip}|${ua}|${day}|${JWT_SECRET}`)
    .digest('hex')
    .slice(0, 32);
}

function extractOptionalUserId(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id?: string };
    return decoded?.id ? String(decoded.id).slice(0, 64) : null;
  } catch {
    return null;
  }
}

export async function recordSiteEvent(params: {
  app: string;
  eventType: string;
  path?: string | null;
  meta?: Record<string, any> | null;
  userId?: string | null;
  visitorHash?: string | null;
  referrer?: string | null;
}): Promise<void> {
  try {
    const cleanApp = String(params.app || 'kash').slice(0, 40);
    const cleanType = String(params.eventType || 'event').slice(0, 64);
    const cleanPath = params.path ? String(params.path).slice(0, 200) : null;
    const cleanRef = params.referrer ? String(params.referrer).slice(0, 300) : null;
    const cleanUser = params.userId ? String(params.userId).slice(0, 64) : null;
    const cleanVisitor = params.visitorHash ? String(params.visitorHash).slice(0, 64) : null;
    const safeMeta = params.meta && typeof params.meta === 'object' ? params.meta : {};

    await query(
      `INSERT INTO public.site_events (app, event_type, path, meta, user_id, visitor_hash, referrer)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)`,
      [cleanApp, cleanType, cleanPath, JSON.stringify(safeMeta), cleanUser, cleanVisitor, cleanRef]
    );
  } catch (err) {
    console.warn('[ANALYTICS WARN] Failed to record event:', (err as Error)?.message);
  }
}

// Lightweight first-party tracking beacon
router.post('/track', async (req, res) => {
  const { app, eventType, path, meta, referrer, userId } = req.body || {};
  if (!app || !eventType) {
    return res.status(400).json({ error: 'app and eventType are required' });
  }
  const resolvedUser = extractOptionalUserId(req) || (typeof userId === 'string' ? userId.slice(0, 64) : null);
  const visitorHash = getVisitorHash(req);

  await recordSiteEvent({
    app,
    eventType,
    path,
    meta,
    userId: resolvedUser,
    visitorHash,
    referrer: referrer || (req.headers.referer as string) || null
  });

  return res.status(204).end();
});

// Public safe telemetry for kash.sh homepage
router.get('/public-stats', async (_req, res) => {
  try {
    const [usersRes, viewsRes, clearsRes, topRes] = await Promise.all([
      query('SELECT COUNT(*)::int AS cnt FROM public.profiles'),
      query("SELECT COUNT(*)::int AS cnt FROM public.site_events WHERE event_type = 'page_view'"),
      query("SELECT COUNT(*)::int AS cnt FROM public.site_events WHERE event_type = 'game_complete'"),
      query('SELECT display_name, total_aura_score FROM public.profiles ORDER BY total_aura_score DESC LIMIT 1')
    ]);

    return res.json({
      registeredUsers: usersRes.rows[0]?.cnt || 0,
      totalPageViews: viewsRes.rows[0]?.cnt || 0,
      totalGameClears: clearsRes.rows[0]?.cnt || 0,
      topOperative: topRes.rows[0] || null
    });
  } catch (err) {
    console.error('Error in /api/analytics/public-stats:', err);
    return res.status(500).json({ error: 'Failed to load public telemetry' });
  }
});

function extractAdminKey(req: Request, allowQueryKey: boolean): string {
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

function verifyAdminKey(
  req: Request,
  res: import('express').Response,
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

// Agent-readable, strictly PII-free admin signup & act-progress telemetry (protected by ANALYTICS_ADMIN_KEY header)
router.get('/signups', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (!verifyAdminKey(req, res, { allowQueryKey: false })) {
    return;
  }

  try {
    const [signupsRes, highestActRes, lastPlayedActRes, completedActsRes, progressSummaryRes] = await Promise.all([
      query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours')::int AS last_24h,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS last_7d,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS last_30d,
          MAX(created_at) AS last_signup_at
        FROM public.profiles
      `),
      query(`
        SELECT
          LEAST(GREATEST(COALESCE(highest_level_unlocked, 1), 1), 5)::int AS act,
          COUNT(*)::int AS users
        FROM public.profiles
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      query(`
        SELECT
          LEAST(GREATEST(COALESCE(last_played_level, 1), 1), 5)::int AS act,
          COUNT(*)::int AS users
        FROM public.profiles
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      query(`
        SELECT
          LEAST(GREATEST(level_number, 1), 5)::int AS act,
          COUNT(*)::int AS completions,
          COUNT(*) FILTER (WHERE stars_earned >= 3)::int AS three_star_clears
        FROM public.level_progress
        WHERE status = 'completed'
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      query(`
        SELECT
          COUNT(DISTINCT user_id)::int AS users_with_any_progress,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS total_completed_act_runs
        FROM public.level_progress
      `)
    ]);

    const s = signupsRes.rows[0] || {};
    const ps = progressSummaryRes.rows[0] || {};

    const highestMap = new Map<number, number>(
      highestActRes.rows.map((r: { act: number; users: number }) => [Number(r.act), Number(r.users)])
    );
    const lastPlayedMap = new Map<number, number>(
      lastPlayedActRes.rows.map((r: { act: number; users: number }) => [Number(r.act), Number(r.users)])
    );
    const completedMap = new Map<number, { completions: number; threeStarClears: number }>(
      completedActsRes.rows.map((r: { act: number; completions: number; three_star_clears: number }) => [
        Number(r.act),
        { completions: Number(r.completions), threeStarClears: Number(r.three_star_clears) }
      ])
    );

    const acts = [1, 2, 3, 4, 5];

    return res.json({
      asOf: new Date().toISOString(),
      timezone: 'UTC',
      scope: 'shared_kash_profiles',
      note: 'public.profiles is shared across HUKUM 2, Stocks, Mortgage, and Timer on kash.sh; actDistribution reflects HUKUM 2 progression.',
      signups: {
        total: Number(s.total || 0),
        last24h: Number(s.last_24h || 0),
        last7d: Number(s.last_7d || 0),
        last30d: Number(s.last_30d || 0),
        lastSignupAt: s.last_signup_at ? new Date(s.last_signup_at).toISOString() : null
      },
      actDistribution: {
        byHighestActUnlocked: acts.map((act) => ({ act, users: highestMap.get(act) || 0 })),
        byLastPlayedAct: acts.map((act) => ({ act, users: lastPlayedMap.get(act) || 0 })),
        completedActs: acts.map((act) => ({
          act,
          completions: completedMap.get(act)?.completions || 0,
          threeStarClears: completedMap.get(act)?.threeStarClears || 0
        })),
        usersWithAnyProgress: Number(ps.users_with_any_progress || 0),
        totalCompletedActRuns: Number(ps.total_completed_act_runs || 0)
      }
    });
  } catch (err) {
    console.error('Error in /api/analytics/signups:', err);
    return res.status(500).json({ error: 'Failed to load signup metrics' });
  }
});

// Owner analytics summary (protected by ANALYTICS_ADMIN_KEY)
router.get('/summary', async (req, res) => {
  if (!verifyAdminKey(req, res, { allowQueryKey: true })) {
    return;
  }

  try {
    const [
      overviewRes,
      byAppRes,
      dailyRes,
      topTickersRes,
      topPathsRes,
      topRefRes,
      recentUsersRes,
      pendingResetsRes
    ] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM public.site_events) AS total_events,
          (SELECT COUNT(*)::int FROM public.site_events WHERE event_type = 'page_view' AND created_at >= NOW() - INTERVAL '24 hours') AS pv_24h,
          (SELECT COUNT(*)::int FROM public.site_events WHERE event_type = 'page_view' AND created_at >= NOW() - INTERVAL '7 days') AS pv_7d,
          (SELECT COUNT(*)::int FROM public.site_events WHERE event_type = 'page_view' AND created_at >= NOW() - INTERVAL '30 days') AS pv_30d,
          (SELECT COUNT(DISTINCT visitor_hash)::int FROM public.site_events WHERE visitor_hash IS NOT NULL AND created_at >= NOW() - INTERVAL '24 hours') AS uv_24h,
          (SELECT COUNT(DISTINCT visitor_hash)::int FROM public.site_events WHERE visitor_hash IS NOT NULL AND created_at >= NOW() - INTERVAL '7 days') AS uv_7d,
          (SELECT COUNT(DISTINCT visitor_hash)::int FROM public.site_events WHERE visitor_hash IS NOT NULL AND created_at >= NOW() - INTERVAL '30 days') AS uv_30d,
          (SELECT COUNT(*)::int FROM public.profiles) AS registered_users,
          (SELECT COUNT(*)::int FROM public.profiles WHERE created_at >= NOW() - INTERVAL '7 days') AS new_users_7d,
          (SELECT COUNT(*)::int FROM public.site_events WHERE event_type = 'stock_query' AND created_at >= NOW() - INTERVAL '7 days') AS stock_queries_7d,
          (SELECT COUNT(*)::int FROM public.site_events WHERE event_type = 'option_analyze' AND created_at >= NOW() - INTERVAL '7 days') AS option_analyses_7d,
          (SELECT COUNT(*)::int FROM public.site_events WHERE event_type = 'game_complete' AND created_at >= NOW() - INTERVAL '7 days') AS game_clears_7d
      `),
      query(`
        SELECT
          app,
          COUNT(*)::int AS total_events,
          COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
          COUNT(DISTINCT visitor_hash)::int AS unique_visitors
        FROM public.site_events
        WHERE created_at >= NOW() - INTERVAL '30 days'
        GROUP BY app
        ORDER BY total_events DESC
      `),
      query(`
        SELECT
          TO_CHAR(DATE_TRUNC('day', created_at), 'YYYY-MM-DD') AS day,
          COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
          COUNT(DISTINCT visitor_hash)::int AS unique_visitors
        FROM public.site_events
        WHERE created_at >= NOW() - INTERVAL '14 days'
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      query(`
        SELECT
          UPPER(meta->>'symbol') AS symbol,
          COUNT(*)::int AS queries
        FROM public.site_events
        WHERE event_type = 'stock_query' AND meta->>'symbol' IS NOT NULL
        GROUP BY 1
        ORDER BY queries DESC
        LIMIT 10
      `),
      query(`
        SELECT
          COALESCE(path, '/') AS path,
          COUNT(*)::int AS views
        FROM public.site_events
        WHERE event_type = 'page_view'
        GROUP BY 1
        ORDER BY views DESC
        LIMIT 10
      `),
      query(`
        SELECT
          referrer,
          COUNT(*)::int AS visits
        FROM public.site_events
        WHERE referrer IS NOT NULL AND referrer <> '' AND referrer NOT LIKE '%kash.sh%'
        GROUP BY 1
        ORDER BY visits DESC
        LIMIT 8
      `),
      query(`
        SELECT
          id,
          display_name,
          email,
          total_aura_score,
          highest_level_unlocked,
          created_at,
          last_login_at
        FROM public.profiles
        ORDER BY last_login_at DESC NULLS LAST, created_at DESC
        LIMIT 20
      `),
      query(`
        SELECT
          t.id,
          p.display_name,
          p.email,
          t.code_preview,
          t.attempts,
          t.expires_at,
          t.created_at
        FROM public.password_reset_tokens t
        JOIN public.profiles p ON p.id = t.user_id
        WHERE t.used_at IS NULL AND t.expires_at > NOW()
        ORDER BY t.created_at DESC
        LIMIT 20
      `)
    ]);

    const ov = overviewRes.rows[0] || {};
    return res.json({
      overview: {
        totalEvents: ov.total_events || 0,
        pageViews24h: ov.pv_24h || 0,
        pageViews7d: ov.pv_7d || 0,
        pageViews30d: ov.pv_30d || 0,
        uniqueVisitors24h: ov.uv_24h || 0,
        uniqueVisitors7d: ov.uv_7d || 0,
        uniqueVisitors30d: ov.uv_30d || 0,
        registeredUsers: ov.registered_users || 0,
        newUsers7d: ov.new_users_7d || 0,
        stockQueries7d: ov.stock_queries_7d || 0,
        optionAnalyses7d: ov.option_analyses_7d || 0,
        gameClears7d: ov.game_clears_7d || 0
      },
      byApp: byAppRes.rows,
      dailySeries: dailyRes.rows,
      topTickers: topTickersRes.rows,
      topPaths: topPathsRes.rows,
      topReferrers: topRefRes.rows,
      recentUsers: recentUsersRes.rows,
      pendingResets: pendingResetsRes.rows
    });
  } catch (err) {
    console.error('Error in /api/analytics/summary:', err);
    return res.status(500).json({ error: 'Failed to generate analytics summary' });
  }
});

export default router;
