export default function Logo({
  variant = 'brand',
  size = 40,
  showText = true,
  className = '',
}) {
  const isWhite = variant === 'white';
  const markBackground = isWhite ? '#FFFFFF' : '#0B5C6B';
  const markForeground = isWhite ? '#0B5C6B' : '#FFFFFF';

  return (
    <span className={`logo ${className}`.trim()}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="40" height="40" rx="11" fill={markBackground} />
        <circle cx="13" cy="27" r="3.5" fill={markForeground} />
        <circle cx="27" cy="13" r="4" fill="#F2B544" />
        <path
          d="m16 24 8-8"
          fill="none"
          stroke={markForeground}
          strokeWidth="2.4"
          strokeDasharray="2 4"
          strokeLinecap="round"
        />
      </svg>
      {showText ? <span className="logo-text">Visit Flow</span> : null}
    </span>
  );
}
