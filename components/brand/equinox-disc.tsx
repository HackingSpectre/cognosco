// The equinox motif: one circle, exactly half black and half white (equal day and night).

export function EquinoxDisc({ className = "" }: { className?: string }) {
  return <span className={`equinox-disc ${className}`.trim()} aria-hidden="true" />;
}
