interface CivicLensLogoProps {
  className?: string;
}

export function CivicLensLogo({ className = 'h-7 w-7' }: CivicLensLogoProps) {
  return (
    <img
      src="/website-logo.png"
      alt="CivicLens"
      className={`${className} rounded-xl object-contain`}
    />
  );
}
