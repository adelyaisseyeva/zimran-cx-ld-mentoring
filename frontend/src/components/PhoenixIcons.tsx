import { useState } from "react";
import type { Shift } from "../types";

export function currentMentoringDay(shifts: Shift[]): 1 | 2 | 3 {
  const today = new Date().toISOString().slice(0, 10);
  const reached = shifts
    .filter((s) => s.shift_date <= today)
    .map((s) => s.day_number)
    .sort((a, b) => b - a);
  if (reached.length === 0) return 1;
  const max = reached[0];
  return Math.max(1, Math.min(3, max)) as 1 | 2 | 3;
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
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.7" />
          <stop offset="60%" stopColor="#dc2626" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="log-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#52525b" />
          <stop offset="50%" stopColor="#3f3f46" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
        <radialGradient id="ember-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="40%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#dc2626" />
        </radialGradient>
      </defs>

      {/* Glowing aura under the pile */}
      <ellipse
        cx="50"
        cy="80"
        rx="42"
        ry="14"
        fill="url(#ash-glow)"
        className="phx-ash-glow"
      />

      {/* Smoke columns rising and curling */}
      <g style={{ transformOrigin: "44px 38px" }}>
        <ellipse
          cx="44"
          cy="38"
          rx="3.5"
          ry="6"
          fill="#cbd5e1"
          opacity="0.5"
          className="phx-smoke-1"
        />
      </g>
      <g style={{ transformOrigin: "55px 32px" }}>
        <ellipse
          cx="55"
          cy="32"
          rx="3"
          ry="5.5"
          fill="#94a3b8"
          opacity="0.45"
          className="phx-smoke-2"
        />
      </g>
      <g style={{ transformOrigin: "62px 42px" }}>
        <ellipse
          cx="62"
          cy="42"
          rx="2.5"
          ry="5"
          fill="#cbd5e1"
          opacity="0.4"
          className="phx-smoke-3"
        />
      </g>

      {/* Rising glowing embers (small particles) */}
      <circle
        cx="46"
        cy="65"
        r="0.9"
        fill="#fbbf24"
        className="phx-rising-ember-1"
      />
      <circle
        cx="58"
        cy="68"
        r="0.8"
        fill="#f97316"
        className="phx-rising-ember-2"
      />

      {/* Falling ash particles */}
      <circle
        cx="35"
        cy="78"
        r="0.7"
        fill="#a8a29e"
        className="phx-ash-fall-1"
      />
      <circle
        cx="65"
        cy="80"
        r="0.6"
        fill="#a8a29e"
        className="phx-ash-fall-2"
      />

      {/* Charred logs - layered for depth */}
      <ellipse cx="50" cy="80" rx="34" ry="9" fill="url(#log-grad)" />
      <ellipse cx="42" cy="74" rx="20" ry="5" fill="#3f3f46" />
      <ellipse cx="58" cy="76" rx="22" ry="6" fill="#27272a" />

      {/* Cracks / wood-grain on logs */}
      <line
        x1="22"
        y1="78"
        x2="78"
        y2="78"
        stroke="#fbbf24"
        strokeWidth="0.6"
        opacity="0.6"
      />
      <line
        x1="28"
        y1="74"
        x2="68"
        y2="74"
        stroke="#dc2626"
        strokeWidth="0.5"
        opacity="0.7"
      />
      <line
        x1="35"
        y1="71"
        x2="60"
        y2="71"
        stroke="#fbbf24"
        strokeWidth="0.4"
        opacity="0.5"
      />

      {/* Embers — 5 of them, each on its own irregular flicker */}
      <circle
        cx="36"
        cy="72"
        r="2.2"
        fill="url(#ember-core)"
        className="phx-ember-1"
      />
      <circle
        cx="46"
        cy="68"
        r="1.8"
        fill="url(#ember-core)"
        className="phx-ember-2"
      />
      <circle
        cx="55"
        cy="70"
        r="2.6"
        fill="url(#ember-core)"
        className="phx-ember-3"
      />
      <circle
        cx="63"
        cy="73"
        r="1.6"
        fill="url(#ember-core)"
        className="phx-ember-4"
      />
      <circle
        cx="50"
        cy="74"
        r="1.2"
        fill="url(#ember-core)"
        className="phx-ember-5"
      />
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
        <radialGradient id="fledg-body" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="55%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#c2410c" />
        </radialGradient>
        <radialGradient id="fledg-head" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="60%" stopColor="#fdba74" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
        <linearGradient id="fledg-wing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
      </defs>

      {/* Soft body glow */}
      <ellipse
        cx="50"
        cy="58"
        rx="38"
        ry="24"
        fill="#fed7aa"
        opacity="0.3"
        className="phx-glow-soft"
      />

      {/* Tail flames behind body */}
      <g style={{ transformOrigin: "50% 100%" }}>
        <path
          d="M40 78 L34 95 L42 86 L46 92 L44 80 Z"
          fill="#dc2626"
          className="phx-flame-1"
        />
      </g>
      <g style={{ transformOrigin: "50% 100%" }}>
        <path
          d="M50 80 L46 96 L52 86 L58 94 L54 82 Z"
          fill="#f97316"
          className="phx-flame-2"
        />
      </g>
      <g style={{ transformOrigin: "50% 100%" }}>
        <path
          d="M60 78 L66 92 L60 84 L56 90 L58 80 Z"
          fill="#fbbf24"
          className="phx-flame-3"
        />
      </g>

      {/* Wings — flapping group with two-stage motion */}
      <g
        className="phx-wing-left-small"
        style={{ transformOrigin: "40px 55px" }}
      >
        <path
          d="M40 55 Q22 48 22 65 Q30 64 36 60 Q40 60 40 62 Z"
          fill="url(#fledg-wing)"
        />
        {/* feather details */}
        <line
          x1="38"
          y1="58"
          x2="28"
          y2="62"
          stroke="#9a3412"
          strokeWidth="0.5"
          opacity="0.7"
        />
        <line
          x1="38"
          y1="60"
          x2="30"
          y2="65"
          stroke="#9a3412"
          strokeWidth="0.5"
          opacity="0.7"
        />
      </g>
      <g
        className="phx-wing-right-small"
        style={{ transformOrigin: "60px 55px" }}
      >
        <path
          d="M60 55 Q78 48 78 65 Q70 64 64 60 Q60 60 60 62 Z"
          fill="url(#fledg-wing)"
        />
        <line
          x1="62"
          y1="58"
          x2="72"
          y2="62"
          stroke="#9a3412"
          strokeWidth="0.5"
          opacity="0.7"
        />
        <line
          x1="62"
          y1="60"
          x2="70"
          y2="65"
          stroke="#9a3412"
          strokeWidth="0.5"
          opacity="0.7"
        />
      </g>

      {/* Body — breathing */}
      <g className="phx-breathe">
        <ellipse cx="50" cy="58" rx="20" ry="18" fill="url(#fledg-body)" />
        {/* Belly highlight */}
        <ellipse
          cx="50"
          cy="64"
          rx="13"
          ry="10"
          fill="#fed7aa"
          opacity="0.4"
        />
        {/* Down feather lines */}
        <path
          d="M42 50 Q44 55 46 58"
          fill="none"
          stroke="#c2410c"
          strokeWidth="0.5"
          opacity="0.4"
        />
        <path
          d="M58 50 Q56 55 54 58"
          fill="none"
          stroke="#c2410c"
          strokeWidth="0.5"
          opacity="0.4"
        />
      </g>

      {/* Head with breathing */}
      <g className="phx-breathe">
        <circle cx="50" cy="36" r="13" fill="url(#fledg-head)" />
        {/* Head highlight */}
        <circle cx="46" cy="32" r="4" fill="#fef3c7" opacity="0.5" />
      </g>

      {/* Tiny crest tuft */}
      <g className="phx-crest-1">
        <path d="M48 24 L50 16 L52 24 Z" fill="#dc2626" />
      </g>

      {/* Beak */}
      <polygon points="50,38 59,42 50,46" fill="#fbbf24" />
      <line
        x1="50"
        y1="42"
        x2="59"
        y2="42"
        stroke="#92400e"
        strokeWidth="0.3"
      />

      {/* Eye with blink */}
      <g className="phx-blink" style={{ transformOrigin: "46px 35px" }}>
        <circle cx="46" cy="35" r="2.2" fill="#000" />
        <circle cx="46.7" cy="34.3" r="0.8" fill="#fff" />
      </g>

      {/* Feet */}
      <line
        x1="45"
        y1="74"
        x2="44"
        y2="80"
        stroke="#92400e"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1="55"
        y1="74"
        x2="56"
        y2="80"
        stroke="#92400e"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1="44"
        y1="80"
        x2="42"
        y2="82"
        stroke="#92400e"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <line
        x1="44"
        y1="80"
        x2="46"
        y2="82"
        stroke="#92400e"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <line
        x1="56"
        y1="80"
        x2="58"
        y2="82"
        stroke="#92400e"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <line
        x1="56"
        y1="80"
        x2="54"
        y2="82"
        stroke="#92400e"
        strokeWidth="1"
        strokeLinecap="round"
      />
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
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.7" />
          <stop offset="55%" stopColor="#f97316" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="phx-wing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="40%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <radialGradient id="phx-body-grad" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="30%" stopColor="#fde047" />
          <stop offset="65%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <radialGradient id="phx-flame-grad" cx="50%" cy="20%" r="80%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="40%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#dc2626" />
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

      {/* Wing trail feathers — drift behind */}
      <g className="phx-feather-trail-l">
        <ellipse cx="20" cy="55" rx="3" ry="1.5" fill="#f97316" opacity="0.8" />
      </g>
      <g className="phx-feather-trail-r">
        <ellipse cx="80" cy="55" rx="3" ry="1.5" fill="#f97316" opacity="0.8" />
      </g>

      {/* Tail flames — three layers, irregular flicker */}
      <g className="phx-flame-1">
        <path
          d="M50 70 L36 96 L46 86 L50 98 L54 86 L64 96 Z"
          fill="#dc2626"
        />
      </g>
      <g className="phx-flame-2">
        <path
          d="M50 73 L42 92 L50 82 L58 92 Z"
          fill="url(#phx-flame-grad)"
        />
      </g>
      <g className="phx-flame-3">
        <path d="M50 76 L46 88 L50 80 L54 88 Z" fill="#fbbf24" />
      </g>

      {/* Wings — large with three-stage flap */}
      <g className="phx-wing-left-big" style={{ transformOrigin: "50px 50px" }}>
        <path
          d="M50 50 Q20 28 4 50 Q14 48 22 52 Q30 50 38 54 Z"
          fill="url(#phx-wing)"
        />
        {/* Feather lines */}
        <line
          x1="46"
          y1="50"
          x2="14"
          y2="42"
          stroke="#7f1d1d"
          strokeWidth="0.5"
          opacity="0.5"
        />
        <line
          x1="44"
          y1="51"
          x2="10"
          y2="48"
          stroke="#7f1d1d"
          strokeWidth="0.5"
          opacity="0.5"
        />
        <line
          x1="44"
          y1="53"
          x2="14"
          y2="55"
          stroke="#7f1d1d"
          strokeWidth="0.5"
          opacity="0.5"
        />
      </g>
      <g className="phx-wing-right-big" style={{ transformOrigin: "50px 50px" }}>
        <path
          d="M50 50 Q80 28 96 50 Q86 48 78 52 Q70 50 62 54 Z"
          fill="url(#phx-wing)"
        />
        <line
          x1="54"
          y1="50"
          x2="86"
          y2="42"
          stroke="#7f1d1d"
          strokeWidth="0.5"
          opacity="0.5"
        />
        <line
          x1="56"
          y1="51"
          x2="90"
          y2="48"
          stroke="#7f1d1d"
          strokeWidth="0.5"
          opacity="0.5"
        />
        <line
          x1="56"
          y1="53"
          x2="86"
          y2="55"
          stroke="#7f1d1d"
          strokeWidth="0.5"
          opacity="0.5"
        />
      </g>

      {/* Body — breathing */}
      <g className="phx-breathe">
        <ellipse cx="50" cy="52" rx="13" ry="18" fill="url(#phx-body-grad)" />
        {/* Belly highlight */}
        <ellipse
          cx="50"
          cy="58"
          rx="6"
          ry="10"
          fill="#fef3c7"
          opacity="0.35"
        />
      </g>

      {/* Head */}
      <g className="phx-breathe">
        <circle cx="50" cy="32" r="10" fill="#fb923c" />
        <circle cx="48" cy="29" r="3" fill="#fed7aa" opacity="0.5" />
      </g>

      {/* Crest plumes — three flames, each flickers differently */}
      <g className="phx-crest-1">
        <path d="M44 26 L42 12 L48 22 Z" fill="#dc2626" />
      </g>
      <g className="phx-crest-2">
        <path d="M50 22 L50 8 L52 24 Z" fill="#f97316" />
      </g>
      <g className="phx-crest-3">
        <path d="M56 26 L58 12 L52 22 Z" fill="#dc2626" />
      </g>

      {/* Beak */}
      <polygon points="50,34 60,38 50,42" fill="#fde047" />
      <line
        x1="50"
        y1="38"
        x2="60"
        y2="38"
        stroke="#92400e"
        strokeWidth="0.4"
      />

      {/* Eye with blink */}
      <g className="phx-blink" style={{ transformOrigin: "47px 30px" }}>
        <circle cx="47" cy="30" r="2" fill="#000" />
        <circle cx="47.7" cy="29.3" r="0.8" fill="#fff" />
      </g>

      {/* Sparkles around */}
      <g style={{ transformOrigin: "20px 20px" }}>
        <path
          d="M20 16 L20 24 M16 20 L24 20"
          stroke="#fde047"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="phx-spark-1"
        />
      </g>
      <g style={{ transformOrigin: "82px 22px" }}>
        <path
          d="M82 18 L82 26 M78 22 L86 22"
          stroke="#fbbf24"
          strokeWidth="1"
          strokeLinecap="round"
          className="phx-spark-2"
        />
      </g>
      <g style={{ transformOrigin: "78px 78px" }}>
        <path
          d="M78 75 L78 81 M75 78 L81 78"
          stroke="#f97316"
          strokeWidth="0.9"
          strokeLinecap="round"
          className="phx-spark-3"
        />
      </g>
      <g style={{ transformOrigin: "18px 72px" }}>
        <path
          d="M18 69 L18 75 M15 72 L21 72"
          stroke="#fde047"
          strokeWidth="0.9"
          strokeLinecap="round"
          className="phx-spark-4"
        />
      </g>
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
  return <PhoenixArt day={day} className={className} />;
}

