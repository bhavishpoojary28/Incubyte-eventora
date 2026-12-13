export function Cover({ category }: { category: string }) {
  const food = /food|dining/i.test(category),
    film = /film|cinema/i.test(category),
    art = /^art|print|painting/i.test(category);
  const music = /music|concert|jazz/i.test(category);
  const tech = /tech|conference|workshop/i.test(category);
  return (
    <div className="cover">
      <span>{category}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 400 170"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect
          width="400"
          height="170"
          fill={music ? "#fc956e" : tech ? "#2b2378" : "#67dbcd"}
        />
        {food ? (
          <>
            <rect width="400" height="170" fill="#ffcc49" />
            {Array.from({ length: 18 }, (_, i) => (
              <path
                key={i}
                d={"M" + (i * 32 - 160) + " 180l130 -190"}
                stroke="#ff7643"
                strokeWidth="16"
              />
            ))}
            <circle
              cx="235"
              cy="90"
              r="122"
              fill="#fdf1d8"
              stroke="#274230"
              strokeWidth="8"
            />
            <circle cx="235" cy="90" r="96" fill="#fd482c" />
            {Array.from({ length: 10 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + i * 36 + " 235 90)"}
                d="M235 80L213 12 Q235 3 257 12Z"
                fill="#ffaf4a"
              />
            ))}
            <path d="M237 90Q242 12 365 16Q328 99 237 90" fill="#194933" />
          </>
        ) : film ? (
          <>
            <rect width="400" height="170" fill="#201631" />
            <path d="M0 60L400 0V170L0 80" fill="#b1b2ff" />
            <circle cx="273" cy="85" r="71" fill="#ff4737" />
            <path d="M246 44V126L315 85Z" fill="#23162e" />
            {[0, 150].map((y) => (
              <path
                key={y}
                d={"M0 " + (y + 10) + "h400"}
                stroke="#201631"
                strokeWidth="20"
              />
            ))}
            {[10, 160].map((y) => (
              <path
                key={y}
                d={"M0 " + y + "h400"}
                stroke="#fff2cb"
                strokeDasharray="11 9"
                strokeWidth="8"
              />
            ))}
          </>
        ) : art ? (
          <>
            <rect width="400" height="170" fill="#fab4dc" />
            {Array.from({ length: 16 }, (_, i) => (
              <ellipse
                key={i}
                cx="243"
                cy="13"
                rx="24"
                ry="70"
                transform={"rotate(" + i * 22.5 + " 243 85)"}
                fill="#2721ca"
                stroke="#fab4dc"
                strokeWidth="2"
              />
            ))}
            <circle cx="243" cy="85" r="42" fill="#d7ff40" />
            <path
              d="M20 153L92 56 69 152 126 98"
              stroke="#fb4216"
              strokeWidth="22"
              fill="none"
            />
          </>
        ) : music ? (
          <>
            <circle cx="100" cy="175" r="112" fill="#ffd58c" />
            <circle cx="287" cy="100" r="148" fill="#191339" />
            {Array.from({ length: 13 }, (_, i) => (
              <circle
                key={i}
                cx="287"
                cy="100"
                r={61 + 6 * i}
                fill="none"
                stroke="#484076"
              />
            ))}
            <circle cx="287" cy="100" r="54" fill="#fb768e" />
            <circle cx="287" cy="100" r="11" fill="#fff1cf" />
            <path
              d="M90 0L33 95 83 93 46 170 146 61 98 61 149 0"
              fill="#fff5cb"
            />
          </>
        ) : tech ? (
          <>
            {Array.from({ length: 22 }, (_, i) => (
              <rect
                key={i}
                x={115 + i * 5}
                y={-70 + i * 5}
                rx="23"
                width="245"
                height="260"
                transform={"rotate(" + i * 4 + " 255 92)"}
                fill="none"
                stroke={i % 2 ? "#6df7ef" : "#ac84ff"}
                strokeWidth="3"
              />
            ))}
          </>
        ) : (
          <>
            <path d="M0 170L100 50 200 170" fill="#2d3687" />
            <circle cx="255" cy="54" r="77" fill="#ffde83" />
            <path d="M120 180L224 84 277 115 405 4V180" fill="#f47d78" />
            <path d="M170 180L300 80 410 166V180" fill="#343585" />
          </>
        )}
      </svg>
    </div>
  );
}
