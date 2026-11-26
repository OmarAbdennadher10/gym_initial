import React, { useState } from 'react';
import { ArrowLeft, Sun, Moon, Send, Sparkles, Check, Shield, Calendar, Scale, Ruler, Target } from 'lucide-react';
import { FitnessGoal } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { GymLogo } from '../components/GymLogo';
import { LocaleCode } from '../locales/translations';

export const AuthScreens: React.FC = () => {
  const { signIn, signUp, resetPassword, resendConfirmation, signInAsDemo, signInAsAdmin } = useAuth();
  const { theme, toggleTheme, locale, setLocale, t } = useTheme();

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [goal, setGoal] = useState<FitnessGoal>('build_muscle');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showResendBtn, setShowResendBtn] = useState(false);
  const [resending, setResending] = useState(false);
  const [stayLoggedIn, setStayLoggedIn] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setShowResendBtn(false);
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error, code } = await signIn(email.trim(), password);
        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes('invalid login credentials') || code === 'invalid_credentials') {
            setErrorMsg('Invalid email or password. You can click "Create Account" below, or tap "Explore as Demo Athlete" below for instant access.');
          } else if (msg.includes('email not confirmed') || code === 'email_not_confirmed') {
            setErrorMsg('Your email has not been confirmed yet. Please check your inbox for the confirmation link from Supabase.');
            setShowResendBtn(true);
          } else {
            setErrorMsg(error.message);
          }
        } else {
          // Persist "Stay logged in" choice
          localStorage.setItem('gym_stay_logged_in', stayLoggedIn ? 'true' : 'false');
          sessionStorage.setItem('gym_tab_active', 'true');
        }
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setErrorMsg(t.validationPasswordLength);
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setErrorMsg(t.validationPasswordMatch);
          setLoading(false);
          return;
        }

        if (!birthDate) {
          setErrorMsg('Please select your date of birth to customize your training and unlock birthday celebration perks.');
          setLoading(false);
          return;
        }
        if (!weightKg || parseFloat(weightKg) <= 0) {
          setErrorMsg('Please enter a valid body weight in kg.');
          setLoading(false);
          return;
        }
        if (!heightCm || parseFloat(heightCm) <= 0) {
          setErrorMsg('Please enter a valid height in cm.');
          setLoading(false);
          return;
        }

        const { error, needsEmailConfirmation } = await signUp(
          email.trim(),
          password,
          fullName.trim(),
          phone.trim(),
          {
            birth_date: birthDate.trim(),
            weight_kg: parseFloat(weightKg),
            height_cm: parseFloat(heightCm),
            goal: goal,
          }
        );

        if (error) {
          const msg = (error.message || '').toLowerCase();
          const status = (error as any).status;
          if (status === 429 || msg.includes('rate limit') || msg.includes('too many') || msg.includes('over_email_send_rate_limit')) {
            setErrorMsg('Supabase Email Rate Limit (429): Supabase free accounts limit confirmation emails to 3-4 per hour. You can use "Explore as Demo Athlete" below for instant unlimited access, or disable "Confirm Email" in your Supabase Auth dashboard.');
          } else if (msg.includes('email address') && msg.includes('is invalid')) {
            setErrorMsg('Supabase requires a standard valid email domain (e.g. name@gmail.com, name@outlook.com).');
          } else {
            setErrorMsg(error.message);
          }
        } else if (needsEmailConfirmation) {
          setSuccessMsg(`Account created! A confirmation email has been sent to ${email}. Please check your inbox (and spam folder) to verify before signing in.`);
          setMode('login');
          setShowResendBtn(true);
        } else {
          setSuccessMsg('Account created! Welcome to GYM\'agine Center.');
        }
      } else if (mode === 'forgot') {
        const { error } = await resetPassword(email.trim());
        if (error) {
          const msg = (error.message || '').toLowerCase();
          if (msg.includes('rate limit') || msg.includes('too many') || (error as any).status === 429) {
            setErrorMsg('Security Rate Limit: Supabase limits password reset emails to once per 60 seconds. Please wait 1 minute before requesting another reset link, or click "Explore as Demo Athlete" below for instant access.');
          } else {
            setErrorMsg(error.message);
          }
        } else {
          setSuccessMsg(t.resetLinkSent);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setResending(true);
    try {
      const { error } = await resendConfirmation(email.trim());
      if (error) {
        setErrorMsg('Could not resend: ' + error.message);
      } else {
        setSuccessMsg(`Confirmation email re-sent to ${email}! Check your inbox.`);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background:
          theme === 'light'
            ? 'linear-gradient(180deg, #BCEFF2 0%, #D7E1FB 36%, #F8FAFC 85%)'
            : 'linear-gradient(180deg, #0A0B0E 0%, #101217 100%)',
        position: 'relative',
        overflowX: 'hidden',
        transition: 'background 0.3s ease',
      }}
    >
      {/* Top Header Bar: Logo on the left, Language and Theme controls on the right */}
      <header
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 30,
          boxSizing: 'border-box',
        }}
      >
        {/* Changed Logo Position: Cleanly aligned on the top left */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <GymLogo size={34} compact />
        </div>

        {/* Top Right Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as LocaleCode)}
            className="form-select"
            style={{
              width: 'auto',
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 800,
              borderRadius: '9999px',
              backgroundColor: theme === 'light' ? '#FFFFFF' : '#12151B',
              borderColor: theme === 'light' ? '#CBD5E1' : '#1E232E',
              color: theme === 'light' ? '#0F172A' : '#FFFFFF',
              boxShadow: theme === 'light' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            <option value="en">EN</option>
            <option value="fr">FR</option>
            <option value="ar">العربية</option>
          </select>

          <button
            onClick={toggleTheme}
            className="btn-icon"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '9999px',
              backgroundColor: theme === 'light' ? '#FFFFFF' : '#12151B',
              borderColor: theme === 'light' ? '#CBD5E1' : '#1E232E',
              color: theme === 'light' ? '#0F172A' : '#FFFFFF',
              boxShadow: theme === 'light' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
            }}
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={17} color="#CCFF00" /> : <Moon size={17} color="#0F172A" />}
          </button>
        </div>
      </header>

      {/* Main Content Column: Scaled and fitted for mobile phones & desktop */}
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '0 16px 32px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* 3D Athlete & "FITNESS" Background Atmosphere Above Login Section */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 'clamp(240px, 34vh, 320px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'visible',
            marginBottom: 'clamp(-48px, -6vh, -38px)',
            zIndex: 10,
          }}
        >
          {/* Large Stylized "FIT" and "NESS" Typography Behind Athlete */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '4px 10px 18px',
              pointerEvents: 'none',
              zIndex: 2,
              userSelect: 'none',
            }}
          >
            <span
              style={{
                fontSize: 'clamp(48px, 15vw, 84px)',
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.04em',
                color: '#FFFFFF',
                textShadow:
                  theme === 'light'
                    ? '0 1px 4px rgba(15, 23, 42, 0.12)'
                    : '0 2px 8px rgba(0, 0, 0, 0.35)',
                alignSelf: 'flex-start',
                fontStyle: 'italic',
              }}
            >
              FIT
            </span>
            <span
              style={{
                fontSize: 'clamp(48px, 15vw, 84px)',
                fontWeight: 900,
                lineHeight: 0.88,
                letterSpacing: '-0.04em',
                color: '#FFFFFF',
                textShadow:
                  theme === 'light'
                    ? '0 1px 4px rgba(15, 23, 42, 0.12)'
                    : '0 2px 8px rgba(0, 0, 0, 0.35)',
                alignSelf: 'flex-end',
                fontStyle: 'italic',
                marginRight: '6px',
                marginBottom: '14px',
              }}
            >
              NESS
            </span>
          </div>

          {/* Athlete Element Container - Shifted left with shadow directly behind character */}
          <div
            style={{
              position: 'relative',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: 'translateX(-42px)',
              zIndex: 8,
            }}
          >
            {/* Realistic Shadow directly BEHIND the character (only where flowing over card, zero halo/glow in sky) */}
            <img
              src="/images/athlete_transparent.png"
              alt=""
              aria-hidden="true"
              style={{
                position: 'absolute',
                height: '100%',
                maxHeight: 'clamp(240px, 34vh, 320px)',
                width: 'auto',
                maxWidth: '100%',
                objectFit: 'contain',
                filter: 'brightness(0) blur(7px)',
                clipPath: 'inset(58% 0 0 0)',
                opacity: theme === 'light' ? 0.20 : 0.52,
                transform: 'translate(6px, 2px)',
                pointerEvents: 'none',
                userSelect: 'none',
                zIndex: 7,
              }}
            />

            {/* Realistic Caucasian Female Athlete */}
            <img
              src="/images/athlete_transparent.png"
              alt="Elite Athlete Runner"
              style={{
                position: 'relative',
                height: '100%',
                maxHeight: 'clamp(240px, 34vh, 320px)',
                width: 'auto',
                maxWidth: '100%',
                objectFit: 'contain',
                zIndex: 8,
                display: 'block',
                userSelect: 'none',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        {/* The Login Section Card: Rounded container matching reference image */}
        <div
          className="card"
          style={{
            width: '100%',
            backgroundColor: theme === 'light' ? '#FFFFFF' : '#12151B',
            border: theme === 'light' ? '1px solid #E2E8F0' : '1px solid #1E232E',
            borderRadius: '28px',
            padding: '38px 24px 26px',
            boxSizing: 'border-box',
            position: 'relative',
            zIndex: 5,
            overflow: 'visible',
            boxShadow:
              theme === 'light'
                ? '0 16px 36px -8px rgba(15, 23, 42, 0.08), 0 4px 8px -2px rgba(15, 23, 42, 0.03)'
                : 'none',
            transition: 'background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease',
          }}
        >
          {/* Card Header */}
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <h2
              style={{
                fontSize: '22px',
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: theme === 'light' ? '#0F172A' : '#FFFFFF',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              {mode === 'login' ? 'FIND YOUR STRENGTH' : mode === 'signup' ? t.signUp : t.forgotPasswordTitle}
            </h2>
            <p
              style={{
                color: theme === 'light' ? '#64748B' : 'var(--text-secondary)',
                fontSize: '13px',
                marginTop: '6px',
                marginBottom: 0,
              }}
            >
              {mode === 'login'
                ? t.signInSubtitle
                : mode === 'signup'
                ? 'Join the elite fitness community of GYM\'agine Center'
                : t.forgotPasswordSubtitle}
            </p>
          </div>

          {/* Error Notice */}
          {errorMsg && (
            <div
              style={{
                backgroundColor: 'rgba(255, 59, 48, 0.12)',
                border: '1px solid rgba(255, 59, 48, 0.35)',
                color: 'var(--error)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '13px',
                lineHeight: 1.5,
                marginBottom: '18px',
              }}
            >
              <div>{errorMsg}</div>
              {errorMsg.includes('Rate Limit') && (
                <button
                  type="button"
                  onClick={signInAsDemo}
                  className="btn btn-primary"
                  style={{
                    marginTop: '10px',
                    padding: '8px 14px',
                    fontSize: '12.5px',
                    width: '100%',
                    justifyContent: 'center',
                  }}
                >
                  <Sparkles size={14} />
                  <span>Enter as Demo Athlete Now</span>
                </button>
              )}
              {showResendBtn && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={resending}
                  className="btn btn-outline"
                  style={{
                    marginTop: '10px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    borderColor: 'var(--error)',
                    color: 'var(--error)',
                    width: '100%',
                  }}
                >
                  <Send size={13} />
                  <span>{resending ? 'Sending...' : 'Resend Confirmation Email'}</span>
                </button>
              )}
            </div>
          )}

          {/* Success Notice */}
          {successMsg && (
            <div
              style={{
                backgroundColor: 'rgba(204, 255, 0, 0.12)',
                border: '1px solid rgba(204, 255, 0, 0.35)',
                color: 'var(--primary)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                fontSize: '13px',
                lineHeight: 1.5,
                marginBottom: '18px',
              }}
            >
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <>
                <div className="form-group">
                  <label className="form-label">{t.fullName} *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder="Ahmed Ben Ali"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t.phone}</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+216 20 000 000"
                    className="form-input"
                  />
                </div>

                {/* Date of Birth Field */}
                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Calendar size={14} color="var(--primary)" />
                    <label className="form-label" style={{ margin: 0 }}>
                      {t.birthDate} *
                    </label>
                  </div>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    required
                    className="form-input"
                    style={{
                      colorScheme: theme === 'light' ? 'light' : 'dark',
                    }}
                  />
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Used for customized fitness milestones and birthday celebration greetings.
                  </div>
                </div>

                {/* Physical Metrics Grid: Weight & Height */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <Scale size={14} color="var(--primary)" />
                      <label className="form-label" style={{ margin: 0 }}>
                        {t.weight} (kg) *
                      </label>
                    </div>
                    <input
                      type="number"
                      step="0.1"
                      min="30"
                      max="300"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      required
                      placeholder="75.0"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <Ruler size={14} color="var(--primary)" />
                      <label className="form-label" style={{ margin: 0 }}>
                        {t.height} *
                      </label>
                    </div>
                    <input
                      type="number"
                      step="1"
                      min="100"
                      max="250"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      required
                      placeholder="180"
                      className="form-input"
                    />
                  </div>
                </div>

                {/* Fitness Target / Goal */}
                <div className="form-group">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Target size={14} color="var(--primary)" />
                    <label className="form-label" style={{ margin: 0 }}>
                      {t.fitnessGoal} (Target) *
                    </label>
                  </div>
                  <select
                    value={goal}
                    onChange={(e) => setGoal(e.target.value as FitnessGoal)}
                    className="form-select"
                    style={{ fontWeight: 600 }}
                  >
                    <option value="build_muscle">💪 {t.buildMuscle} (Hypertrophy & Strength)</option>
                    <option value="lose_fat">🔥 {t.loseFat} (Weight Loss & Definition)</option>
                    <option value="maintain">⚡ {t.maintainWeight} (Athletic Health & Balance)</option>
                  </select>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Personalizes your workout suggestions and progress trajectory.
                  </div>
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">{t.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="athlete@gmail.com"
                className="form-input"
              />
            </div>

            {mode !== 'forgot' && (
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">{t.password}</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--secondary)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {t.forgotPassword}
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="form-input"
                />
              </div>
            )}

            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label">{t.confirmPassword}</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="form-input"
                />
              </div>
            )}

            {/* Stay Logged In Button / Toggle (When in login mode) */}
            {mode === 'login' && (
              <div
                onClick={() => setStayLoggedIn(!stayLoggedIn)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  marginTop: '4px',
                  marginBottom: '16px',
                  padding: '4px 0',
                }}
              >
                <div
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '6px',
                    backgroundColor: stayLoggedIn
                      ? (theme === 'light' ? '#0F172A' : 'var(--primary)')
                      : (theme === 'light' ? '#F1F5F9' : '#1A1E26'),
                    border: `1.5px solid ${
                      stayLoggedIn
                        ? (theme === 'light' ? '#0F172A' : 'var(--primary)')
                        : (theme === 'light' ? '#CBD5E1' : '#2C3342')
                    }`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                >
                  {stayLoggedIn && (
                    <Check
                      size={14}
                      color={theme === 'light' ? '#FFFFFF' : '#0A0B0E'}
                      strokeWidth={3.5}
                    />
                  )}
                </div>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color:
                      theme === 'light'
                        ? (stayLoggedIn ? '#0F172A' : '#475569')
                        : (stayLoggedIn ? '#FFFFFF' : 'var(--text-secondary)'),
                  }}
                >
                  Stay logged in
                </span>
              </div>
            )}

            {/* Primary Action Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '14px',
                marginTop: '6px',
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '0.02em',
                borderRadius: '9999px',
                ...(theme === 'light'
                  ? {
                      backgroundColor: '#0F172A',
                      color: '#FFFFFF',
                      borderColor: '#0F172A',
                    }
                  : {}),
              }}
            >
              {loading
                ? t.loading
                : mode === 'login'
                ? 'Start Now'
                : mode === 'signup'
                ? t.signUp
                : t.sendResetLink}
            </button>
          </form>

          {/* Quick Demo Athlete & Administrator Access */}
          <div
            style={{
              marginTop: '18px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <button
              type="button"
              onClick={signInAsDemo}
              className="btn btn-secondary"
              style={{
                width: '100%',
                padding: '11px',
                fontSize: '13px',
                fontWeight: 700,
                borderRadius: '9999px',
              }}
            >
              <Sparkles size={15} />
              <span>Explore as Demo Athlete (Member)</span>
            </button>

            <button
              type="button"
              onClick={signInAsAdmin}
              className="btn btn-outline"
              style={{
                width: '100%',
                padding: '10px',
                fontSize: '12.5px',
                fontWeight: 800,
                borderRadius: '9999px',
                borderColor: 'rgba(204, 255, 0, 0.4)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: 'rgba(204, 255, 0, 0.05)',
              }}
            >
              <Shield size={14} />
              <span>Admin Login (admin@gymagine.tn)</span>
            </button>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '2px' }}>
              Only the administrator account has clearance to access the Admin Control Center.
            </div>
          </div>

          {/* Mode switch links */}
          <div
            style={{
              textAlign: 'center',
              marginTop: '16px',
              fontSize: '13.5px',
              color: 'var(--text-secondary)',
            }}
          >
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => setMode('signup')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {t.dontHaveAccount}
              </button>
            ) : mode === 'signup' ? (
              <button
                type="button"
                onClick={() => setMode('login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {t.alreadyHaveAccount}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode('login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
