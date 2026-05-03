import type { Shift } from "../types";

export function currentMentoringDay(shifts: Shift[]): 1 | 2 | 3 {
  const today = new Date().toISOString().slice(0, 10);
  const reached = shifts
    .filter((s) => s.shift_date <= today)
    .map((s) => s.day_number)
    .sort((a, b) => b - a);
  if (reached.length === 0) return 1;
  const max = reached[0];
  return (Math.max(1, Math.min(3, max)) as 1 | 2 | 3);
}

type IconProps = { className?: string; title?: string };

export function AshesIcon({ className, title = "Day 1: Ashes" }: IconProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <defs>
        <radialGradient id="ash-glow" cx="50%" cy="60%" r="50%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Glowing aura under the pile */}
      <ellipse
        cx="50"
        cy="78"
        rx="40"
        ry="14"
        fill="url(#ash-glow)"
        className="phx-ash-glow"
      />

      {/* Smoke wisps rising */}
      <g className="phx-smoke-1">
        <ellipse cx="42" cy="35" rx="3" ry="6" fill="#cbd5e1" opacity="0.4" />
      </g>
      <g className="phx-smoke-2">
        <ellipse cx="55" cy="28" rx="2.5" ry="5" fill="#94a3b8" opacity="0.35" />
      </g>
      <g className="phx-smoke-3">
        <ellipse cx="62" cy="40" rx="2" ry="4" fill="#cbd5e1" opacity="0.3" />
      </g>

      {/* Charred logs */}
      <ellipse cx="50" cy="76" rx="32" ry="9" fill="#27272a" />
      <ellipse cx="50" cy="73" rx="27" ry="6" fill="#3f3f46" />
      <line x1="28" y1="74" x2="72" y2="74" stroke="#18181b" strokeWidth="1.5" />
      <line x1="33" y1="71" x2="68" y2="71" stroke="#18181b" strokeWidth="1" />

      {/* Embers — each pulses on its own rhythm */}
      <circle cx="38" cy="72" r="2.5" fill="#f97316" className="phx-ember-1" />
      <circle cx="48" cy="69" r="2" fill="#dc2626" className="phx-ember-2" />
      <circle cx="56" cy="71" r="2.8" fill="#fbbf24" className="phx-ember-3" />
      <circle cx="64" cy="73" r="1.8" fill="#ef4444" className="phx-ember-1" />
    </svg>
  );
}

