const Sprig = ({ className }: { className: string }) => (
  <svg viewBox="0 0 140 260" className={className} aria-hidden>
    <path d="M70 248 C68 170 62 110 70 18" fill="none" stroke="currentColor" strokeWidth="1" />
    <path d="M70 190 C46 172 28 160 16 142" fill="none" stroke="currentColor" strokeWidth="1" />
    <path d="M70 150 C96 134 114 118 124 98" fill="none" stroke="currentColor" strokeWidth="1" />
    <path d="M70 108 C48 96 32 84 22 66" fill="none" stroke="currentColor" strokeWidth="1" />
    <ellipse cx="18" cy="136" rx="13" ry="6" transform="rotate(-36 18 136)" fill="none" stroke="currentColor" strokeWidth="1" />
    <ellipse cx="122" cy="94" rx="12" ry="5.5" transform="rotate(32 122 94)" fill="none" stroke="currentColor" strokeWidth="1" />
    <ellipse cx="24" cy="62" rx="11" ry="5" transform="rotate(-28 24 62)" fill="none" stroke="currentColor" strokeWidth="1" />
    <circle cx="70" cy="16" r="3" fill="none" stroke="currentColor" strokeWidth="1" />
  </svg>
)

export const SalonCover = () => (
  <div className="absolute inset-0 overflow-hidden text-pine/35" aria-hidden>
    <div className="absolute inset-0 bg-[#061311]" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_18%,rgba(74,118,104,0.32),transparent_58%)]" />
    <Sprig className="absolute -left-6 top-8 h-64 w-32 md:left-4 md:top-16 md:h-80 md:w-40" />
    <Sprig className="absolute -right-4 bottom-10 h-56 w-28 -scale-x-100 md:right-8 md:bottom-16 md:h-72 md:w-36" />
    <div className="absolute inset-x-8 top-6 h-px bg-line/15 md:inset-x-16" />
    <div className="absolute inset-x-8 bottom-6 h-px bg-line/15 md:inset-x-16" />
  </div>
)