const HALOS: Record<1 | 2 | 3, string> = {
  1: "radial-gradient(closest-side, rgba(249,115,22,0.5), rgba(249,115,22,0) 70%)",
  2: "radial-gradient(closest-side, rgba(251,146,60,0.55), rgba(220,38,38,0) 70%)",
  3: "radial-gradient(closest-side, rgba(253,224,71,0.65), rgba(220,38,38,0) 70%)",
};

const SPARK_COLORS: Record<1 | 2 | 3, string> = {
  1: "#fbbf24",
  2: "#fb923c",
  3: "#fde047",
};

const ALT: Record<1 | 2 | 3, string> = {
  1: "Day 1: Ashes",
  2: "Day 2: Fledgling",
  3: "Day 3: True Phoenix",
};

function PhoenixArt({
  day,
  className,
}: {
  day: 1 | 2 | 3;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    if (day === 1) return <AshesIcon className={className} />;
    if (day === 2) return <FledglingIcon className={className} />;
    return <TruePhoenixIcon className={className} />;
  }

  const sparkColor = SPARK_COLORS[day];
  return (
    <div className={`phx-img-wrap ${className ?? ""}`}>
      {/* halo behind */}
      <div
        className="phx-halo"
        style={{ background: HALOS[day] }}
        aria-hidden
      />
      {/* the image */}
      <img
        src={`/phoenix/day-${day}.png`}
        alt={ALT[day]}
        className="phx-img-bob"
        onError={() => setImgFailed(true)}
      />
      {/* orbiting sparkles (Day 2/3 get a couple) */}
      {day >= 2 && (
        <>
          <span
            className="phx-orbit-spark"
            style={{
              top: "60%",
              left: "20%",
              width: "5px",
              height: "5px",
              background: sparkColor,
              boxShadow: `0 0 6px ${sparkColor}`,
              animation: "phx-spark-orbit 2.4s ease-in-out infinite",
            }}
            aria-hidden
          />
          <span
            className="phx-orbit-spark"
            style={{
              top: "55%",
              right: "18%",
              width: "4px",
              height: "4px",
              background: sparkColor,
              boxShadow: `0 0 6px ${sparkColor}`,
              animation: "phx-spark-orbit 2.8s ease-in-out infinite 0.9s",
            }}
            aria-hidden
          />
        </>
      )}
      {day === 3 && (
        <span
          className="phx-orbit-spark"
          style={{
            top: "50%",
            left: "50%",
            width: "5px",
            height: "5px",
            background: "#fef3c7",
            boxShadow: "0 0 8px #fef3c7",
            animation: "phx-spark-orbit 2.2s ease-in-out infinite 1.5s",
          }}
          aria-hidden
        />
      )}
    </div>
  );
}
