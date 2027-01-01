import { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Cloud,
} from 'lucide-react';
import { COMPANIONS } from '../data/themes';
import { SPRITES } from '../assets/sprites';
import DotMatrixYear from './DotMatrixYear';
import {
  registerAccount,
  loginAccount,
  resendConfirmationEmail,
  hasAnyAccount,
  fetchAuthCloudStatus,
} from '../store/authStore';

const SKY_OPTIONS = [
  { id: 'auto', icon: null },
  { id: 'dawn', icon: Sunrise },
  { id: 'day', icon: Sun },
  { id: 'sunset', icon: Sunset },
  { id: 'night', icon: Moon },
];

function getPasswordStrength(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  return score; // 0..4
}

export default function AuthScreen({
  companion,
  companionId,
  sky,
  skyMode,
  lang,
  t,
  year,
  onSelectCompanion,
  onSelectSkyMode,
  onToggleLang,
  onAuthenticated,
}) {
  const [mode, setMode] = useState(() => (hasAnyAccount() ? 'login' : 'register'));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [canResendEmail, setCanResendEmail] = useState(false);
  const [resending, setResending] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const userTouchedModeRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetchAuthCloudStatus().then((res) => {
      if (active) {
        setCloudReady(res.cloudReady);
        if (res.cloudReady && !userTouchedModeRef.current) {
          setMode('login');
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const a = t.auth;
  const { palette } = companion;
  const strength = getPasswordStrength(password);

  const switchMode = (nextMode) => {
    userTouchedModeRef.current = true;
    setMode(nextMode);
    setErrorMsg('');
    setInfoNotice('');
    setCanResendEmail(false);
    setPassword('');
    setConfirmPassword('');
  };

  const triggerError = (code) => {
    setErrorMsg(a.errors[code] || a.errors.INVALID_CREDENTIALS);
    setCanResendEmail(code === 'EMAIL_NOT_CONFIRMED');
    setShakeKey((k) => k + 1);
  };

  const handleResendConfirmation = async () => {
    if (!email || resending) return;
    setResending(true);
    setErrorMsg('');
    try {
      const res = await resendConfirmationEmail(email);
      if (res.ok) {
        setInfoNotice(a.resendSuccess);
      } else {
        triggerError(res.errorCode);
      }
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoNotice('');
    setCanResendEmail(false);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await registerAccount({
          name,
          email,
          password,
          confirmPassword,
          remember,
        });
        if (!res.ok) {
          triggerError(res.errorCode);
        } else if (res.needsEmailConfirmation) {
          setMode('login');
          setPassword('');
          setConfirmPassword('');
          setInfoNotice(a.confirmEmailNotice);
          setCanResendEmail(true);
        } else {
          onAuthenticated(res.session);
        }
      } else {
        const res = await loginAccount({ email, password, remember });
        if (!res.ok) {
          triggerError(res.errorCode);
        } else {
          onAuthenticated(res.session);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const strengthLabels = a.strengthLabels;
  const strengthColors = ['#d95367', '#e59a3c', '#4fa877', '#2f9460'];

  return (
    <div className="auth-stage">
      {/* Full-bleed Scenic Snoopy Mountain & Red Doghouse Backdrop */}
      <div className="auth-backdrop-scene" aria-hidden="true">
        <svg
          className="auth-backdrop-svg"
          viewBox="0 0 1440 520"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <radialGradient id="authSunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={sky.sunColor} stopOpacity="1" />
              <stop offset="55%" stopColor={sky.sunColor} stopOpacity="0.45" />
              <stop offset="100%" stopColor={sky.sunColor} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="authGroundGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={sky.ground} stopOpacity="0.96" />
              <stop offset="100%" stopColor={sky.bgBot} stopOpacity="1" />
            </linearGradient>
          </defs>

          {sky.stars && (
            <g fill="#FFF7D6">
              {[
                [90, 56, 2.3], [210, 95, 1.7], [340, 44, 2.5], [490, 78, 1.9],
                [690, 42, 2.1], [860, 72, 1.8], [1040, 48, 2.4], [1220, 84, 2.1],
                [1350, 52, 1.8], [160, 148, 1.6], [1160, 134, 1.7], [950, 118, 1.5],
              ].map(([cx, cy, r], i) => (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={r}
                  className="star-twinkle"
                  style={{ animationDelay: `${(i % 5) * 0.55}s` }}
                />
              ))}
            </g>
          )}

          {/* Sun or Real Crescent Moon */}
          <circle cx="290" cy="170" r="82" fill="url(#authSunGlow)" className="sun-pulse" />
          {sky.stars ? (
            <g>
              <path
                d="M 298 140 A 30 30 0 1 0 319 187 A 24 24 0 1 1 298 140 Z"
                fill={sky.sunColor}
              />
              <line
                x1="720"
                y1="38"
                x2="790"
                y2="70"
                stroke="#FFF9DF"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="shooting-star"
              />
            </g>
          ) : (
            <g>
              <circle cx="290" cy="170" r="36" fill={sky.sunColor} opacity="0.96" />
              <g className="sky-birds" fill="none" stroke={palette.flagStroke} strokeWidth="2" strokeLinecap="round" opacity="0.5">
                <path d="M440 120 q6 -7 12 0 q6 -7 12 0" />
                <path d="M472 136 q5 -6 10 0 q5 -6 10 0" />
              </g>
            </g>
          )}

          {/* Drifting Clouds */}
          <g className="cloud-drift-1" fill={sky.cloud}>
            <path d="M980 110 a18 18 0 0 1 34 -8 a22 22 0 0 1 40 5 a16 16 0 0 1 16 20 h-94 a12 12 0 0 1 4 -17 z" />
          </g>
          <g className="cloud-drift-2" fill={sky.cloud}>
            <path d="M140 120 a16 16 0 0 1 30 -7 a20 20 0 0 1 34 5 a14 14 0 0 1 14 18 h-84 a11 11 0 0 1 6 -16 z" />
            <path d="M1140 190 a18 18 0 0 1 34 -8 a24 24 0 0 1 44 6 a15 15 0 0 1 16 20 h-100 a13 13 0 0 1 6 -18 z" />
          </g>

          {/* Layered Mountains */}
          <polygon points="-40,455 170,225 360,455" fill={sky.mtSide} />
          <polygon points="170,225 220,455 360,455" fill={sky.mtSideShade} />

          <polygon points="880,455 1090,220 1310,455" fill={sky.mtBack} />
          <polygon points="1090,220 1148,455 1310,455" fill={sky.mtBackShade} />

          <polygon points="1150,455 1360,190 1520,455" fill={sky.mtSide} />
          <polygon points="1360,190 1405,455 1520,455" fill={sky.mtSideShade} />

          {/* Center Hero Mountain */}
          <polygon points="310,458 720,125 1130,458" fill={sky.mtMainLeft} />
          <polygon points="720,125 785,458 1130,458" fill={sky.mtMainRight} />
          <path
            d="M720,125 L615,212 Q642,230 666,212 Q694,232 722,214 Q754,234 780,213 Q806,228 828,212 Z"
            fill={sky.snow}
          />
          {/* Summit Flag */}
          <line x1="720" y1="128" x2="720" y2="74" stroke={palette.flagStroke} strokeWidth="3.2" strokeLinecap="round" />
          <polygon
            points="721,78 764,90 721,102"
            fill={palette.flagFill}
            stroke={palette.flagStroke}
            strokeWidth="1.8"
            className="summit-flag-wave"
          />
          <circle cx="720" cy="73" r="4" fill="#F5BE4F" />

          {/* Meadow Ground */}
          <rect x="0" y="440" width="1440" height="85" fill="url(#authGroundGrad)" />

          {/* Trees Left */}
          <g transform="translate(88, 388)" className="tree-sway">
            <rect x="16" y="36" width="5" height="22" rx="2" fill="#8C6D68" />
            <circle cx="18" cy="26" r="18" fill={sky.tree1} />
          </g>
          <g transform="translate(154, 400)" className="tree-sway-alt">
            <rect x="13" y="30" width="4" height="16" rx="2" fill="#8C6D68" />
            <circle cx="15" cy="22" r="14" fill={sky.tree2} />
          </g>

          {/* Camp Tent Left */}
          <g transform="translate(265, 404)">
            <polygon points="0,46 34,2 68,46" fill={palette.tentMain} />
            <polygon points="34,2 48,46 68,46" fill={palette.tentShade} />
            <polygon points="24,46 34,20 44,46" fill="#FFF3D1" opacity="0.92" />
          </g>

          {/* Trees Right */}
          <g transform="translate(970, 392)" className="tree-sway">
            <rect x="14" y="34" width="4.5" height="20" rx="2" fill="#8C6D68" />
            <circle cx="16" cy="24" r="16" fill={sky.tree2} />
          </g>

          {/* Snoopy's Red Doghouse Right + Cozy Chimney Smoke */}
          <g transform="translate(1075, 368)">
            <circle cx="83" cy="-4" r="6" fill="#FFFFFF" opacity="0.55" className="chimney-smoke smoke-1" />
            <circle cx="87" cy="-16" r="8" fill="#FFFFFF" opacity="0.4" className="chimney-smoke smoke-2" />
            <circle cx="82" cy="-28" r="9.5" fill="#FFFFFF" opacity="0.28" className="chimney-smoke smoke-3" />
            <rect x="76" y="6" width="14" height="26" rx="2" fill={palette.doghouseRoofShade} />
            <rect x="12" y="42" width="102" height="54" rx="5" fill={palette.doghouseWall} stroke={palette.doghouseRoofShade} strokeWidth="1.8" />
            <polygon points="2,46 63,2 124,46" fill={palette.doghouseRoof} />
            <path d="M2,46 L63,2 L124,46 L112,46 L63,12 L14,46 Z" fill={sky.snow} opacity="0.86" />
            <path d="M27,96 L27,68 A13,13 0 0 1 53,68 L53,96 Z" fill="#3B242E" />
            <rect x="66" y="58" width="17" height="17" rx="3" fill={sky.windowGlow} stroke={palette.doghouseRoofShade} strokeWidth="1.4" />
            <line x1="74.5" y1="58" x2="74.5" y2="75" stroke={palette.doghouseRoofShade} strokeWidth="1.1" />
            <line x1="66" y1="66.5" x2="83" y2="66.5" stroke={palette.doghouseRoofShade} strokeWidth="1.1" />
            <rect x="89" y="58" width="17" height="17" rx="3" fill={sky.windowGlow} stroke={palette.doghouseRoofShade} strokeWidth="1.4" />
            <line x1="97.5" y1="58" x2="97.5" y2="75" stroke={palette.doghouseRoofShade} strokeWidth="1.1" />
            <line x1="89" y1="66.5" x2="106" y2="66.5" stroke={palette.doghouseRoofShade} strokeWidth="1.1" />
          </g>
        </svg>

        {/* Full-screen subtle twinkling stars on Night mode (visible on both mobile & desktop) */}
        {sky.stars && (
          <div className="auth-night-sky-stars" aria-hidden="true">
            {[
              { left: '12%', top: '12%', size: 4, delay: '0s' },
              { left: '28%', top: '8%', size: 3, delay: '0.8s' },
              { left: '46%', top: '15%', size: 3.5, delay: '1.5s' },
              { left: '68%', top: '10%', size: 4, delay: '0.4s' },
              { left: '84%', top: '16%', size: 3, delay: '1.1s' },
              { left: '18%', top: '26%', size: 2.5, delay: '2.1s' },
              { left: '78%', top: '28%', size: 3.5, delay: '1.7s' },
              { left: '54%', top: '6%', size: 3, delay: '2.4s' },
            ].map((st, idx) => (
              <span
                key={idx}
                className="star-twinkle auth-sky-star"
                style={{
                  left: st.left,
                  top: st.top,
                  width: st.size,
                  height: st.size,
                  animationDelay: st.delay,
                }}
              />
            ))}
          </div>
        )}

        {/* Snoopy Friends hanging out in the valley */}
        <img src={companion.companionLeft} alt="" className="auth-valley-friend auth-valley-left" />
        <img src={companion.companionRight} alt="" className="auth-valley-friend auth-valley-right" />
      </div>

      {/* Top Floating Controls Bar */}
      <header className="auth-topbar">
        <div className="auth-brand-pill">
          <img src={companion.sprite} alt="Snoopy" className="companion-thumb" />
          <DotMatrixYear year={year} color={palette.dotYear} />
        </div>

        <div className="auth-topbar-controls">
          <div className="sky-selector" role="group" aria-label="Ambiente">
            {SKY_OPTIONS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`sky-btn ${skyMode === id ? 'active' : ''}`}
                onClick={() => onSelectSkyMode(id)}
                title={id}
              >
                {Icon ? <Icon size={14} /> : t.auto}
              </button>
            ))}
          </div>

          <div className="companion-selector" role="group" aria-label="Tema Snoopy">
            {['matcha', 'durazno', 'medianoche'].map((id) => {
              const comp = COMPANIONS[id];
              return (
                <button
                  key={comp.id}
                  type="button"
                  className={`companion-btn ${companionId === comp.id ? 'active' : ''}`}
                  onClick={() => onSelectCompanion(comp.id)}
                >
                  <img src={comp.sprite} alt={comp.name[lang]} className="companion-thumb" />
                  <span>{comp.name[lang]}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="lang-pill"
            onClick={onToggleLang}
            title={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
          >
            {lang.toUpperCase()}
          </button>
        </div>
      </header>

      {/* Centered Frosted Pastel Glass Card */}
      <main className="auth-center-wrap">
        <section
          key={shakeKey}
          className={`auth-glass-card ${shakeKey > 0 && errorMsg ? 'shake' : ''}`}
          aria-label={mode === 'login' ? a.loginTab : a.registerTab}
        >
          <div className="sidebar-scallop" aria-hidden="true" />

          <div className="auth-card-inner">
            <div className="auth-hero-badge">
              <img
                src={mode === 'register' ? SPRITES.heart : companion.sprite}
                alt="Snoopy bienvenida"
                className="auth-snoopy-emblem"
              />
            </div>

            <div className="auth-heading">
              <h1>{mode === 'login' ? a.welcomeBack : a.createTitle}</h1>
              <p>{mode === 'login' ? a.loginSubtitle : a.registerSubtitle}</p>
              {cloudReady && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    marginTop: 6,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'rgba(43, 156, 103, 0.12)',
                    color: '#217a4f',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                  }}
                >
                  <Cloud size={12} />
                  {lang === 'es' ? 'Sincronizado en la nube' : 'Cloud synced across devices'}
                </span>
              )}
            </div>

            {/* Segmented Mode Switcher */}
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                id="tab-login"
                aria-selected={mode === 'login'}
                className={`auth-tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                {a.loginTab}
              </button>
              <button
                type="button"
                role="tab"
                id="tab-register"
                aria-selected={mode === 'register'}
                className={`auth-tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                {a.registerTab}
              </button>
            </div>

            {/* Validation Error Banner */}
            {errorMsg && (
              <div className="auth-error-banner" role="alert" id="auth-error">
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Email Confirmation Info Banner */}
            {infoNotice && (
              <div
                role="status"
                id="auth-info"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: 'rgba(43, 156, 103, 0.12)',
                  border: '1px solid rgba(43, 156, 103, 0.28)',
                  color: '#1e6e47',
                  fontSize: '0.84rem',
                  lineHeight: 1.4,
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{infoNotice}</span>
              </div>
            )}

            {canResendEmail && email && (
              <div style={{ textAlign: 'center', marginTop: -4 }}>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={handleResendConfirmation}
                  disabled={resending}
                  style={{ fontSize: '0.82rem' }}
                >
                  {a.resendConfirmation}
                </button>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {mode === 'register' && (
                <div className="field-group">
                  <label htmlFor="auth-name">{a.nameLabel}</label>
                  <div className="auth-input-wrap">
                    <User size={16} className="auth-input-icon" />
                    <input
                      id="auth-name"
                      type="text"
                      className="auth-input"
                      placeholder={a.namePlaceholder}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      autoComplete="name"
                      maxLength={32}
                    />
                  </div>
                </div>
              )}

              <div className="field-group">
                <label htmlFor="auth-email">{a.emailLabel}</label>
                <div className="auth-input-wrap">
                  <Mail size={16} className="auth-input-icon" />
                  <input
                    id="auth-email"
                    type="email"
                    className="auth-input"
                    placeholder={a.emailPlaceholder}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="auth-password">{a.passwordLabel}</label>
                <div className="auth-input-wrap">
                  <Lock size={16} className="auth-input-icon" />
                  <input
                    id="auth-password"
                    type={showPass ? 'text' : 'password'}
                    className="auth-input has-toggle"
                    placeholder={a.passwordPlaceholder}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={a.togglePassword}
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {mode === 'register' && password.length > 0 && (
                  <div className="pass-strength">
                    <div className="pass-strength-bars">
                      {[1, 2, 3, 4].map((lvl) => (
                        <span
                          key={lvl}
                          className="pass-strength-seg"
                          style={{
                            background:
                              strength >= lvl
                                ? strengthColors[Math.max(0, strength - 1)]
                                : 'var(--accent-soft)',
                          }}
                        />
                      ))}
                    </div>
                    <span className="pass-strength-text">
                      {strengthLabels[Math.max(0, strength - 1)]}
                    </span>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <div className="field-group">
                  <label htmlFor="auth-confirm">{a.confirmLabel}</label>
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-input-icon" />
                    <input
                      id="auth-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      className="auth-input has-toggle"
                      placeholder={a.confirmPlaceholder}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={a.togglePassword}
                    >
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && confirmPassword === password && (
                    <span className="pass-match-ok">
                      <CheckCircle2 size={13} /> {a.passwordsMatch}
                    </span>
                  )}
                </div>
              )}

              <label className="auth-remember-row">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>{a.rememberMe}</span>
              </label>

              <button
                type="submit"
                id="btn-auth-submit"
                className="btn-primary auth-submit-btn"
                disabled={submitting}
              >
                <Sparkles size={16} />
                {mode === 'login' ? a.loginCta : a.registerCta}
              </button>
            </form>

            <div className="auth-switch-footer">
              <span>{mode === 'login' ? a.noAccount : a.haveAccount}</span>{' '}
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
              >
                {mode === 'login' ? a.registerTab : a.loginTab}
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
