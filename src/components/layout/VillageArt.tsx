export const VillageArt = ({ cover = false }: { cover?: boolean }) => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"}
    role="img"
    aria-label="Мшистая поляна посёлка: светлое небо, мягкие холмы и кромка леса по краям. Это рисунок, не фотография."
    className={cover ? "absolute inset-0 h-full w-full" : "mx-auto block h-auto w-full max-w-full"}
  >
    <defs>
      <linearGradient id="clearing-sky" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#fbf8ef" />
        <stop offset="0.55" stopColor="#e7f0dc" />
        <stop offset="1" stopColor="#c9d8b6" />
      </linearGradient>
      <radialGradient id="clearing-sun" cx="0.72" cy="0.18" r="0.45">
        <stop stopColor="#fffaf2" stopOpacity="0.95" />
        <stop offset="1" stopColor="#fffaf2" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="clearing-moss" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#9aaf86" />
        <stop offset="1" stopColor="#6d845c" />
      </linearGradient>
    </defs>

    <rect width="1600" height="900" fill="url(#clearing-sky)" />
    <rect width="1600" height="900" fill="url(#clearing-sun)" />
    <ellipse cx="1180" cy="150" rx="220" ry="80" fill="#fffaf2" className="origin-center motion-safe:animate-breathe" opacity="0.7" />

    <g className="motion-safe:animate-drift" opacity="0.55">
      <ellipse cx="260" cy="210" rx="240" ry="36" fill="#f7f4ea" />
      <ellipse cx="980" cy="250" rx="300" ry="32" fill="#f4f1e6" />
    </g>

    <path d="M0 340C180 280 320 320 520 290C760 252 980 330 1220 286C1400 258 1520 300 1600 270V520H0Z" fill="url(#clearing-moss)" opacity="0.45" />
    <path d="M0 400C220 350 420 410 700 370C980 330 1240 410 1600 360V620H0Z" fill="#7f9870" opacity="0.4" />

    <g fill="#5f7354" opacity="0.82">
      <ellipse cx="70" cy="430" rx="90" ry="46" />
      <ellipse cx="180" cy="418" rx="70" ry="40" />
      <ellipse cx="280" cy="442" rx="56" ry="32" />
      <ellipse cx="1320" cy="428" rx="64" ry="36" />
      <ellipse cx="1440" cy="410" rx="86" ry="48" />
      <ellipse cx="1540" cy="436" rx="78" ry="42" />
    </g>
    <g fill="#4e5b3f" opacity="0.55">
      <ellipse cx="40" cy="455" rx="70" ry="28" />
      <ellipse cx="210" cy="460" rx="48" ry="22" />
      <ellipse cx="1480" cy="458" rx="90" ry="30" />
    </g>

    <path d="M0 520C240 470 480 560 800 510C1120 460 1360 540 1600 490V900H0Z" fill="#e7eee0" />
    <path d="M180 640C420 600 620 680 900 640C1140 606 1320 660 1480 630" fill="none" stroke="#f7f4ea" strokeWidth="54" strokeLinecap="round" />
    <path d="M220 648C460 616 660 690 920 652C1160 620 1320 668 1460 640" fill="none" stroke="#c5d2b4" strokeWidth="8" strokeLinecap="round" opacity="0.85" />

    <g fill="none" stroke="#4e5b3f" strokeLinecap="round" opacity="0.8">
      <path d="M90 760C90 700 70 660 96 610" strokeWidth="2" />
      <path d="M120 770C126 700 150 650 138 600" strokeWidth="1.6" />
      <path d="M1480 780C1470 710 1500 660 1476 608" strokeWidth="2" />
      <path d="M1520 770C1534 700 1510 650 1532 600" strokeWidth="1.6" />
    </g>
  </svg>
)
