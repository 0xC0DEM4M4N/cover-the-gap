/**
 * The Covered mark: a calendar page with a torn bottom edge and a post-it stuck
 * on it carrying the tick. Same drawing as public/icon.svg and the app icons.
 * Its outlines use currentColor, so it follows the text colour (ink on paper,
 * cream in dark mode). Decorative: always pair it with the name.
 */
export default function BrandMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`flex-none ${className}`}>
      <path
        d="M12 16a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v32l-4 2.5-4-2.5-4 2.5-4-2.5-4 2.5-4-2.5-4 2.5-4-2.5-4 2.5-4-2.5z"
        fill="#FFFBF0"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M12 24h40" stroke="currentColor" strokeWidth="2.5" />
      <path d="M22 8v8M42 8v8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="13.3" y="13.3" width="37.4" height="9.4" rx="2.7" fill="#FFE45C" />
      <g transform="rotate(8 42 40)">
        <path d="M32 30.5h22v16l-6 6H32z" fill="#3A3320" opacity=".2" />
        <path d="M31 29h22v16l-6 6H31z" fill="#FFE45C" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M53 45l-6 6v-4.5a1.5 1.5 0 0 1 1.5-1.5z" fill="#E6C73A" />
        <path d="M35.5 40c1.5 1 2.8 2.3 4 4 2-4.8 5-8 9-10.5" fill="none" stroke="#D63A2F" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
