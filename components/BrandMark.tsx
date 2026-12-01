/** The app mark (same drawing as public/icon.svg and the favicons). Decorative: pair it with the name. */
export default function BrandMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={`flex-none ${className}`}>
      <rect width="64" height="64" rx="14" fill="#23263A" />
      <rect x="12" y="14" width="40" height="38" rx="5" fill="#F4EEDF" />
      <rect x="12" y="14" width="40" height="10" rx="5" fill="#FFE45C" />
      <rect x="12" y="20" width="40" height="4" fill="#FFE45C" />
      <path d="M21 37.5l7 7 15-15" fill="none" stroke="#D63A2F" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
