/**
 * Home-page illustration: a two-wheeler crash on a highway at sunset. A bystander calls for help,
 * the 108 ambulance is on its way, and the trauma hospital waits at the end of the road.
 * The setting sun doubles as the golden-hour clock, with the first 17 minutes already used.
 * Colours come from CSS variables, so the same scene turns to dusk in the dark theme.
 */
const TICKS = Array.from({ length: 60 }, (_, i) => i);

export default function HeroScene() {
  const cx = 455, cy = 262, r = 132;
  const at = (min: number, rr: number) => {
    const a = (min / 60) * Math.PI * 2;
    return [cx + rr * Math.sin(a), cy - rr * Math.cos(a)];
  };
  const [ex, ey] = at(17, r - 10);
  const [hx, hy] = at(17, r - 34);
  return (
    <svg viewBox="0 0 720 470" role="img" aria-label="A bystander calls for help after a scooter crash while a 108 ambulance drives to a trauma hospital at sunset"
      style={{ display: "block", width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--sky-1)" }} />
          <stop offset="1" style={{ stopColor: "var(--sky-2)" }} />
        </linearGradient>
        <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4c2" />
          <stop offset="1" stopColor="#ffd23f" />
        </linearGradient>
        <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--asphalt)" }} />
          <stop offset="1" stopColor="#3a3833" />
        </linearGradient>
        <clipPath id="frame"><rect width="720" height="470" rx="10" /></clipPath>
      </defs>
      <g clipPath="url(#frame)">
        <rect width="720" height="470" fill="url(#sky)" />

        {/* the sun is the golden-hour clock */}
        <circle cx={cx} cy={cy} r={r + 26} fill="#fff1b8" opacity="0.28" />
        <circle cx={cx} cy={cy} r={r} fill="url(#sun)" />
        {TICKS.map((m) => {
          const [x1, y1] = at(m, r - 6), [x2, y2] = at(m, r - (m % 5 ? 13 : 22));
          return <line key={m} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b8670a" strokeWidth={m % 15 ? 1.6 : 3.2} strokeLinecap="round" opacity={m % 5 ? 0.45 : 0.8} />;
        })}
        <path d={`M${cx} ${cy - (r - 10)} A${r - 10} ${r - 10} 0 0 1 ${ex} ${ey}`} fill="none" stroke="#d7261e" strokeWidth="9" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="#5b3204" strokeWidth="6" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={cx} y2={cy - r + 40} stroke="#5b3204" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
        <circle cx={cx} cy={cy} r="8" fill="#5b3204" />

        {/* far and near hills */}
        <path d="M0 300 C 90 250 170 262 250 284 C 330 306 380 262 470 258 C 560 254 640 290 720 270 V470 H0Z" style={{ fill: "var(--hill-1)" }} opacity="0.75" />
        <path d="M0 334 C 120 300 220 318 330 326 C 440 334 540 306 720 318 V470 H0Z" style={{ fill: "var(--hill-2)" }} />

        {/* hospital */}
        <g transform="translate(560 188)">
          <rect x="0" y="40" width="150" height="128" fill="#f7f5ef" />
          <rect x="0" y="40" width="150" height="10" fill="#e2ded3" />
          <rect x="108" y="40" width="42" height="128" fill="#e7e3d8" />
          {[0, 1, 2].map((row) => [0, 1, 2].map((col) => (
            <rect key={`${row}${col}`} x={14 + col * 30} y={62 + row * 30} width="18" height="16" rx="2" fill="#9cc3e6" opacity={row === 2 && col === 1 ? 0 : 1} />
          )))}
          <rect x="44" y="124" width="34" height="44" fill="#5a7fa6" />
          <rect x="47" y="0" width="56" height="34" rx="5" fill="#fff" stroke="#d7261e" strokeWidth="3" />
          <path d="M75 6v22M64 17h22" stroke="#d7261e" strokeWidth="7" />
          <rect x="72" y="34" width="6" height="8" fill="#c9c4b7" />
        </g>
        <g transform="translate(528 262)">
          <rect x="10" y="24" width="4" height="70" fill="#6e6a60" />
          <rect x="0" y="0" width="26" height="26" rx="3" fill="#1a56c4" />
          <text x="13" y="20" textAnchor="middle" fontFamily="var(--font-display), Arial Narrow, sans-serif" fontWeight="800" fontSize="20" fill="#fff">H</text>
        </g>

        {/* verge and road */}
        <rect x="0" y="352" width="720" height="16" style={{ fill: "var(--verge)" }} />
        <rect x="0" y="366" width="720" height="104" fill="url(#road)" />
        <rect x="0" y="372" width="720" height="3" fill="#f2efe6" opacity="0.85" />
        <rect x="0" y="458" width="720" height="3" fill="#f2efe6" opacity="0.85" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 66 - 10} y="414" width="38" height="5" fill="#ffc21a" />)}

        {/* ambulance heading for the hospital */}
        <g transform="translate(290 302)">
          <ellipse cx="88" cy="96" rx="96" ry="7" fill="#000" opacity="0.28" />
          {[0, 1, 2].map((i) => <rect key={i} x={-46 + i * 8} y={30 + i * 18} width={30 - i * 6} height="4" rx="2" fill="#fff" opacity="0.5" />)}
          <path d="M0 22h120v66H0z" fill="#fbfaf6" />
          <path d="M120 38h32l24 26v24h-56z" fill="#fbfaf6" />
          <path d="M126 44h24l18 20h-42z" fill="#8fc0e8" />
          <rect x="0" y="62" width="176" height="10" fill="#d7261e" />
          <rect x="0" y="72" width="176" height="4" fill="#ffc21a" />
          <text x="54" y="54" textAnchor="middle" fontFamily="var(--font-display), Arial Narrow, sans-serif" fontWeight="800" fontSize="26" fill="#d7261e">108</text>
          <path d="M92 32v22M81 43h22" stroke="#1a56c4" strokeWidth="6" />
          <rect x="40" y="12" width="40" height="10" rx="3" fill="#1a56c4" />
          <rect x="40" y="12" width="20" height="10" rx="3" fill="#d7261e" />
          <path d="M38 6l-8-6M82 6l8-6M60 4V-6" stroke="#ffc21a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="36" cy="88" r="15" fill="#22211e" /><circle cx="36" cy="88" r="6" fill="#bdb8ab" />
          <circle cx="142" cy="88" r="15" fill="#22211e" /><circle cx="142" cy="88" r="6" fill="#bdb8ab" />
          <rect x="170" y="66" width="8" height="8" rx="2" fill="#ffe27a" />
        </g>

        {/* crash scene: scooter on its side, helmet, bystander calling 108 */}
        <g transform="translate(34 330)">
          <ellipse cx="80" cy="64" rx="84" ry="7" fill="#000" opacity="0.3" />
          <g transform="rotate(-78 70 54)">
            <circle cx="40" cy="54" r="14" fill="#22211e" /><circle cx="40" cy="54" r="5" fill="#9b968a" />
            <circle cx="104" cy="54" r="14" fill="#22211e" /><circle cx="104" cy="54" r="5" fill="#9b968a" />
          </g>
          <path d="M44 66c4-18 18-26 40-26h30c12 0 20 8 22 20l2 6z" fill="#2f6fd0" />
          <path d="M120 44l16-14" stroke="#4b4a44" strokeWidth="5" strokeLinecap="round" />
          <path d="M60 42h40" stroke="#1d4f9e" strokeWidth="6" strokeLinecap="round" />
          <path d="M150 62a14 12 0 0 1 28 0z" fill="#d7261e" />
          <rect x="150" y="60" width="28" height="4" fill="#9e1a14" />
        </g>
        <g transform="translate(196 236)">
          <ellipse cx="34" cy="160" rx="34" ry="6" fill="#000" opacity="0.3" />
          <path d="M18 96h12l-2 62h-12z" fill="#2d3550" />
          <path d="M36 96h12l2 62h-12z" fill="#262d45" />
          <path d="M12 46c0-10 8-16 22-16s22 6 22 16l2 54H10z" fill="#0d7a4c" />
          <path d="M52 50c10 4 14 16 8 26l-10 4" fill="none" stroke="#0d7a4c" strokeWidth="11" strokeLinecap="round" />
          <circle cx="34" cy="16" r="15" fill="#8a5a3c" />
          <path d="M19 12c2-10 10-14 17-14 9 0 14 6 14 12-8-4-18-4-31 2z" fill="#1f1a16" />
          <rect x="46" y="4" width="11" height="19" rx="2" fill="#16140f" transform="rotate(14 51 13)" />
          <rect x="48" y="7" width="7" height="12" rx="1" fill="#ff4636" transform="rotate(14 51 13)" />
          {[12, 22, 32].map((rr, i) => (
            <path key={rr} d={`M${62 + rr * 0.3} ${-2 - rr * 0.6} a${rr} ${rr} 0 0 1 ${rr * 0.7} ${rr * 0.7}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity={0.9 - i * 0.25} />
          ))}
        </g>
      </g>
    </svg>
  );
}
