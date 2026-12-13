export function Cover({ category }: { category: string }) {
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
        {music ? (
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
