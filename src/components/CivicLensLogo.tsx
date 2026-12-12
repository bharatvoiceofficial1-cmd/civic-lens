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
      {/* Outer tactile chocolate shield/lens frame */}
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#3E2723" />
      <rect
        x="6"
        y="6"
        width="52"
        height="52"
        rx="14"
        stroke="#FCD34D"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Aperture / Precision Lens Ring */}
      <circle
        cx="32"
        cy="31"
        r="16"
        stroke="#F59E0B"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="76 18"
      />

      {/* Civic Pin + Inner Iris */}
      <path
        d="M32 19C26.477 19 22 23.477 22 29C22 35.6 32 45 32 45C32 45 42 35.6 42 29C42 23.477 37.523 19 32 19Z"
        fill="#FFFFFF"
      />
      <circle cx="32" cy="28.5" r="4.2" fill="#5D3A2E" />
    </svg>
  );
}
