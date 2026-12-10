const outline =
  "715.9,820.0 703.2,669.5 703.4,659.6 687.8,242.1 684.7,89.8 886.6,80.0 904.3,235.7 915.3,447.6 797.0,473.5 809.7,692.6 786.1,795.8"

export const SettlementPlan = () => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    role="img"
    aria-label="Схема контура посёлка. Рисунок по открытому контуру, не фотография и не лес."
    className="absolute inset-0 h-full w-full"
  >
    <rect width="1600" height="900" fill="#f4f6f8" />
    <g stroke="rgba(20,24,32,0.08)" strokeWidth="1">
      {Array.from({ length: 20 }, (_, index) => (
        <line key={`v${index}`} x1={index * 80} y1="0" x2={index * 80} y2="900" />
      ))}
      {Array.from({ length: 12 }, (_, index) => (
        <line key={`h${index}`} x1="0" y1={index * 80} x2="1600" y2={index * 80} />
      ))}
    </g>
    <polygon points={outline} fill="rgba(255,255,255,0.78)" stroke="rgba(20,24,32,0.55)" strokeWidth="1.4" />
  </svg>
)
