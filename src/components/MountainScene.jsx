import { useState, useEffect, useRef } from 'react';

// Coordinates along the scenic winding dotted trail (percentages of container width & height)
const TRAIL_WAYPOINTS = [
  { pct: 0, x: 35.5, y: 88 },
  { pct: 15, x: 47.0, y: 87 },
  { pct: 30, x: 54.5, y: 78 },
  { pct: 45, x: 42.5, y: 69 },
  { pct: 60, x: 37.5, y: 56 },
  { pct: 75, x: 49.5, y: 46 },
  { pct: 90, x: 51.0, y: 36 },
  { pct: 100, x: 47.5, y: 28 },
];

const SNOOPY_QUOTES = {
  es: [
    '¡Un pasito a la vez! 🐾',
    '¡Tú puedes hoy! ✨',
    '¡Hora de un cafecito! ☕',
    'Snoopy confía en ti ♥',
    '¡Cada paso cuenta! 🏔️',
  ],
  en: [
    'One paw at a time! 🐾',
    'You got this today! ✨',
    'Time for a cozy coffee! ☕',
    'Snoopy believes in you ♥',
    'Every step counts! 🏔️',
  ],
};

function interpolateTrail(progressPct) {
  const clamped = Math.max(0, Math.min(100, progressPct));
  for (let i = 0; i < TRAIL_WAYPOINTS.length - 1; i++) {
    const a = TRAIL_WAYPOINTS[i];
    const b = TRAIL_WAYPOINTS[i + 1];
    if (clamped >= a.pct && clamped <= b.pct) {
      const t = (clamped - a.pct) / (b.pct - a.pct || 1);
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }
  }
  return TRAIL_WAYPOINTS[TRAIL_WAYPOINTS.length - 1];
}

