import type { ReactNode } from "react";

/* Line-drawn covers for the fan hover specimen, inked in theme tokens. */

const range = (length: number) => Array.from({ length }, (_, index) => index);

function cover(children: ReactNode) {
  return (
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      className="bg-secondary text-foreground"
    >
      {children}
    </svg>
  );
}

const colonnade = cover(
  <>
    <circle cx="258" cy="44" r="15" fill="var(--presence)" stroke="none" />
    <path d="M30 78 160 30l130 48Z" fill="var(--card)" />
    <path d="M58 74 160 37l102 37Z" opacity="0.5" />
    <path d="M36 78h248v12H36Z" fill="var(--card)" />
    {range(7).map((column) => (
      <g key={column} transform={`translate(${48 + column * 34} 90)`}>
        <path d="M0 0h20v5H0ZM0 75h20v5H0Z" fill="var(--card)" />
        <path d="M3 5h14v70H3Z" fill="var(--card)" />
        <path d="M7.5 5v70M12.5 5v70" opacity="0.4" />
      </g>
    ))}
    <path d="M28 170h264M18 180h284M8 190h304" />
  </>,
);

const towers = cover(
  <>
    {[
      [18, 92, 46],
      [70, 40, 54],
      [130, 70, 42],
      [178, 18, 58],
      [242, 60, 60],
    ].map(([x = 0, top = 0, width = 0], tower) => (
      <g key={x}>
        <path d={`M${x} 200V${top}h${width}V200`} fill="var(--card)" />
        {range(Math.floor((190 - top) / 12)).map((floor) => (
          <path
            key={floor}
            d={`M${x + 7} ${top + 12 + floor * 12}h${width - 14}`}
            strokeWidth="4"
            strokeDasharray="5 4"
            opacity={(floor * 3 + tower) % 5 === 0 ? 0.6 : 0.2}
          />
        ))}
      </g>
    ))}
    <path d="M192 78h10" stroke="var(--presence)" strokeWidth="5" />
  </>,
);

const stair = cover(
  <>
    {range(9).map((step) => (
      <path
        key={step}
        d={`M${20 + step * 32} 200V${180 - step * 19}H320V200Z`}
        fill={step % 2 ? "var(--secondary)" : "var(--card)"}
      />
    ))}
    <path d="M20 142 276 -10" opacity="0.5" />
    {range(9).map((step) => (
      <path
        key={step}
        d={`M${36 + step * 32} ${180 - step * 19}v-48`}
        opacity="0.5"
      />
    ))}
    <circle cx="66" cy="52" r="15" fill="var(--presence)" stroke="none" />
  </>,
);

const arches = cover(
  <>
    {range(6).map((depth) => {
      const half = 138 - depth * 23;
      const spring = 150 - depth * 4;
      return (
        <path
          key={depth}
          d={`M${160 - half} 200V${spring}a${half} ${half} 0 0 1 ${half * 2} 0V200Z`}
          fill={
            depth === 5
              ? "var(--presence)"
              : depth % 2
                ? "var(--secondary)"
                : "var(--card)"
          }
        />
      );
    })}
  </>,
);

const atrium = cover(
  <>
    <path d="M0 0h320v200H0Z" fill="var(--card)" stroke="none" />
    {range(6).map((ring) => {
      const scale = 1 - ring * 0.15;
      return (
        <path
          key={ring}
          d={`M${160 - 160 * scale} ${90 - 90 * scale}h${320 * scale}v${200 * scale}h${-320 * scale}Z`}
          opacity={1 - ring * 0.1}
        />
      );
    })}
    <path d="M0 0 120 67.5M320 0 200 67.5M0 200l120-57.5M320 200l-120-57.5" />
    <path d="M128 72h64v38h-64Z" fill="var(--presence)" stroke="none" />
    <path d="M149 72v38M171 72v38M128 91h64" stroke="var(--card)" />
  </>,
);

const vault = cover(
  <>
    {range(4).map((bay) => (
      <g key={bay} transform={`translate(${bay * 80} 0)`}>
        <path d="M0 200V96Q4 34 40 14Q76 34 80 96V200" fill="var(--card)" />
        <path d="M12 200V104Q16 52 40 34Q64 52 68 104V200" opacity="0.5" />
        <path d="M24 200v-88q3-32 16-44q13 12 16 44v88Z" />
        <circle
          cx="40"
          cy="52"
          r="6"
          fill={bay === 1 ? "var(--presence)" : "none"}
        />
      </g>
    ))}
  </>,
);

const canopies = cover(
  <>
    {[
      [78, 92, 60],
      [244, 84, 62],
      [160, 58, 84],
    ].map(([x = 0, top = 0, half = 0]) => (
      <g key={x}>
        <path d={`M${x} ${top}V184`} strokeWidth="3" />
        <path
          d={`M${x - half} ${top}Q${x} ${top - 52} ${x + half} ${top}Z`}
          fill="var(--card)"
        />
        {[-0.6, -0.2, 0.2, 0.6].map((rib) => (
          <path
            key={rib}
            d={`M${x} ${top - 26}L${x + half * rib} ${top}`}
            opacity="0.45"
          />
        ))}
      </g>
    ))}
    <path d="M0 184h320" />
    <path d="M128 184v-15h64v15" fill="var(--presence)" stroke="none" />
  </>,
);

const plaza = cover(
  <>
    <path d="M0 0h320v200H0Z" fill="var(--card)" stroke="none" />
    {range(24).map((ray) => (
      <path
        key={ray}
        d="M160 76V-110"
        transform={`rotate(${ray * 15} 160 100)`}
        opacity="0.35"
      />
    ))}
    {[24, 48, 76, 108, 144].map((radius) => (
      <circle key={radius} cx="160" cy="100" r={radius} />
    ))}
    <circle cx="160" cy="100" r="11" fill="var(--presence)" stroke="none" />
  </>,
);

const bridge = cover(
  <>
    <path d="M0 150h320v10H0Z" fill="var(--card)" />
    {[84, 236].map((x) => (
      <g key={x}>
        <path d={`M${x - 8} 200V34h16V200Z`} fill="var(--card)" />
        {range(11).map((cable) => (
          <path
            key={cable}
            d={`M${x} ${40 + cable * 5}L${x - 14 - cable * 6} 150M${x} ${40 + cable * 5}L${x + 14 + cable * 6} 150`}
            opacity="0.5"
          />
        ))}
      </g>
    ))}
    <circle cx="160" cy="46" r="15" fill="var(--presence)" stroke="none" />
    <path d="M0 178h320M20 188h280" opacity="0.4" />
  </>,
);

export const fanDecks = [
  {
    id: "architecture",
    title: "Architecture",
    detail: "Facades & towers",
    count: 128,
    href: "#fan-hover",
    covers: [colonnade, towers, stair],
  },
  {
    id: "spaces",
    title: "Spaces",
    detail: "Arches & atriums",
    count: 64,
    href: "#fan-hover",
    covers: [arches, atrium, vault],
  },
  {
    id: "public",
    title: "Public",
    detail: "Squares & canopies",
    count: 42,
    href: "#fan-hover",
    covers: [canopies, plaza, bridge],
  },
];
