export const SalonCover = () => (
  <div className="absolute inset-0 overflow-hidden" aria-hidden>
    <div className="absolute inset-0 bg-[#07110d]" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_32%,rgba(92,140,104,0.4),transparent_58%)]" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(198,165,106,0.1),transparent_46%)]" />
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
      <rect x="72" y="56" width="1056" height="688" fill="none" stroke="rgba(231,211,168,0.22)" strokeWidth="1" />
      <rect x="84" y="68" width="1032" height="664" fill="none" stroke="rgba(244,239,230,0.06)" strokeWidth="1" />
    </svg>
  </div>
)

export const SalonMark = () => (
  <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden>
    <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(231,211,168,0.62)" strokeWidth="1" />
    <circle cx="60" cy="60" r="34" fill="none" stroke="rgba(244,239,230,0.2)" strokeWidth="1" />
    <line x1="60" y1="28" x2="60" y2="92" stroke="rgba(231,211,168,0.8)" strokeWidth="1" />
  </svg>
)
