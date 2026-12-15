interface CivicLensLogoProps {
  className?: string;
}

export function CivicLensLogo({ className = 'h-7 w-7' }: CivicLensLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pure obsidian frame with hairline silver border */}
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#09090B" />
      <rect
        x="4.75"
        y="4.75"
        width="54.5"
        height="54.5"
        rx="15.25"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Precision Aperture Ring */}
      <circle
        cx="32"
        cy="31"
        r="16.5"
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="78 20"
      />

      {/* Minimal White Civic Pin */}
      <path
        d="M32 18.5C26.201 18.5 21.5 23.201 21.5 29C21.5 36.1 32 45.5 32 45.5C32 45.5 42.5 36.1 42.5 29C42.5 23.201 37.799 18.5 32 18.5Z"
        fill="#FFFFFF"
      />
      <circle cx="32" cy="28.5" r="4" fill="#09090B" />
    </svg>
  );
}
