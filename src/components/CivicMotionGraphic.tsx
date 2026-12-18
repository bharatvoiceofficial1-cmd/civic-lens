/**
 * Pure-SVG animated civic radar & orbital signal motion graphic.
 * Replaces static building photography with clean, purposeful motion.
 */
export function CivicMotionGraphic({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="civicOrbGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#1d4ed8" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#060913" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="waveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#93c5fd" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Ambient radial core */}
      <circle cx="110" cy="110" r="98" fill="url(#civicOrbGlow)" />

      {/* Outer slow-rotating segmented ring */}
      <g className="orbit-slow">
        <circle
          cx="110"
          cy="110"
          r="84"
          stroke="#60a5fa"
          strokeOpacity="0.28"
          strokeWidth="1.4"
          strokeDasharray="18 12 6 12"
        />
        <circle cx="110" cy="26" r="3.5" fill="#60a5fa" />
        <circle cx="194" cy="110" r="2.5" fill="#93c5fd" fillOpacity="0.8" />
      </g>

      {/* Inner reverse-rotating precision ring */}
      <g className="orbit-reverse">
        <circle
          cx="110"
          cy="110"
          r="58"
          stroke="#ffffff"
          strokeOpacity="0.2"
          strokeWidth="1.2"
          strokeDasharray="10 8"
        />
        <circle cx="52" cy="110" r="3" fill="#ffffff" fillOpacity="0.85" />
      </g>

      {/* Pulsing radar ring */}
      <circle
        cx="110"
        cy="110"
        r="38"
        stroke="#3b82f6"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        className="signal-pulse"
      />

      {/* Animated waveform band */}
      <path
        d="M24 114 Q 52 94, 80 114 T 136 114 T 196 114"
        stroke="url(#waveStroke)"
        strokeWidth="1.8"
        strokeDasharray="12 12"
        strokeLinecap="round"
        className="wave-slide"
      />

      {/* Floating central civic pin / lens emblem */}
      <g className="float-gentle">
        <rect
          x="88"
          y="88"
          width="44"
          height="44"
          rx="14"
          fill="#0d1528"
          stroke="#60a5fa"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <path
          d="M110 97.5C104.201 97.5 99.5 102.201 99.5 108C99.5 114.6 110 123.5 110 123.5C110 123.5 120.5 114.6 120.5 108C120.5 102.201 115.799 97.5 110 97.5Z"
          fill="#ffffff"
        />
        <circle cx="110" cy="107.5" r="3.5" fill="#2563eb" />
      </g>
    </svg>
  );
}
