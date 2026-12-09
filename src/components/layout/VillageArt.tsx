export const VillageArt = ({ winter }: { winter: boolean }) => (
  <svg viewBox="0 0 720 280" role="img" aria-label={winter ? "Зимний рисунок посёлка: домики и ёлки" : "Летний рисунок посёлка: домики и сосны"} className="h-auto w-full">
    <rect width="720" height="280" rx="28" fill={winter ? "#E4EEF3" : "#F3F7F4"} />
    <path d="M0 210 C120 190 180 230 300 205 C430 180 500 230 720 200 L720 280 L0 280 Z" fill={winter ? "#F7FBFD" : "#E7F0EA"} />
    <path d="M40 168 L92 112 L144 168 Z" fill="#3E6B58" />
    <path d="M70 168 L122 104 L174 168 Z" fill="#2F5344" />
    <rect x="78" y="168" width="14" height="28" fill="#8C5A3C" />
    <path d="M210 176 L250 132 L290 176 Z" fill="#3E6B58" />
    <rect x="236" y="176" width="12" height="22" fill="#8C5A3C" />
    <path d="M520 170 L570 116 L620 170 Z" fill="#2F5344" />
    <path d="M548 170 L598 108 L648 170 Z" fill="#3E6B58" />
    <rect x="574" y="170" width="14" height="26" fill="#8C5A3C" />
    <path d="M300 188 h150 l18 42 H286 z" fill="#E8D9C6" />
    <path d="M292 176 h166 l-12 16 H304 z" fill="#8C4A3A" />
    {winter ? <path d="M286 176 h178 l-8 10 H294 z" fill="#F7FBFD" /> : null}
    <rect x="330" y="204" width="22" height="26" rx="2" fill="#C4A15A" />
    <rect x="372" y="204" width="22" height="18" rx="2" fill="#F6E7B2" />
    <rect x="412" y="204" width="22" height="18" rx="2" fill="#F6E7B2" />
    <path d="M470 196 h120 l14 34 H458 z" fill="#E7D3B8" />
    <path d="M464 186 h132 l-10 14 H474 z" fill="#8C4A3A" />
    <rect x="512" y="208" width="18" height="22" rx="2" fill="#C4A15A" />
    {winter ? (
      <>
        <circle cx="120" cy="48" r="3" fill="#ffffff" />
        <circle cx="250" cy="36" r="2.4" fill="#ffffff" />
        <circle cx="430" cy="52" r="2.2" fill="#ffffff" />
        <circle cx="610" cy="40" r="3" fill="#ffffff" />
      </>
    ) : null}
  </svg>
)