export function FledglingIcon({
  className,
  title = "Day 2: Fledgling",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <defs>
        <radialGradient id="fledg-body" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
        <radialGradient id="fledg-head" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="100%" stopColor="#fb923c" />
        </radialGradient>
      </defs>

      {/* Soft body glow */}
      <ellipse
        cx="50"
        cy="60"
        rx="36"
        ry="22"
        fill="#fed7aa"
        opacity="0.25"
        className="phx-glow-soft"
      />

      {/* Tail flames */}
      <path
        d="M40 78 L36 92 L44 84 L48 90 Z"
        fill="#dc2626"
        className="phx-flame-1"
      />
      <path
        d="M50 80 L46 94 L52 86 L58 92 L54 82 Z"
        fill="#f97316"
        className="phx-flame-2"
      />

      {/* Wings — flap on group */}
      <g className="phx-wing-left-small" style={{ transformOrigin: "40px 55px" }}>
        <path
          d="M40 55 Q22 50 25 65 Q35 60 40 62 Z"
          fill="#ea580c"
        />
      </g>
      <g className="phx-wing-right-small" style={{ transformOrigin: "60px 55px" }}>
        <path d="M60 55 Q78 50 75 65 Q65 60 60 62 Z" fill="#ea580c" />
      </g>

      {/* Body */}
      <ellipse cx="50" cy="58" rx="20" ry="17" fill="url(#fledg-body)" />

      {/* Head */}
      <circle cx="50" cy="38" r="13" fill="url(#fledg-head)" />

      {/* Tiny crest */}
      <path d="M48 26 L50 18 L52 26 Z" fill="#dc2626" />

      {/* Beak */}
      <polygon points="50,40 58,44 50,47" fill="#fbbf24" />

      {/* Eye */}
      <circle cx="46" cy="36" r="2" fill="#000" />
      <circle cx="46.5" cy="35.5" r="0.7" fill="#fff" />

      {/* Feet */}
      <line x1="45" y1="74" x2="44" y2="80" stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="55" y1="74" x2="56" y2="80" stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function TruePhoenixIcon({
  className,
  title = "Day 3: True Phoenix",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <defs>
        <radialGradient id="phx-aura" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.6" />
          <stop offset="60%" stopColor="#f97316" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="phx-wing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
        <radialGradient id="phx-body-grad" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="60%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#b91c1c" />
        </radialGradient>
      </defs>

      {/* Aura */}
      <circle
        cx="50"
        cy="50"
        r="48"
        fill="url(#phx-aura)"
        className="phx-aura-pulse"
      />

      {/* Tail flames — animated flicker */}
      <g className="phx-flame-1">
        <path
          d="M50 70 L36 96 L48 84 L50 98 L52 84 L64 96 Z"
          fill="#dc2626"
        />
      </g>
      <g className="phx-flame-2">
        <path d="M50 73 L42 92 L50 82 L58 92 Z" fill="#f97316" />
      </g>
      <g className="phx-flame-3">
        <path d="M50 76 L46 88 L50 80 L54 88 Z" fill="#fbbf24" />
      </g>

      {/* Wings — large, animated flap */}
      <g
        className="phx-wing-left-big"
        style={{ transformOrigin: "50px 50px" }}
      >
        <path
          d="M50 50 Q22 30 5 50 Q15 48 22 52 Q30 50 38 54 Z"
          fill="url(#phx-wing)"
        />
      </g>
      <g
        className="phx-wing-right-big"
        style={{ transformOrigin: "50px 50px" }}
      >
        <path
          d="M50 50 Q78 30 95 50 Q85 48 78 52 Q70 50 62 54 Z"
          fill="url(#phx-wing)"
        />
      </g>

      {/* Body */}
      <ellipse cx="50" cy="52" rx="13" ry="18" fill="url(#phx-body-grad)" />

      {/* Neck/upper body line */}
      <path
        d="M44 38 Q50 28 56 38"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="0.8"
        opacity="0.6"
      />

      {/* Head */}
      <circle cx="50" cy="32" r="10" fill="#fb923c" />

      {/* Crest plumes (3 flames on the head) */}
      <g className="phx-crest">
        <path d="M44 26 L42 14 L48 22 Z" fill="#dc2626" />
        <path d="M50 22 L50 10 L52 24 Z" fill="#f97316" />
        <path d="M56 26 L58 14 L52 22 Z" fill="#dc2626" />
      </g>

      {/* Beak */}
      <polygon points="50,34 60,38 50,42" fill="#fde047" />

      {/* Eye */}
      <circle cx="47" cy="30" r="1.8" fill="#000" />
      <circle cx="47.5" cy="29.5" r="0.7" fill="#fff" />

      {/* Sparkles around */}
      <circle cx="20" cy="20" r="1.5" fill="#fde047" className="phx-spark-1" />
      <circle cx="82" cy="22" r="1.2" fill="#fde047" className="phx-spark-2" />
      <circle cx="78" cy="78" r="1" fill="#f97316" className="phx-spark-3" />
      <circle cx="18" cy="72" r="1.3" fill="#fbbf24" className="phx-spark-1" />
    </svg>
  );
}

export function PhoenixForDay({
  day,
  className,
}: {
  day: 1 | 2 | 3;
  className?: string;
}) {
  if (day === 1) return <AshesIcon className={className} />;
  if (day === 2) return <FledglingIcon className={className} />;
  return <TruePhoenixIcon className={className} />;
}
