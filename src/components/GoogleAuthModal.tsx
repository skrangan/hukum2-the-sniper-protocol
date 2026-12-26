import React, { useState } from 'react';
import { GoogleLogin, googleLogout } from '@react-oauth/google';
import {
  X,
  Shield,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Sparkles,
  Database,
  Award,
  Zap,
  Lock,
  Mail,
  User,
  ArrowRight,
  Play
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserProfile, LevelProgress, ApiClient } from '../api/client';
import { soundManager } from '../game/audio/SoundManager';
import { CharacterPortrait } from './CharacterPortrait';

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onLoginSuccess: (profile: UserProfile, progress?: LevelProgress[]) => void;
  onSignOut: () => void;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  profile,
  onLoginSuccess,
  onSignOut
}) => {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const hasConfiguredClientId = Boolean(
    clientId && clientId.length > 5 && !clientId.includes('placeholder') && clientId !== 'disabled'
  );

  const [tab, setTab] = useState<'google' | 'login' | 'register' | 'forgot'>(
    hasConfiguredClientId ? 'google' : 'register'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [outreachConsent, setOutreachConsent] = useState(false);
  const [prefSaving, setPrefSaving] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStage, setResetStage] = useState<'request' | 'verify'>('request');
  const [resetInfo, setResetInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const isAuthenticated = Boolean(profile && profile.id);
  const isGoogleUser = Boolean(
    profile && profile.id && (profile.id.startsWith('g_') || (!profile.id.startsWith('u_') && profile.email && !profile.email.includes('@hukum2.local')))
  );

  const restoredChapter = Math.max(1, Math.min(5, profile?.last_played_level || profile?.highest_level_unlocked || 1));

  const handleAuthSuccess = (data: { profile: UserProfile; progress?: LevelProgress[] }, msg: string) => {
    soundManager.playEquipGear();
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 }
    });
    setOutreachConsent(false);
    setSuccessMessage(msg);
    onLoginSuccess(data.profile, data.progress);
    setTimeout(() => {
      setSuccessMessage(null);
      onClose();
    }, 1000);
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setLoading(true);
      setError(null);
      if (!credentialResponse.credential) {
        throw new Error('No credential received from Google.');
      }

      const data = await ApiClient.googleLogin(credentialResponse.credential, outreachConsent);
      handleAuthSuccess(data, `Welcome back, ${data.profile.display_name}! Resuming Act ${Math.max(1, Math.min(5, data.profile.last_played_level || data.profile.highest_level_unlocked || 1))}.`);
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      setError(err.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter your email and passcode.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await ApiClient.login(email, password);
      handleAuthSuccess(data, `Dossier verified! Resuming Act ${Math.max(1, Math.min(5, data.profile.last_played_level || data.profile.highest_level_unlocked || 1))}.`);
    } catch (err: any) {
      console.error('Email Login Error:', err);
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter your email and passcode.');
      return;
    }
    if (password.length < 4) {
      setError('Passcode must be at least 4 characters.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await ApiClient.register(email, password, displayName, outreachConsent);
      handleAuthSuccess(data, `Operative dossier registered! Welcome, ${data.profile.display_name}.`);
    } catch (err: any) {
      console.error('Registration Error:', err);
      setError(err.message || 'Registration failed. Email may already be in use.');
    } finally {
      setLoading(false);
    }
  };

  const handleOutreachPreferenceToggle = async (nextValue: boolean) => {
    try {
      setPrefSaving(true);
      setError(null);
      const res = await ApiClient.updateOutreachPreference(nextValue);
      onLoginSuccess(res.profile);
      setSuccessMessage(
        nextValue
          ? 'Opted in to new game & level announcement emails. Unsubscribe anytime.'
          : 'Email updates preference withdrawn. You will not receive announcement emails.'
      );
      setTimeout(() => setSuccessMessage(null), 2500);
    } catch (err: any) {
      setError(err.message || 'Unable to update email preference right now.');
    } finally {
      setPrefSaving(false);
    }
  };

  const handleForgotPasswordRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your registered operative email.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await ApiClient.forgotPassword(email);
      setResetStage('verify');
      setResetInfo(res.message || 'Enter the 6-digit reset code and your new passcode.');
    } catch (err: any) {
      setError(err.message || 'Unable to process reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !resetCode || !newPassword) {
      setError('Please enter your email, 6-digit code, and new passcode.');
      return;
    }
    if (newPassword.length < 4) {
      setError('New passcode must be at least 4 characters.');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await ApiClient.resetPassword(email, resetCode, newPassword);
      setResetCode('');
      setNewPassword('');
      setResetStage('request');
      setResetInfo(null);
      handleAuthSuccess(data, `Passcode updated! Welcome back, ${data.profile.display_name}.`);
    } catch (err: any) {
      setError(err.message || 'Unable to reset passcode.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOutClick = async () => {
    try {
      googleLogout();
      soundManager.playUiClick();
      setPassword('');
      setError(null);
      setTab(hasConfiguredClientId ? 'google' : 'login');
      onSignOut();
      setSuccessMessage('Signed out. Sign back in anytime to restore your saved progress.');
      setTimeout(() => setSuccessMessage(null), 2500);
    } catch (err: any) {
      console.error('Sign-out error:', err);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg p-4 animate-in fade-in duration-200"
      data-testid="auth-gateway-modal"
    >
      <div className="relative w-full max-w-md bg-gradient-to-b from-stone-900 via-stone-950 to-black border-2 border-amber-500/60 rounded-3xl p-5 sm:p-6 shadow-[0_0_70px_rgba(245,158,11,0.3)] flex flex-col text-center">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-800">
          <div className="flex items-center space-x-2 text-left">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 block leading-tight">
                TIHAR PROTOCOL // ACCESS CONTROL
              </span>
              <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider font-display leading-tight">
                OPERATIVE <span className="text-amber-400">SIGN-IN & PROGRESSION</span>
              </h3>
            </div>
          </div>

          {/* Only allow closing if already authenticated */}
          {isAuthenticated && (
            <button
              onClick={() => {
                soundManager.playUiClick();
                onClose();
              }}
              data-testid="close-auth-modal"
              className="p-1.5 text-stone-400 hover:text-white rounded-xl hover:bg-stone-800 transition"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Character Portrait & Badge */}
        <div className="my-3 flex flex-col items-center">
          <div className="relative mb-2">
            <CharacterPortrait
              portraitKey="tiger"
              customSrc={isAuthenticated && profile?.avatar_url ? profile.avatar_url : null}
              alt={isAuthenticated && profile?.display_name ? `${profile.display_name} operative avatar` : undefined}
              fallbackLabel={isAuthenticated ? profile?.display_name : 'TP'}
              className="w-20 h-20 rounded-2xl border-2 border-amber-400 shadow-xl"
            />
            {isAuthenticated && (
              <div className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border border-stone-950 flex items-center justify-center shadow">
                <ShieldCheck className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>

          <h4 className="text-lg font-black text-white uppercase tracking-wide">
            {isAuthenticated ? profile?.display_name : 'HUMANS ONLY // ANTI-BOT GATE'}
          </h4>
          <p className="text-xs text-amber-200/80 font-dialogue italic">
            {isAuthenticated
              ? `Connected Account: ${profile?.email}`
              : 'Signup is only here to thwart bots & keep it humans-only — this site runs free as an after-work hobby with zero ads and zero donations.'}
          </p>
        </div>

        {/* Notifications & Feedback */}
        {error && (
          <div className="mb-3 flex items-center space-x-2 text-xs text-red-400 bg-red-950/60 border border-red-500/40 p-2.5 rounded-xl text-left">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-3 flex items-center space-x-2 text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 p-2.5 rounded-xl text-left">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* State A: User is Authenticated */}
        {isAuthenticated ? (
          <div className="space-y-4 my-2">
            {/* Stats Overview */}
            <div className="grid grid-cols-2 gap-2.5 bg-stone-900/80 p-3 rounded-2xl border border-stone-800 text-left">
              <div>
                <span className="text-[10px] text-stone-400 font-bold uppercase flex items-center space-x-1">
                  <Award className="w-3 h-3 text-amber-400" />
                  <span>TOTAL AURA</span>
                </span>
                <div className="text-base font-black text-amber-400 font-mono">
                  {Number(profile?.total_aura_score || 0).toLocaleString()} PTS
                </div>
              </div>
              <div>
                <span className="text-[10px] text-stone-400 font-bold uppercase flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-cyan-400" />
                  <span>LAST PLAYED</span>
                </span>
                <div className="text-base font-black text-white font-mono">
                  Act {restoredChapter} / 5
                </div>
              </div>
            </div>

            {/* Cloud Status */}
            <div className="flex items-center justify-between text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 py-2 px-3 rounded-xl">
              <div className="flex items-center space-x-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <span>
                  {isGoogleUser ? 'Google OAuth 2.0 Verified' : 'Operative Account Verified'} • PostgreSQL Active (kash.sh)
                </span>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            {/* Email Updates Preference Toggle */}
            <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-3 text-left space-y-1.5">
              <label className="flex items-start space-x-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(profile?.outreach_consent && !profile?.outreach_unsubscribed_at)}
                  disabled={prefSaving}
                  onChange={(e) => handleOutreachPreferenceToggle(e.target.checked)}
                  data-testid="auth-profile-outreach-toggle"
                  className="mt-0.5 h-4 w-4 rounded border-stone-600 bg-stone-950 accent-amber-500 cursor-pointer"
                />
                <span className="text-xs font-bold text-stone-200 leading-snug">
                  Email me about new games and new levels
                </span>
              </label>
              <p className="text-[11px] text-stone-400 leading-relaxed pl-6">
                Optional. Emails are only for new game &amp; level announcements, never sold or shared. Unsubscribe anytime here or via the link in every email.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-2.5 pt-1">
              <button
                onClick={() => {
                  soundManager.playUiClick();
                  onClose();
                }}
                className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 text-stone-950 font-black rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Act {restoredChapter}</span>
              </button>

              <button
                onClick={handleSignOutClick}
                data-testid="auth-signout-btn"
                className="flex items-center justify-center space-x-1.5 px-3 py-3 bg-stone-800 hover:bg-stone-700 active:scale-95 text-stone-300 font-bold rounded-xl border border-stone-700 transition-all text-xs"
              >
                <LogOut className="w-4 h-4 text-rose-400" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          /* State B: Mandatory Sign-In / Sign-Up Gate */
          <div className="space-y-3.5 my-1">
            {/* Navigation Tabs */}
            <div className={`grid ${hasConfiguredClientId ? 'grid-cols-3' : 'grid-cols-2'} gap-1 bg-stone-900/90 p-1 rounded-xl border border-stone-800 text-xs font-bold`}>
              {hasConfiguredClientId && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playUiClick();
                    setTab('google');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-lg transition-all ${
                    tab === 'google'
                      ? 'bg-amber-500 text-stone-950 font-black shadow'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  Google
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundManager.playUiClick();
                  setTab('login');
                  setError(null);
                }}
                className={`py-1.5 rounded-lg transition-all ${
                  tab === 'login'
                    ? 'bg-amber-500 text-stone-950 font-black shadow'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playUiClick();
                  setTab('register');
                  setError(null);
                }}
                className={`py-1.5 rounded-lg transition-all ${
                  tab === 'register'
                    ? 'bg-amber-500 text-stone-950 font-black shadow'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* TAB 1: Google OAuth (only when Google Client ID is configured) */}
            {hasConfiguredClientId && tab === 'google' && (
              <div className="space-y-3 py-1">
                <div className="bg-stone-900/80 border border-amber-500/20 rounded-2xl p-3 text-left text-xs space-y-1.5">
                  <div className="flex items-center space-x-1.5 text-amber-400 font-bold uppercase text-[11px]">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Instant Cloud Authentication</span>
                  </div>
                  <p className="text-stone-300 text-[11px] leading-relaxed">
                    Sign in with your Google Account to preserve your high scores and resume gameplay from your last played sequence.
                  </p>
                </div>

                <div className="bg-stone-900/70 border border-stone-800 rounded-xl p-2.5 text-left space-y-1">
                  <label className="flex items-start space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={outreachConsent}
                      onChange={(e) => setOutreachConsent(e.target.checked)}
                      data-testid="google-outreach-consent"
                      className="mt-0.5 h-4 w-4 rounded border-stone-600 bg-stone-950 accent-amber-500 cursor-pointer flex-shrink-0"
                    />
                    <span className="text-xs font-semibold text-stone-200 leading-snug">
                      Email me about new games and new levels
                    </span>
                  </label>
                  <p className="text-[10px] text-stone-400 leading-relaxed pl-6">
                    Optional. Emails are only for new game &amp; level announcements, never sold or shared. Unsubscribe anytime via the link in every email.
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center space-y-2 py-1">
                  <div className="w-full flex justify-center">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => {
                        setError('Google Sign-In was cancelled or failed to initialize.');
                      }}
                      theme="filled_black"
                      shape="pill"
                      size="large"
                      text="continue_with"
                      width="300"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Email Sign-In */}
            {tab === 'login' && (
              <form onSubmit={handleEmailLogin} className="space-y-3 py-1 text-left">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                    Operative Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operative@domain.com"
                      className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block">
                      Passcode
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick();
                        setError(null);
                        setResetInfo(null);
                        setResetStage('request');
                        setTab('forgot');
                      }}
                      className="text-[10px] font-mono text-amber-400 hover:text-amber-300 underline"
                    >
                      Forgot passcode?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 text-stone-950 font-black rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5 text-xs uppercase tracking-wider"
                >
                  <span>{loading ? 'Verifying Dossier...' : 'Verify & Enter Game'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* TAB 4: Forgot Passcode */}
            {tab === 'forgot' && (
              <form
                onSubmit={resetStage === 'request' ? handleForgotPasswordRequest : handleResetPasswordSubmit}
                className="space-y-3 py-1 text-left"
              >
                {resetInfo && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                    {resetInfo}
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                    Registered Operative Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operative@domain.com"
                      className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                    />
                  </div>
                </div>

                {resetStage === 'verify' && (
                  <>
                    <div>
                      <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                        6-Digit Reset Code
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        placeholder="123456"
                        className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 px-3 text-xs font-mono tracking-widest text-white placeholder-stone-500 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                        New Passcode (Min. 4 chars)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                        <input
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                        />
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 text-stone-950 font-black rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5 text-xs uppercase tracking-wider"
                >
                  <span>
                    {loading
                      ? 'Processing...'
                      : resetStage === 'request'
                      ? 'Request Reset Code'
                      : 'Reset Passcode & Enter Game'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playUiClick();
                    setError(null);
                    setResetInfo(null);
                    setResetStage('request');
                    setTab('login');
                  }}
                  className="w-full text-center text-[11px] font-mono text-stone-400 hover:text-amber-300 pt-1"
                >
                  ← Back to Sign In
                </button>
              </form>
            )}

            {/* TAB 3: Email Sign-Up */}
            {tab === 'register' && (
              <form onSubmit={handleEmailRegister} className="space-y-3 py-1 text-left">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                    Operative Codename / Display Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Tiger Pandian"
                      className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                    Operative Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operative@domain.com"
                      className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 block mb-1">
                    Passcode (Min. 4 chars)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-500 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-stone-900 border border-stone-700 focus:border-amber-400 rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-stone-500 outline-none transition"
                    />
                  </div>
                </div>

                <div className="bg-stone-900/70 border border-stone-800 rounded-xl p-2.5 space-y-1">
                  <label className="flex items-start space-x-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={outreachConsent}
                      onChange={(e) => setOutreachConsent(e.target.checked)}
                      data-testid="register-outreach-consent"
                      className="mt-0.5 h-4 w-4 rounded border-stone-600 bg-stone-950 accent-amber-500 cursor-pointer flex-shrink-0"
                    />
                    <span className="text-xs font-semibold text-stone-200 leading-snug">
                      Email me about new games and new levels
                    </span>
                  </label>
                  <p className="text-[10px] text-stone-400 leading-relaxed pl-6">
                    Optional. Emails are only for new game &amp; level announcements, never sold or shared. Unsubscribe anytime via the link in every email.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 text-stone-950 font-black rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5 text-xs uppercase tracking-wider"
                >
                  <span>{loading ? 'Creating Dossier...' : 'Create Account & Begin'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
