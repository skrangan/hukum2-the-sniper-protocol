import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { query } from '../db.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { recordSiteEvent } from './analytics.js';
import {
  generateOutreachTokenRecord,
  normalizeConsentSource,
  sanitizeProfile
} from '../utils/outreach.js';

const router = Router();
const googleClient = new OAuth2Client();
const JWT_SECRET = process.env.JWT_SECRET || 'tiger_muthuvel_pandian_hukum_secret_key_2026_mass';

function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendPasswordResetEmail(toEmail: string, displayName: string, code: string): Promise<boolean> {
  if (!isSmtpConfigured()) return false;
  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    const fromAddr = process.env.SMTP_FROM || process.env.SMTP_USER!;
    await transporter.sendMail({
      from: `kash.sh Security <${fromAddr}>`,
      to: toEmail,
      subject: 'Your kash.sh Passcode Reset Code',
      text: `Hi ${displayName || 'Member'},\n\nYour 6-digit kash.sh passcode reset code is: ${code}\n\nThis code expires in 15 minutes. If you did not request a reset, you can safely ignore this message.`
    });
    return true;
  } catch (err) {
    console.error('SMTP delivery failed; falling back to admin dashboard queue:', err);
    return false;
  }
}

// Google OAuth Sign-In Endpoint
router.post('/google', async (req, res) => {
  try {
    const { credential, outreachConsent, outreachSource, sourceApp } = req.body;
    if (!credential) {
      return res.status(400).json({ error: 'Missing credential parameter' });
    }

    // Verify Google ID Token (with fallback for demo/testing mode)
    let payload;
    try {
      if (typeof credential === 'string' && credential.startsWith('demo_google:')) {
        const parts = credential.split(':');
        payload = {
          sub: parts[1] || 'demo_sub_123',
          email: parts[2] || 'superstar.rajini@gmail.com',
          name: parts[3] || 'Muthuvel Pandian (Google)',
          picture: 'https://api.dicebear.com/7.x/bottts/svg?seed=tiger_google'
        };
      } else {
        const ticket = await googleClient.verifyIdToken({
          idToken: credential,
          audience: process.env.VITE_GOOGLE_CLIENT_ID || undefined
        });
        payload = ticket.getPayload();
      }
    } catch (err: any) {
      console.warn('Google token verification failed:', err.message);
      return res.status(401).json({ error: 'Failed to verify Google token: ' + (err.message || 'Unknown error') });
    }

    if (!payload || !payload.sub || !payload.email) {
      return res.status(400).json({ error: 'Incomplete Google profile payload' });
    }

    const cleanEmail = payload.email.trim().toLowerCase();
    const displayName = payload.name || 'Tiger Recruit';
    const avatarUrl = payload.picture || '';
    const explicitOptIn = outreachConsent === true;
    const cleanConsentSource = normalizeConsentSource(outreachSource, sourceApp, 'hukum2_google_signup');

    // Avoid email unique constraint conflict if an account already exists with this email
    const existingByEmail = await query(
      'SELECT id, outreach_consent, outreach_token_nonce, outreach_unsubscribe_token_hash FROM public.profiles WHERE LOWER(email) = $1',
      [cleanEmail]
    );
    const existingUser = existingByEmail.rows[0] || null;
    const userId = existingUser?.id || `g_${payload.sub}`;

    if (existingUser) {
      // Preserve existing consent on re-login; only grant consent if explicitly opted in while currently not opted in.
      if (explicitOptIn && !existingUser.outreach_consent) {
        let nonce: string = existingUser.outreach_token_nonce;
        let tokenHash: string = existingUser.outreach_unsubscribe_token_hash;
        if (!nonce || !tokenHash) {
          const pair = generateOutreachTokenRecord(userId);
          nonce = pair.nonce;
          tokenHash = pair.tokenHash;
        }
        await query(`
          UPDATE public.profiles SET
            display_name = $1,
            avatar_url = $2,
            last_login_at = NOW(),
            outreach_consent = TRUE,
            outreach_consented_at = NOW(),
            outreach_consent_source = $3,
            outreach_unsubscribed_at = NULL,
            outreach_token_nonce = $4,
            outreach_unsubscribe_token_hash = $5
          WHERE id = $6;
        `, [displayName, avatarUrl, cleanConsentSource, nonce, tokenHash, userId]);
      } else {
        await query(`
          UPDATE public.profiles SET
            display_name = $1,
            avatar_url = $2,
            last_login_at = NOW()
          WHERE id = $3;
        `, [displayName, avatarUrl, userId]);
      }
    } else if (explicitOptIn) {
      const { nonce, tokenHash } = generateOutreachTokenRecord(userId);
      await query(`
        INSERT INTO public.profiles (
          id, email, display_name, avatar_url, last_login_at,
          outreach_consent, outreach_consented_at, outreach_consent_source,
          outreach_unsubscribed_at, outreach_token_nonce, outreach_unsubscribe_token_hash
        )
        VALUES ($1, $2, $3, $4, NOW(), TRUE, NOW(), $5, NULL, $6, $7)
        ON CONFLICT (id) DO UPDATE SET
          email = EXCLUDED.email,
          display_name = EXCLUDED.display_name,
          avatar_url = EXCLUDED.avatar_url,
          last_login_at = NOW();
      `, [userId, cleanEmail, displayName, avatarUrl, cleanConsentSource, nonce, tokenHash]);
    } else {
      await query(`
        INSERT INTO public.profiles (id, email, display_name, avatar_url, last_login_at, outreach_consent)
        VALUES ($1, $2, $3, $4, NOW(), FALSE)
        ON CONFLICT (id) DO UPDATE SET
          email = EXCLUDED.email,
          display_name = EXCLUDED.display_name,
          avatar_url = EXCLUDED.avatar_url,
          last_login_at = NOW();
      `, [userId, cleanEmail, displayName, avatarUrl]);
    }

    // Ensure player_unlocks record exists
    await query(`
      INSERT INTO public.player_unlocks (user_id)
      VALUES ($1)
      ON CONFLICT (user_id) DO NOTHING;
    `, [userId]);

    // Issue JWT Token
    const sessionToken = jwt.sign(
      { id: userId, email: cleanEmail, displayName, avatarUrl },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Fetch complete profile + progress
    const profileRes = await query('SELECT * FROM public.profiles WHERE id = $1', [userId]);
    const progressRes = await query(
      'SELECT * FROM public.level_progress WHERE user_id = $1 ORDER BY level_number ASC',
      [userId]
    );

    return res.json({
      token: sessionToken,
      profile: sanitizeProfile(profileRes.rows[0]),
      progress: progressRes.rows
    });
  } catch (err: any) {
    console.error('Error in /api/auth/google:', err);
    return res.status(500).json({ error: 'Internal server error during Google sign-in' });
  }
});

// Operative Sign-Up with Email & Passcode
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName, outreachConsent, outreachSource, sourceApp } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'A valid operative email address is required.' });
    }
    if (!password || password.length < 4) {
      return res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = (displayName || cleanEmail.split('@')[0]).trim();

    // Check if user already exists (never modify existing consent on duplicate registration attempt)
    const existing = await query('SELECT id FROM public.profiles WHERE LOWER(email) = $1', [cleanEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An operative account with this email already exists. Please sign in.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const storedPassword = `${salt}:${hash}`;
    const userId = `u_${crypto.randomBytes(8).toString('hex')}`;
    const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanEmail}`;

    const explicitOptIn = outreachConsent === true;
    const cleanApp = typeof sourceApp === 'string' && sourceApp.trim() ? sourceApp.trim() : 'hukum2';

    if (explicitOptIn) {
      const cleanConsentSource = normalizeConsentSource(outreachSource, cleanApp, 'hukum2_signup');
      const { nonce, tokenHash } = generateOutreachTokenRecord(userId);
      await query(`
        INSERT INTO public.profiles (
          id, email, display_name, password_hash, avatar_url,
          highest_level_unlocked, last_played_level, last_login_at,
          outreach_consent, outreach_consented_at, outreach_consent_source,
          outreach_unsubscribed_at, outreach_token_nonce, outreach_unsubscribe_token_hash
        )
        VALUES ($1, $2, $3, $4, $5, 1, 1, NOW(), TRUE, NOW(), $6, NULL, $7, $8)
      `, [userId, cleanEmail, cleanName, storedPassword, avatarUrl, cleanConsentSource, nonce, tokenHash]);
    } else {
      await query(`
        INSERT INTO public.profiles (
          id, email, display_name, password_hash, avatar_url,
          highest_level_unlocked, last_played_level, last_login_at,
          outreach_consent
        )
        VALUES ($1, $2, $3, $4, $5, 1, 1, NOW(), FALSE)
      `, [userId, cleanEmail, cleanName, storedPassword, avatarUrl]);
    }

    await query(`
      INSERT INTO public.player_unlocks (user_id)
      VALUES ($1)
      ON CONFLICT (user_id) DO NOTHING;
    `, [userId]);

    const sessionToken = jwt.sign(
      { id: userId, email: cleanEmail, displayName: cleanName, avatarUrl },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const profileRes = await query('SELECT * FROM public.profiles WHERE id = $1', [userId]);

    recordSiteEvent({
      app: cleanApp,
      eventType: 'auth_register',
      path: req.headers.referer || '/api/auth/register',
      meta: { displayName: cleanName, outreachConsent: explicitOptIn },
      userId,
      referrer: (req.headers.referer as string) || null
    });

    return res.json({
      token: sessionToken,
      profile: sanitizeProfile(profileRes.rows[0]),
      progress: []
    });
  } catch (err: any) {
    console.error('Error in /api/auth/register:', err);
    return res.status(500).json({ error: 'Registration failed: ' + (err.message || 'Database error') });
  }
});

// Operative Sign-In with Email & Passcode
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and passcode are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRes = await query('SELECT * FROM public.profiles WHERE LOWER(email) = $1', [cleanEmail]);
    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'No operative dossier found with this email. Please sign up.' });
    }

    const user = userRes.rows[0];

    // Check if user is a Google-only user with no password
    if (!user.password_hash) {
      return res.status(401).json({
        error: 'This dossier is linked with Google Sign-In. Please click "Continue with Google".'
      });
    }

    const [salt, expectedHash] = user.password_hash.split(':');
    const computedHash = crypto.scryptSync(password, salt, 64).toString('hex');
    const expectedBuf = Buffer.from(expectedHash || '', 'hex');
    const computedBuf = Buffer.from(computedHash, 'hex');
    if (expectedBuf.length === 0 || expectedBuf.length !== computedBuf.length || !crypto.timingSafeEqual(expectedBuf, computedBuf)) {
      return res.status(401).json({ error: 'Incorrect passcode. Verification failed.' });
    }

    await query('UPDATE public.profiles SET last_login_at = NOW() WHERE id = $1', [user.id]);

    const sessionToken = jwt.sign(
      { id: user.id, email: user.email, displayName: user.display_name, avatarUrl: user.avatar_url },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const progressRes = await query(
      'SELECT * FROM public.level_progress WHERE user_id = $1 ORDER BY level_number ASC',
      [user.id]
    );

    recordSiteEvent({
      app: (req.body?.sourceApp as string) || 'hukum2',
      eventType: 'auth_login',
      path: req.headers.referer || '/api/auth/login',
      userId: user.id,
      referrer: (req.headers.referer as string) || null
    });

    return res.json({
      token: sessionToken,
      profile: sanitizeProfile(user),
      progress: progressRes.rows
    });
  } catch (err: any) {
    console.error('Error in /api/auth/login:', err);
    return res.status(500).json({ error: 'Authentication failed: ' + (err.message || 'Server error') });
  }
});

// Instant Guest Sign-In Endpoint (For quick play & testing)
router.post('/guest', async (req, res) => {
  try {
    const requestedId = req.body.guestId;
    const guestId = requestedId || `guest_${Math.random().toString(36).substring(2, 10)}`;
    const email = `${guestId}@hukum2.local`;
    const displayName = `Recruit ${guestId.substring(6, 10).toUpperCase()}`;
    const avatarUrl = 'https://api.dicebear.com/7.x/bottts/svg?seed=' + guestId;

    await query(`
      INSERT INTO public.profiles (id, email, display_name, avatar_url, last_login_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (id) DO UPDATE SET
        last_login_at = NOW();
    `, [guestId, email, displayName, avatarUrl]);

    await query(`
      INSERT INTO public.player_unlocks (user_id)
      VALUES ($1)
      ON CONFLICT (user_id) DO NOTHING;
    `, [guestId]);

    const sessionToken = jwt.sign(
      { id: guestId, email, displayName, avatarUrl },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const profileRes = await query('SELECT * FROM public.profiles WHERE id = $1', [guestId]);

    return res.json({
      token: sessionToken,
      profile: sanitizeProfile(profileRes.rows[0])
    });
  } catch (err: any) {
    console.error('Error in /api/auth/guest:', err);
    return res.status(500).json({ error: 'Failed to create guest session' });
  }
});

// Get Current Profile & Progress
router.get('/me', authMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const profileRes = await query('SELECT * FROM public.profiles WHERE id = $1', [userId]);
    if (profileRes.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const progressRes = await query(
      'SELECT * FROM public.level_progress WHERE user_id = $1 ORDER BY level_number ASC',
      [userId]
    );

    const unlocksRes = await query(
      'SELECT * FROM public.player_unlocks WHERE user_id = $1',
      [userId]
    );

    return res.json({
      profile: sanitizeProfile(profileRes.rows[0]),
      progress: progressRes.rows,
      unlocks: unlocksRes.rows[0] || null
    });
  } catch (err) {
    console.error('Error in /api/auth/me:', err);
    return res.status(500).json({ error: 'Failed to retrieve profile data' });
  }
});

// Request 6-digit password reset code (shared across kash.sh apps)
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid registered email address.' });
    }

    const smtpConfigured = isSmtpConfigured();
    const userRes = await query(
      'SELECT id, email, display_name FROM public.profiles WHERE LOWER(email) = $1',
      [email]
    );

    if (userRes.rows.length > 0) {
      const user = userRes.rows[0];
      const code = String(crypto.randomInt(100000, 1000000));
      const codeHash = crypto.createHash('sha256').update(`${user.id}:${code}`).digest('hex');

      await query(
        'UPDATE public.password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
        [user.id]
      );

      const emailed = await sendPasswordResetEmail(user.email, user.display_name, code);
      const preview = emailed ? null : code;

      await query(
        `INSERT INTO public.password_reset_tokens (user_id, code_hash, code_preview, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '15 minutes')`,
        [user.id, codeHash, preview]
      );

      recordSiteEvent({
        app: (req.body?.sourceApp as string) || 'hukum2',
        eventType: 'auth_forgot_password',
        path: req.headers.referer || '/api/auth/forgot-password',
        userId: user.id,
        referrer: (req.headers.referer as string) || null
      });
    }

    return res.json({
      ok: true,
      delivery: smtpConfigured ? 'email' : 'admin_assisted',
      message: smtpConfigured
        ? 'If an account exists for that email, a 6-digit reset code has been sent.'
        : 'Reset request logged (15m expiry). Enter the 6-digit reset code from the kash.sh admin dashboard (or email if SMTP is enabled).'
    });
  } catch (err: any) {
    console.error('Error in /api/auth/forgot-password:', err);
    return res.status(500).json({ error: 'Unable to process reset request right now.' });
  }
});

// Verify 6-digit code and set new passcode
router.post('/reset-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Enter the 6-digit numeric reset code.' });
    }
    if (newPassword.length < 4) {
      return res.status(400).json({ error: 'New passcode must be at least 4 characters.' });
    }

    const userRes = await query(
      'SELECT * FROM public.profiles WHERE LOWER(email) = $1',
      [email]
    );
    if (userRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or reset code.' });
    }

    const user = userRes.rows[0];
    const tokenRes = await query(
      `SELECT * FROM public.password_reset_tokens
       WHERE user_id = $1 AND used_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [user.id]
    );

    if (tokenRes.rows.length === 0) {
      return res.status(400).json({ error: 'No active reset request found. Request a new code.' });
    }

    const tok = tokenRes.rows[0];
    if (new Date(tok.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new code.' });
    }
    if (Number(tok.attempts || 0) >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new reset code.' });
    }

    const expectedBuf = Buffer.from(tok.code_hash || '', 'hex');
    const computedBuf = crypto.createHash('sha256').update(`${user.id}:${code}`).digest();
    if (expectedBuf.length === 0 || expectedBuf.length !== computedBuf.length || !crypto.timingSafeEqual(expectedBuf, computedBuf)) {
      await query('UPDATE public.password_reset_tokens SET attempts = attempts + 1 WHERE id = $1', [tok.id]);
      return res.status(400).json({ error: 'Incorrect reset code. Please check and try again.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
    const storedPassword = `${salt}:${hash}`;

    await query(
      'UPDATE public.profiles SET password_hash = $1, last_login_at = NOW() WHERE id = $2',
      [storedPassword, user.id]
    );
    await query(
      'UPDATE public.password_reset_tokens SET used_at = NOW(), code_preview = NULL WHERE id = $1',
      [tok.id]
    );

    const updatedRes = await query('SELECT * FROM public.profiles WHERE id = $1', [user.id]);
    const updatedUser = updatedRes.rows[0];

    const sessionToken = jwt.sign(
      { id: updatedUser.id, email: updatedUser.email, displayName: updatedUser.display_name, avatarUrl: updatedUser.avatar_url },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const progressRes = await query(
      'SELECT * FROM public.level_progress WHERE user_id = $1 ORDER BY level_number ASC',
      [updatedUser.id]
    );

    recordSiteEvent({
      app: (req.body?.sourceApp as string) || 'hukum2',
      eventType: 'auth_reset_password',
      path: req.headers.referer || '/api/auth/reset-password',
      userId: updatedUser.id,
      referrer: (req.headers.referer as string) || null
    });

    return res.json({
      token: sessionToken,
      profile: sanitizeProfile(updatedUser),
      progress: progressRes.rows
    });
  } catch (err: any) {
    console.error('Error in /api/auth/reset-password:', err);
    return res.status(500).json({ error: 'Failed to reset passcode.' });
  }
});

export default router;
