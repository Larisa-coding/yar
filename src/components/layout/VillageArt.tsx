export const VillageArt = ({ cover = false }: { cover?: boolean }) => (
  <svg
    viewBox="0 0 1200 640"
    preserveAspectRatio={cover ? "xMidYMid slice" : "xMidYMid meet"}
    role="img"
    aria-label="Зимний вид посёлка: снежное поле, дома и голые деревья. Это рисунок, не схема участков."
    className={cover ? "absolute inset-0 h-full w-full" : "mx-auto block h-auto w-full max-w-full"}
  >
    <defs>
      <linearGradient id="sy-sky" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#f7f4ea" />
        <stop offset="0.55" stopColor="#e7efe0" />
        <stop offset="1" stopColor="#d5e0c8" />
      </linearGradient>
      <linearGradient id="sy-hill" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#8ea57a" />
        <stop offset="1" stopColor="#6d845c" />
      </linearGradient>
      <linearGradient id="sy-snow" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#fbfaf4" />
        <stop offset="1" stopColor="#e7eee0" />
      </linearGradient>
    </defs>

    <rect width="1200" height="640" fill="url(#sy-sky)" />
    <path d="M0 250C180 210 280 280 460 240C640 200 760 270 960 230C1080 208 1140 220 1200 200V360H0Z" fill="url(#sy-hill)" opacity="0.55" />
    <path d="M0 310C220 270 340 340 560 300C760 264 900 330 1200 280V400H0Z" fill="#7f9870" opacity="0.45" />
    <path d="M0 390C200 360 420 430 680 390C900 358 1040 410 1200 380V640H0Z" fill="url(#sy-snow)" />
    <path d="M80 470C260 450 420 490 640 468C860 446 1000 490 1160 460" fill="none" stroke="#c9d4bc" strokeWidth="28" strokeLinecap="round" />
    <path d="M120 478C300 462 460 498 680 476C880 456 1020 496 1120 470" fill="none" stroke="#f7f4ea" strokeWidth="6" strokeLinecap="round" opacity="0.8" />

    <g fill="#5f7354">
      <path d="M430 430h150l-18 78H448z" />
      <rect x="448" y="500" width="114" height="62" fill="#f4f1e6" />
      <path d="M620 446h120l-14 64H634z" />
      <rect x="634" y="504" width="92" height="58" fill="#f7f4ea" />
      <rect x="478" y="524" width="22" height="18" fill="#c5d2b4" />
      <rect x="530" y="524" width="22" height="18" fill="#c5d2b4" />
      <rect x="662" y="522" width="18" height="16" fill="#c5d2b4" />
      <rect x="700" y="522" width="18" height="16" fill="#c5d2b4" />
    </g>
    <g fill="#4e5b3f">
      <rect x="496" y="536" width="16" height="26" />
      <rect x="668" y="534" width="14" height="28" />
    </g>

    <g fill="none" stroke="#5c6b4c" strokeWidth="3" strokeLinecap="round">
      <path d="M250 520V390" />
      <path d="M250 430C220 410 210 390 230 360" />
      <path d="M250 418C286 400 300 372 286 348" />
      <path d="M250 450C214 446 190 430 176 404" />
      <path d="M930 530V400" />
      <path d="M930 440C890 424 870 396 888 362" />
      <path d="M930 428C968 410 990 384 978 352" />
      <path d="M930 460C970 456 996 438 1010 410" />
    </g>
    <g fill="#6d845c" opacity="0.9">
      <ellipse cx="250" cy="528" rx="34" ry="8" />
      <ellipse cx="930" cy="536" rx="36" ry="8" />
    </g>
  </svg>
)