export default function MountainScene({ progressPct, companion, sky, lang = 'es' }) {
  const pos = interpolateTrail(progressPct);
  const { palette } = companion;

  const [hopAnim, setHopAnim] = useState(false);
  const [speechText, setSpeechText] = useState('');
  const prevPctRef = useRef(progressPct);
  const quoteIdxRef = useRef(0);
  const speechTimerRef = useRef(null);

  // Trigger joyful Snoopy hop whenever daily progress climbs!
  useEffect(() => {
    if (progressPct > prevPctRef.current) {
      setHopAnim(true);
      const t = setTimeout(() => setHopAnim(false), 680);
      if (progressPct === 100) {
        setSpeechText(lang === 'es' ? '¡Cima alcanzada! 🎉' : 'Summit reached! 🎉');
        clearTimeout(speechTimerRef.current);
        speechTimerRef.current = setTimeout(() => setSpeechText(''), 4200);
      }
      prevPctRef.current = progressPct;
      return () => clearTimeout(t);
    }
    prevPctRef.current = progressPct;
    return undefined;
  }, [progressPct, lang]);

  useEffect(() => () => clearTimeout(speechTimerRef.current), []);

  const handleTapSnoopy = () => {
    const pool = SNOOPY_QUOTES[lang] || SNOOPY_QUOTES.es;
    const msg =
      progressPct === 100
        ? lang === 'es'
          ? '¡Lo lograste hoy! 🎉🐾'
          : 'You did it today! 🎉🐾'
        : pool[quoteIdxRef.current % pool.length];
    quoteIdxRef.current += 1;
    setSpeechText(msg);
    setHopAnim(false);
    requestAnimationFrame(() => setHopAnim(true));
    setTimeout(() => setHopAnim(false), 680);
    clearTimeout(speechTimerRef.current);
    speechTimerRef.current = setTimeout(() => setSpeechText(''), 3000);
  };

  // Theme-specific floating Snoopy ambient particles
  const ambientParticles =
    companion.id === 'amor'
      ? [
          { symbol: '♥', left: '22%', bottom: '28%', delay: '0s', dur: '5.6s' },
          { symbol: '♥', left: '78%', bottom: '32%', delay: '1.8s', dur: '6.2s' },
          { symbol: '✦', left: '44%', bottom: '58%', delay: '3.1s', dur: '5.8s' },
          { symbol: '♥', left: '62%', bottom: '24%', delay: '2.4s', dur: '6.6s' },
        ]
      : companion.id === 'musica'
        ? [
            { symbol: '♪', left: '23%', bottom: '28%', delay: '0s', dur: '5.2s' },
            { symbol: '♫', left: '79%', bottom: '34%', delay: '1.4s', dur: '6.0s' },
            { symbol: '♪', left: '48%', bottom: '56%', delay: '2.7s', dur: '5.5s' },
            { symbol: '✦', left: '64%', bottom: '26%', delay: '3.5s', dur: '6.4s' },
          ]
        : [
            { symbol: '🐾', left: '23%', bottom: '26%', delay: '0.2s', dur: '6.2s' },
            { symbol: '✦', left: '77%', bottom: '34%', delay: '1.6s', dur: '5.8s' },
            { symbol: '✦', left: '42%', bottom: '58%', delay: '2.9s', dur: '6.4s' },
          ];

  return (
    <div className="mountain-scene-layer">
      <svg
        className="mountain-svg"
        viewBox="0 0 1000 320"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="sunGlowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={sky.sunColor} stopOpacity="1" />
            <stop offset="55%" stopColor={sky.sunColor} stopOpacity="0.45" />
            <stop offset="100%" stopColor={sky.sunColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="groundGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky.ground} stopOpacity="0.95" />
            <stop offset="100%" stopColor={sky.bgBot} stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Stars + Shooting Star during Night Mode */}
        {sky.stars && (
          <g>
            <g fill="#FFF7D6">
              {[
                [80, 42, 2.2], [150, 74, 1.6], [260, 35, 2.4], [380, 60, 1.8],
                [570, 38, 2.2], [650, 68, 1.6], [760, 42, 2.1], [890, 58, 2.5],
                [930, 92, 1.5], [190, 110, 1.4], [610, 98, 1.7], [835, 86, 1.9],
              ].map(([cx, cy, r], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={r}
                  className="star-twinkle"
                  style={{ animationDelay: `${(idx % 5) * 0.6}s` }}
                />
              ))}
            </g>
            <line
              x1="640"
              y1="26"
              x2="702"
              y2="54"
              stroke="#FFF9DF"
              strokeWidth="2"
              strokeLinecap="round"
              className="shooting-star"
            />
          </g>
        )}

        {/* Glowing Sun (with gentle pulse) or Real Crescent Moon */}
        <circle cx="245" cy="140" r="68" fill="url(#sunGlowGrad)" className="sun-pulse" />
        {sky.stars ? (
          <path
            d="M 251 116 A 24 24 0 1 0 268 154 A 19 19 0 1 1 251 116 Z"
            fill={sky.sunColor}
          />
        ) : (
          <circle cx="245" cy="140" r="28" fill={sky.sunColor} opacity="0.96" />
        )}

        {/* Gliding Tiny Woodstock-inspired Sky Birds (Day / Dawn / Sunset) */}
        {!sky.stars && (
          <g className="sky-birds" fill="none" stroke={palette.flagStroke} strokeWidth="1.8" strokeLinecap="round" opacity="0.55">
            <path d="M352 72 q5 -6 10 0 q5 -6 10 0" />
            <path d="M380 86 q4 -5 8 0 q4 -5 8 0" />
          </g>
        )}

        {/* Soft Drifting Clouds */}
        <g className="cloud-drift-1" fill={sky.cloud}>
          <path d="M580 56 a14 14 0 0 1 26 -6 a18 18 0 0 1 32 4 a12 12 0 0 1 12 16 h-74 a10 10 0 0 1 4 -14 z" />
        </g>
        <g className="cloud-drift-2" fill={sky.cloud}>
          <path d="M512 112 a12 12 0 0 1 22 -5 a15 15 0 0 1 26 4 a10 10 0 0 1 10 13 h-62 a8 8 0 0 1 4 -12 z" />
          <path d="M745 128 a15 15 0 0 1 28 -7 a20 20 0 0 1 36 5 a13 13 0 0 1 14 17 h-84 a11 11 0 0 1 6 -15 z" />
        </g>

        {/* Distant Side Mountains */}
        <polygon points="-20,275 110,125 225,275" fill={sky.mtSide} />
        <polygon points="110,125 142,275 225,275" fill={sky.mtSideShade} />

        <polygon points="590,275 730,122 865,275" fill={sky.mtBack} />
        <polygon points="730,122 768,275 865,275" fill={sky.mtBackShade} />

        <polygon points="775,275 935,98 1060,275" fill={sky.mtSide} />
        <polygon points="935,98 965,275 1060,275" fill={sky.mtSideShade} />

        {/* Centerpiece Hero Mountain */}
        <polygon points="205,278 475,52 750,278" fill={sky.mtMainLeft} />
        <polygon points="475,52 518,278 750,278" fill={sky.mtMainRight} />

        {/* Scalloped Snow Cap on Hero Peak */}
        <path
          d="M475,52 L404,112 Q422,124 438,112 Q456,126 476,114 Q498,128 515,113 Q533,124 548,113 Z"
          fill={sky.snow}
        />

        {/* Animated Fluttering Summit Flag */}
        <g>
          <line x1="475" y1="54" x2="475" y2="10" stroke={palette.flagStroke} strokeWidth="2.8" strokeLinecap="round" />
          <polygon
            points="476,14 510,23 476,33"
            fill={progressPct === 100 ? palette.accent : palette.flagFill}
            stroke={palette.flagStroke}
            strokeWidth="1.6"
            className="summit-flag-wave"
          />
          <circle cx="475" cy="9" r="3.5" fill="#F5BE4F" />
        </g>

        {/* Soft Rolling Meadow Ground */}
        <rect x="0" y="264" width="1000" height="60" fill="url(#groundGrad)" />

        {/* Winding Dotted Progress Path */}
        <path
          d="M 355 282 C 445 286, 560 272, 545 248 C 528 224, 412 232, 386 196 C 362 164, 488 158, 508 134 C 525 114, 495 92, 475 76"
          fill="none"
          stroke={palette.trailColor}
          strokeWidth="3.5"
          strokeDasharray="1 10"
          strokeLinecap="round"
          opacity="0.92"
        />

        {/* Milestone Flags along trail (25%, 50%, 75%) */}
        {[
          { x: 548, y: 245, reached: progressPct >= 25 },
          { x: 425, y: 215, reached: progressPct >= 50 },
          { x: 500, y: 142, reached: progressPct >= 75 },
        ].map((f, i) => (
          <g key={i} transform={`translate(${f.x}, ${f.y})`}>
            <line x1="0" y1="16" x2="0" y2="-4" stroke={palette.flagStroke} strokeWidth="2" />
            <polygon
              points="1,-3 16,2 1,7"
              fill={f.reached ? palette.accent : palette.flagFill}
              stroke={palette.flagStroke}
              strokeWidth="1.3"
            />
          </g>
        ))}

        {/* Cute Storybook Trees — Left */}
        <g transform="translate(55, 224)" className="tree-sway">
          <rect x="13" y="30" width="4" height="18" rx="2" fill="#8C6D68" />
          <circle cx="15" cy="22" r="14" fill={sky.tree1} />
          <circle cx="10" cy="18" r="6" fill="rgba(255,255,255,0.22)" />
        </g>
        <g transform="translate(105, 232)" className="tree-sway-alt">
          <rect x="10" y="24" width="3.5" height="14" rx="2" fill="#8C6D68" />
          <circle cx="12" cy="18" r="11" fill={sky.tree2} />
        </g>
        <g transform="translate(142, 228)" className="tree-sway">
          <rect x="12" y="26" width="3.5" height="16" rx="2" fill="#8C6D68" />
          <circle cx="14" cy="19" r="12" fill={sky.tree1} />
        </g>

        {/* Cute Storybook Trees — Right */}
        <g transform="translate(585, 228)" className="tree-sway-alt">
          <rect x="11" y="28" width="4" height="16" rx="2" fill="#8C6D68" />
          <circle cx="13" cy="20" r="13" fill={sky.tree2} />
        </g>
        <g transform="translate(778, 220)" className="tree-sway">
          <rect x="13" y="32" width="4" height="18" rx="2" fill="#8C6D68" />
          <circle cx="15" cy="22" r="15" fill={sky.tree1} />
          <circle cx="10" cy="17" r="6" fill="rgba(255,255,255,0.2)" />
        </g>

        {/* Base Camp Scout Tent */}
        <g transform="translate(278, 240)">
          <polygon points="0,38 28,2 56,38" fill={palette.tentMain} />
          <polygon points="28,2 40,38 56,38" fill={palette.tentShade} />
          <polygon points="20,38 28,17 36,38" fill="#FFF3D1" opacity="0.9" />
          <line x1="28" y1="2" x2="28" y2="-4" stroke={palette.flagStroke} strokeWidth="2" />
        </g>

        {/* Snoopy's Iconic Red Doghouse + Cozy Rising Chimney Smoke */}
        <g transform="translate(642, 206)">
          {/* Soft rising smoke puffs */}
          <circle cx="69" cy="-4" r="5" fill="#FFFFFF" opacity="0.55" className="chimney-smoke smoke-1" />
          <circle cx="72" cy="-14" r="6.5" fill="#FFFFFF" opacity="0.4" className="chimney-smoke smoke-2" />
          <circle cx="68" cy="-24" r="8" fill="#FFFFFF" opacity="0.28" className="chimney-smoke smoke-3" />
          {/* Chimney */}
          <rect x="64" y="4" width="11" height="22" rx="2" fill={palette.doghouseRoofShade} />
          {/* Walls */}
          <rect x="10" y="34" width="84" height="44" rx="4" fill={palette.doghouseWall} stroke={palette.doghouseRoofShade} strokeWidth="1.5" />
          {/* Pitched Roof */}
          <polygon points="2,38 52,2 102,38" fill={palette.doghouseRoof} />
          <polygon points="52,2 102,38 86,38 52,14" fill={palette.doghouseRoofShade} opacity="0.45" />
          {/* Snow trim on roof */}
          <path d="M2,38 L52,2 L102,38 L92,38 L52,10 L12,38 Z" fill={sky.snow} opacity="0.85" />
          {/* Arched Doghouse Door */}
          <path d="M22,78 L22,55 A11,11 0 0 1 44,55 L44,78 Z" fill="#3B242E" />
          {/* Cozy Glowing Windows */}
          <rect x="54" y="48" width="14" height="14" rx="3" fill={sky.windowGlow} stroke={palette.doghouseRoofShade} strokeWidth="1.2" />
          <line x1="61" y1="48" x2="61" y2="62" stroke={palette.doghouseRoofShade} strokeWidth="1" />
          <line x1="54" y1="55" x2="68" y2="55" stroke={palette.doghouseRoofShade} strokeWidth="1" />
          <rect x="73" y="48" width="14" height="14" rx="3" fill={sky.windowGlow} stroke={palette.doghouseRoofShade} strokeWidth="1.2" />
          <line x1="80" y1="48" x2="80" y2="62" stroke={palette.doghouseRoofShade} strokeWidth="1" />
          <line x1="73" y1="55" x2="87" y2="55" stroke={palette.doghouseRoofShade} strokeWidth="1" />
          {/* Tiny Heart Plaque above door */}
          <circle cx="33" cy="34" r="3" fill={palette.accent} />
        </g>

        {/* Little scattered blossoms / paw dots on ground */}
        <g fill={palette.accent} opacity="0.35">
          <circle cx="195" cy="296" r="2.5" />
          <circle cx="240" cy="304" r="2" />
          <circle cx="690" cy="295" r="2.5" />
          <circle cx="885" cy="292" r="2.5" />
          <circle cx="940" cy="305" r="2" />
        </g>
      </svg>

      {/* Theme-Reactive Floating Snoopy Particles (Hearts / Notes / Paws) */}
      <div className="ambient-particles" aria-hidden="true">
        {ambientParticles.map((p, idx) => (
          <span
            key={idx}
            className="ambient-particle"
            style={{
              left: p.left,
              bottom: p.bottom,
              animationDelay: p.delay,
              animationDuration: p.dur,
              color: palette.accent,
            }}
          >
            {p.symbol}
          </span>
        ))}
      </div>

      {/* 100% Summit Confetti Celebration */}
      {progressPct === 100 && (
        <div className="summit-confetti" aria-hidden="true">
          {[
            { ch: '✦', left: '38%', delay: '0s', color: '#F5BE4F' },
            { ch: '♥', left: '44%', delay: '0.4s', color: palette.accent },
            { ch: '★', left: '50%', delay: '0.2s', color: '#F5BE4F' },
            { ch: '♥', left: '56%', delay: '0.7s', color: palette.accent },
            { ch: '✦', left: '61%', delay: '0.5s', color: '#7DD3FC' },
          ].map((c, idx) => (
            <span
              key={idx}
              className="confetti-spark"
              style={{ left: c.left, animationDelay: c.delay, color: c.color }}
            >
              {c.ch}
            </span>
          ))}
        </div>
      )}

      {/* Companion Snoopy cheering at base camp */}
      <img
        src={companion.companionLeft}
        alt=""
        className="scene-friend scene-friend-left"
      />

      {/* Companion Snoopy chilling next to the doghouse */}
      <img
        src={companion.companionRight}
        alt=""
        className="scene-friend scene-friend-right"
      />

      {/* Active Interactive Snoopy climbing along the mountain trail! */}
      <button
        type="button"
        className={`climber-marker ${hopAnim ? 'is-hopping' : ''}`}
        style={{
          left: `${pos.x}%`,
          top: `${pos.y}%`,
        }}
        onClick={handleTapSnoopy}
        aria-label={lang === 'es' ? 'Saludar a Snoopy' : 'Say hi to Snoopy'}
        title={lang === 'es' ? 'Toca a Snoopy 🐾' : 'Tap Snoopy 🐾'}
      >
        {speechText && <span className="snoopy-speech-bubble">{speechText}</span>}
        <span className="climber-pct-bubble">{progressPct}%</span>
        <img
          src={companion.sprite}
          alt="Snoopy progreso diario"
          className="climber-sprite"
        />
      </button>
    </div>
  );
}
