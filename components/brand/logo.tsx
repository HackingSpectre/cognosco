// The Equinox mark: an eclipse crescent wrapping a disc carved into a capital E.
// Drawn with plain paths in currentColor so it inherits the surrounding text colour.
// To replace the logo, change this file and public/brand/*.svg.

export function Mark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <path d="M35.6 8.271A24.5 24.5 0 1 0 35.6 55.729A24 24 0 1 1 35.6 8.271Z" />
      <path d="M50.728 22.5A21 21 0 1 0 50.728 41.5L31 41.5L31 36.5L47 36.5L47 27.5L31 27.5L31 22.5Z" />
    </svg>
  );
}

export function Wordmark({ size = 26 }: { size?: number }) {
  return (
    <span className="wordmark">
      <Mark size={size} />
      <span className="wordmark-text">Equinox</span>
    </span>
  );
}
