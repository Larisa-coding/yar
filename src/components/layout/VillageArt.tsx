type Tree = {
  x: number
  y: number
  w: number
  h: number
  canopy: string
  trunk: string
}

const tree = (x: number, y: number, w: number, h: number, canopy: string, trunk: string): Tree => ({ x, y, w, h, canopy, trunk })

const row = (count: number, y: number, scale: number, canopy: string, trunk: string, gap: number) =>
  Array.from({ length: count }, (_, index) => {
    const x = index * gap - 30
    const wave = Math.sin(index * 0.9) * 28
    return tree(x, y + wave, (34 + (index % 5) * 10) * scale, (70 + (index % 6) * 16) * scale, canopy, trunk)
  })

const far = row(28, 250, 1.15, "#d7e4c8", "#b7c9a4", 62)
const mid = row(18, 430, 1.7, "#7d9468", "#4e5b3f", 96)
const close = [
  tree(30, 780, 120, 320, "#3a4630", "#24301e"),
  tree(160, 820, 90, 280, "#31402a", "#1e291a"),
  tree(300, 800, 70, 220, "#4e5b3f", "#2a3324"),
  tree(1280, 790, 80, 240, "#3f4d34", "#24301e"),
  tree(1420, 830, 110, 300, "#31402a", "#1e291a"),
  tree(1560, 770, 100, 280, "#2f3b28", "#1a2216")
]

const Crown = ({ item, trunks }: { item: Tree; trunks: boolean }) => (
  <g>
    {trunks ? (
      <path
        d={`M${item.x - 7} ${item.y} C${item.x - 4} ${item.y - item.h * 0.45} ${item.x + 6} ${item.y - item.h * 0.5} ${item.x + 4} ${item.y - item.h * 0.62} L${item.x + 10} ${item.y - item.h * 0.5} C${item.x + 12} ${item.y - item.h * 0.3} ${item.x + 8} ${item.y} ${item.x + 9} ${item.y} Z`}
        fill={item.trunk}
      />
    ) : null}
    <g fill={item.canopy}>
      <ellipse cx={item.x - item.w * 0.28} cy={item.y - item.h * 0.62} rx={item.w * 0.38} ry={item.h * 0.2} />
      <ellipse cx={item.x + item.w * 0.26} cy={item.y - item.h * 0.7} rx={item.w * 0.34} ry={item.h * 0.18} />
      <ellipse cx={item.x} cy={item.y - item.h * 0.84} rx={item.w * 0.28} ry={item.h * 0.16} />
      <ellipse cx={item.x} cy={item.y - item.h * 0.48} rx={item.w * 0.52} ry={item.h * 0.22} />
    </g>
  </g>
)

export const VillageArt = ({ cover = false }: { cover?: boolean }) => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"}
    role="img"
    aria-label="Глубокий лес посёлка: дальний ряд крон, свет в просвете и тёмные ближние стволы. Это рисунок, не фотография."
    className={cover ? "absolute inset-0 h-full w-full" : "mx-auto block h-auto w-full max-w-full"}
  >
    <defs>
      <linearGradient id="deep-sky" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#f6f1e4" />
        <stop offset="0.35" stopColor="#d5e4c6" />
        <stop offset="1" stopColor="#8ea57a" />
      </linearGradient>
      <radialGradient id="deep-sun" cx="0.5" cy="0.16" r="0.42">
        <stop stopColor="#fffaf0" />
        <stop offset="0.4" stopColor="#f4f0d8" stopOpacity="0.65" />
        <stop offset="1" stopColor="#f4f0d8" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="deep-shaft" x1="0.5" y1="0" x2="0.5" y2="1">
        <stop stopColor="#fffaf0" stopOpacity="0" />
        <stop offset="0.18" stopColor="#fffaf0" stopOpacity="0.7" />
        <stop offset="1" stopColor="#fffaf0" stopOpacity="0" />
      </linearGradient>
    </defs>

    <rect width="1600" height="900" fill="url(#deep-sky)" />
    <ellipse cx="800" cy="160" rx="340" ry="150" fill="url(#deep-sun)" className="origin-center motion-safe:animate-breathe" />

    <g className="motion-safe:animate-shaft">
      <polygon points="690,0 790,0 920,900 760,900" fill="url(#deep-shaft)" />
      <polygon points="860,0 960,20 1040,900 900,900" fill="url(#deep-shaft)" />
    </g>

    <g opacity="0.85" className="motion-safe:animate-drift-far">
      {far.map((item) => (
        <Crown key={`far-${item.x}-${item.y}`} item={item} trunks={false} />
      ))}
    </g>

    <g opacity="0.45" className="motion-safe:animate-drift">
      <ellipse cx="500" cy="360" rx="280" ry="24" fill="#f7f4ea" />
      <ellipse cx="1100" cy="390" rx="320" ry="22" fill="#f4f1e6" />
    </g>

    <g opacity="0.95">
      {mid.map((item) => (
        <Crown key={`mid-${item.x}-${item.y}`} item={item} trunks />
      ))}
    </g>

    {close.map((item, index) => (
      <g
        key={`close-${item.x}`}
        className="origin-bottom motion-safe:animate-sway"
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animationDelay: `${index * -1.4}s` }}
      >
        <Crown item={item} trunks />
      </g>
    ))}

    <g fill="#24301e" opacity="0.55">
      <ellipse cx="80" cy="860" rx="140" ry="36" />
      <ellipse cx="260" cy="880" rx="90" ry="24" />
      <ellipse cx="1360" cy="870" rx="120" ry="30" />
      <ellipse cx="1540" cy="850" rx="150" ry="40" />
    </g>
    <g fill="none" stroke="#c5d4b4" strokeLinecap="round" opacity="0.65">
      <path d="M40 840C55 760 80 730 70 660" strokeWidth="2" />
      <path d="M90 850C100 780 125 750 112 690" strokeWidth="1.4" />
      <path d="M1510 850C1498 770 1524 730 1512 660" strokeWidth="2" />
      <path d="M1560 840C1572 770 1550 740 1566 680" strokeWidth="1.4" />
    </g>
  </svg>
)
