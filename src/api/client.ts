// Frontend API Client for communicating with Self-Hosted Express + PostgreSQL API

const API_BASE = `${import.meta.env.BASE_URL}api`;

async function parseJsonSafe(res: Response) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(res.ok ? 'Invalid server response' : `Request failed (${res.status})`);
  }
}

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string;
  preferred_subtitle_mode: string;
  total_aura_score: string | number;
  highest_level_unlocked: number;
  last_played_level?: number;
  outreach_consent?: boolean;
  outreach_consented_at?: string | null;
  outreach_consent_source?: string | null;
  outreach_unsubscribed_at?: string | null;
}

export interface LevelProgress {
  id: string;
  user_id: string;
  level_number: number;
  status: string;
  best_aura_score: number;
  stars_earned: number;
  fastest_clear_time_ms: number;
  spectacle_flips_used: number;
}

export interface PlayerUnlocks {
  user_id: string;
  unlocked_cameos: string[];
  unlocked_outfits: string[];
  achievements: string[];
}

export class ApiClient {
  private static token: string | null = localStorage.getItem('hukum2_token');

  public static setToken(token: string) {
    this.token = token;
    localStorage.setItem('hukum2_token', token);
  }

  public static getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('hukum2_token');
    }
    return this.token;
  }

  public static clearToken() {
    this.token = null;
    localStorage.removeItem('hukum2_token');
  }

  private static getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json'
    };
    const t = this.getToken();
    if (t) {
      headers['Authorization'] = `Bearer ${t}`;
    }
    return headers;
  }

  public static async guestLogin(guestId?: string) {
    const res = await fetch(`${API_BASE}/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guestId })
    });
    if (!res.ok) throw new Error('Guest login failed');
    const data = await res.json();
    this.setToken(data.token);
    return data;
  }

  public static async register(
    email: string,
    password: string,
    displayName?: string,
    outreachConsent = false
  ) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        displayName,
        sourceApp: 'hukum2',
        outreachConsent: outreachConsent === true,
        outreachSource: 'hukum2_signup'
      })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    this.setToken(data.token);
    return data;
  }

  public static async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Login failed');
    this.setToken(data.token);
    return data;
  }

  public static async forgotPassword(email: string) {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, sourceApp: 'hukum2' })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Unable to process reset request');
    return data;
  }

  public static async resetPassword(email: string, code: string, newPassword: string) {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, newPassword, sourceApp: 'hukum2' })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Unable to reset passcode');
    this.setToken(data.token);
    return data;
  }

  public static async googleLogin(credential: string, outreachConsent = false) {
    const res = await fetch(`${API_BASE}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        credential,
        sourceApp: 'hukum2',
        outreachConsent: outreachConsent === true,
        outreachSource: 'hukum2_google_signup'
      })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
    this.setToken(data.token);
    return data;
  }

  public static async updateOutreachPreference(outreachConsent: boolean) {
    const res = await fetch(`${API_BASE}/outreach/preference`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        outreachConsent: outreachConsent === true,
        outreachSource: 'hukum2_profile'
      })
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Failed to update email preference');
    return data as { ok: boolean; profile: UserProfile };
  }

  public static async setActiveLevel(levelNumber: number) {
    const res = await fetch(`${API_BASE}/player/active-level`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ levelNumber })
    });
    if (!res.ok) return null;
    return parseJsonSafe(res);
  }

  public static async getProfile(): Promise<{ profile: UserProfile; progress: LevelProgress[]; unlocks: PlayerUnlocks }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: this.getHeaders()
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Failed to fetch profile');
    return data;
  }

  public static async saveLevelProgress(payload: {
    levelNumber: number;
    auraScore: number;
    starsEarned: number;
    clearTimeMs: number;
    spectacleFlipsUsed: number;
    cameosUsed?: string[];
  }) {
    const res = await fetch(`${API_BASE}/player/save-level`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Failed to save progress');
    return data;
  }

  public static async getLeaderboard() {
    const res = await fetch(`${API_BASE}/leaderboard`);
    const data = await parseJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Failed to fetch leaderboard');
    return data;
  }
}
