const queueOne = [0, 1, 2, 3, 4, 5, 6, 7]
const queueTwo = [0, 1, 2, 3, 4, 5, 6, 7]
const rows = [0, 1, 2, 3]

export const VillageArt = ({ winter, cover = false }: { winter: boolean; cover?: boolean }) => (
  <svg
    viewBox="0 0 1200 640"
    preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"}
    role="img"
    aria-label="План посёлка: аллея, две очереди, участки и лес. Это рисунок, не справочник улиц."
    className={cover ? "absolute inset-0 h-full w-full" : "mx-auto block h-auto w-full max-w-full"}
  >
    <defs>
      <linearGradient id="sy-land" x2="0" y2="1">
        <stop stopColor="#e8edda" />
        <stop offset="0.52" stopColor="#dce7cf" />
        <stop offset="1" stopColor="#c9d8bd" />
      </linearGradient>
      <linearGradient id="sy-field" x2="0" y2="1">
        <stop stopColor="#8baa74" />
        <stop offset="1" stopColor="#789764" />
      </linearGradient>
      <pattern id="sy-grain" width="90" height="90" patternUnits="userSpaceOnUse">
        <path d="M4 23q22-10 42 0t39 0M-6 69q22-10 42 0t39 0" fill="none" stroke="#d8e2c6" strokeOpacity="0.16" strokeWidth="2" />
        <circle cx="18" cy="47" r="2" fill="#526e4a" opacity="0.17" />
        <circle cx="68" cy="16" r="2" fill="#e2e8d7" opacity="0.3" />
      </pattern>
      <pattern id="sy-grid" width="36" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 0H36V28" fill="none" stroke="#e9eedf" strokeWidth="2" />
        <circle cx="10" cy="18" r="2" fill="#3b6545" opacity="0.55" />
      </pattern>
      <pattern id="sy-forest" width="68" height="58" patternUnits="userSpaceOnUse">
        <ellipse cx="33" cy="47" rx="24" ry="6" fill="#526248" opacity="0.25" />
        <circle cx="30" cy="25" r="19" fill="#456d4c" />
        <circle cx="20" cy="30" r="13" fill="#5b8056" />
        <circle cx="40" cy="29" r="14" fill="#73905f" />
        <circle cx="30" cy="17" r="11" fill="#8aa36e" />
        <circle cx="26" cy="21" r="4" fill="#b3c18d" opacity="0.7" />
      </pattern>
      <pattern id="sy-meadow" width="120" height="85" patternUnits="userSpaceOnUse">
        <path d="M0 18q34-18 68 0t68 0M-20 58q34-18 68 0t68 0" fill="none" stroke="#7c9a69" strokeWidth="2" opacity="0.36" />
      </pattern>
    </defs>

    <rect width="1200" height="640" fill="url(#sy-land)" />
    <rect width="1200" height="640" fill="url(#sy-meadow)" opacity="0.68" />
    <g fill="none" stroke="#78906d" strokeWidth="2" opacity="0.24">
      <path d="M-20 48Q240 18 480 52T960 40T1220 56" />
      <path d="M-20 612Q260 574 520 604T980 590T1220 618" />
    </g>

    <text x="36" y="48" fill="#4e5b3f" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="36">
      СВЕТЛЫЙ ЯР
    </text>
    <text x="38" y="72" fill="#6d6d4c" fontFamily="Ubuntu, sans-serif" fontSize="13" letterSpacing="3">
      ПЛАН ПОСЁЛКА
    </text>

    <g transform="translate(1136 28)" fill="none" stroke="#49674f" strokeWidth="3" opacity="0.86">
      <path d="M0 28V0M-10 12L0 0l10 12" />
      <circle cx="0" cy="16" r="16" strokeWidth="1.5" />
      <text x="-5" y="48" fill="#4e5b3f" stroke="none" fontFamily="Ubuntu, sans-serif" fontSize="12">
        N
      </text>
    </g>

    <rect x="24" y="92" width="1152" height="78" rx="28" fill="#d5dfc4" />
    <rect x="30" y="98" width="1140" height="66" rx="24" fill="url(#sy-forest)" opacity="0.96" />
    <path d="M56 132C240 118 360 146 600 128S980 118 1144 136" fill="none" stroke="#e4d7b8" strokeWidth="8" strokeLinecap="round" />
    <path d="M56 132C240 118 360 146 600 128S980 118 1144 136" fill="none" stroke="#b8a783" strokeWidth="1.5" strokeDasharray="4 10" strokeLinecap="round" />
    <text x="600" y="122" fill="#faf8ed" stroke="#4e5b3f" strokeWidth="3" paintOrder="stroke" textAnchor="middle" fontFamily="Ubuntu, sans-serif" fontSize="15">
      ПРОГУЛОЧНАЯ АЛЛЕЯ · 1,5 КМ
    </text>

    <rect x="24" y="186" width="548" height="292" rx="16" fill="#cfc6a8" />
    <rect x="628" y="186" width="548" height="292" rx="16" fill="#cfc6a8" />
    <text x="40" y="212" fill="#4e5b3f" fontFamily="Ubuntu, sans-serif" fontSize="15" fontWeight="700" letterSpacing="2">
      1 ОЧЕРЕДЬ
    </text>
    <text x="644" y="212" fill="#4e5b3f" fontFamily="Ubuntu, sans-serif" fontSize="15" fontWeight="700" letterSpacing="2">
      2 ОЧЕРЕДЬ
    </text>

    <rect x="580" y="186" width="40" height="292" fill="#496d4a" />
    <rect x="584" y="190" width="32" height="284" fill="url(#sy-forest)" />
    <path d="M600 206C590 250 612 286 598 330S612 410 596 458" fill="none" stroke="#d9cdb2" strokeWidth="6" strokeLinecap="round" />

    {rows.map((row) => {
      const y = 224 + row * 62
      return (
        <g key={row}>
          <rect x="36" y={y + 46} width="524" height="12" rx="4" fill="#d9cdb2" />
          <rect x="640" y={y + 46} width="524" height="12" rx="4" fill="#d9cdb2" />
          {queueOne.map((index) => (
            <g key={`a-${row}-${index}`}>
              <rect x={40 + index * 65} y={y} width="58" height="44" rx="8" fill="url(#sy-field)" />
              <rect x={40 + index * 65} y={y} width="58" height="44" rx="8" fill="url(#sy-grain)" opacity="0.75" />
              <rect x={40 + index * 65} y={y} width="58" height="44" rx="8" fill="url(#sy-grid)" />
            </g>
          ))}
          {queueTwo.map((index) => (
            <g key={`b-${row}-${index}`}>
              <rect x={644 + index * 65} y={y} width="58" height="44" rx="8" fill="url(#sy-field)" />
              <rect x={644 + index * 65} y={y} width="58" height="44" rx="8" fill="url(#sy-grain)" opacity="0.75" />
              <rect x={644 + index * 65} y={y} width="58" height="44" rx="8" fill="url(#sy-grid)" />
            </g>
          ))}
        </g>
      )
    })}

    <rect x="24" y="498" width="1152" height="108" rx="28" fill="#d5dfc4" />
    <rect x="30" y="504" width="1140" height="96" rx="24" fill="url(#sy-forest)" opacity="0.96" />

    {winter ? (
      <g fill="#ffffff" opacity="0.55">
        <circle cx="180" cy="24" r="2" />
        <circle cx="420" cy="16" r="1.6" />
        <circle cx="760" cy="28" r="2" />
        <circle cx="980" cy="18" r="1.5" />
      </g>
    ) : null}
  </svg>
)
