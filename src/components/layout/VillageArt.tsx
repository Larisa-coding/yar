const trunk = (x: number, top: number, bottom: number, lean = 0) =>
  `M${x} ${bottom}C${x + lean} ${bottom - 40} ${x - lean} ${(top + bottom) / 2} ${x + lean * 0.3} ${top}`

export const VillageArt = ({ cover = false }: { cover?: boolean }) => (
  <svg
    viewBox="0 0 1200 640"
    preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"}
    role="img"
    aria-label="Зимний лес: светлое небо, дальний кряж и голые стволы. Это рисунок, не схема участков."
    className={cover ? "absolute inset-0 h-full w-full" : "mx-auto block h-auto w-full max-w-full"}
  >
    <defs>
      <linearGradient id="grove-sky" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#f7f3e6" />
        <stop offset="0.45" stopColor="#e4efe0" />
        <stop offset="1" stopColor="#c9d7b8" />
      </linearGradient>
      <linearGradient id="grove-ridge" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#8ea57a" />
        <stop offset="1" stopColor="#5f7354" />
      </linearGradient>
      <linearGradient id="grove-floor" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#e7eee0" />
        <stop offset="1" stopColor="#d5decc" />
      </linearGradient>
    </defs>

    <rect width="1200" height="640" fill="url(#grove-sky)" />
    <ellipse cx="860" cy="120" rx="90" ry="36" fill="#fffaf0" opacity="0.85" />
    <g className="motion-safe:animate-drift" opacity="0.45">
      <ellipse cx="280" cy="150" rx="180" ry="28" fill="#f7f4ea" />
      <ellipse cx="760" cy="190" rx="220" ry="26" fill="#f4f1e6" />
    </g>

    <path d="M0 250C140 210 220 236 340 214C500 184 620 230 820 200C980 176 1100 210 1200 188V340H0Z" fill="url(#grove-ridge)" opacity="0.55" />
    <path
      d="M0 292C40 250 70 268 96 236C118 270 150 248 176 214C200 250 236 230 268 200C300 246 340 220 380 196C410 236 450 214 490 188C530 230 580 210 630 186C670 224 720 206 770 178C810 216 860 198 920 172C970 210 1030 196 1080 168C1120 200 1160 190 1200 176V360H0Z"
      fill="#6d845c"
      opacity="0.72"
    />
    <path d="M0 360C180 330 320 390 520 350C760 304 940 380 1200 330V640H0Z" fill="url(#grove-floor)" />
    <path d="M-20 470C220 430 420 500 680 452C920 410 1080 470 1240 430" fill="none" stroke="#f7f4ea" strokeWidth="46" strokeLinecap="round" />
    <path d="M40 486C260 454 460 514 700 470C940 430 1080 486 1160 450" fill="none" stroke="#c5d2b4" strokeWidth="8" strokeLinecap="round" opacity="0.8" />

    <g fill="none" stroke="#4e5b3f" strokeLinecap="round">
      <g className="origin-bottom motion-safe:animate-sway" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <path d={trunk(150, 250, 500, 10)} strokeWidth="7" />
        <path d="M152 300C110 280 90 250 108 214" strokeWidth="3" />
        <path d="M154 280C196 258 214 230 198 198" strokeWidth="3" />
        <path d="M150 330C118 324 96 300 88 268" strokeWidth="2.5" />
      </g>
      <g className="origin-bottom motion-safe:animate-sway [animation-delay:-2s]" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <path d={trunk(250, 280, 520, -8)} strokeWidth="5" />
        <path d="M248 330C210 314 196 286 210 252" strokeWidth="2.5" />
        <path d="M252 318C286 300 304 274 292 242" strokeWidth="2.5" />
      </g>
      <g className="origin-bottom motion-safe:animate-sway [animation-delay:-4s]" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <path d={trunk(980, 240, 530, 12)} strokeWidth="8" />
        <path d="M978 310C930 290 908 256 928 214" strokeWidth="3" />
        <path d="M984 292C1030 270 1054 236 1036 198" strokeWidth="3" />
        <path d="M982 360C1040 350 1072 322 1084 284" strokeWidth="2.5" />
      </g>
      <g className="origin-bottom motion-safe:animate-sway [animation-delay:-1s]" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <path d={trunk(1088, 300, 545, -6)} strokeWidth="4" />
        <path d="M1086 350C1054 336 1040 310 1052 278" strokeWidth="2" />
        <path d="M1090 338C1124 322 1140 298 1128 268" strokeWidth="2" />
      </g>
    </g>

    <g stroke="#f7f4ea" strokeWidth="2" opacity="0.55">
      <path d="M146 360V470" />
      <path d="M154 360V478" />
      <path d="M976 350V500" />
      <path d="M986 350V508" />
    </g>

    <g fill="#5f7354" opacity="0.35">
      <ellipse cx="150" cy="508" rx="46" ry="10" />
      <ellipse cx="250" cy="524" rx="34" ry="8" />
      <ellipse cx="980" cy="534" rx="52" ry="11" />
      <ellipse cx="1088" cy="548" rx="30" ry="8" />
    </g>
  </svg>
)
