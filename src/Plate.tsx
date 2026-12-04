export function Plate({ mode }: { mode: "pitch" | "waves" | "dispatch" }) {
  return (
    <svg
      className={"plate " + mode}
      viewBox="0 0 320 125"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={"dots-" + mode}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".55" fill="currentColor" opacity=".45" />
        </pattern>
      </defs>
      <rect
        width="320"
        height="125"
        fill={mode === "waves" ? "#efdfca" : "#dfe7dc"}
      />
      <rect width="320" height="125" fill={`url(#dots-${mode})`} />
      {mode === "dispatch" ? (
        <g transform="rotate(-5 160 62)" stroke="#43594d" fill="#faf6e9">
          <rect x="81" y="24" width="170" height="85" />
          <rect x="73" y="17" width="170" height="85" />
          <path strokeDasharray="2 3" d="M91 17v85" />
          {[30, 48, 66, 84].map(y => <circle key={y} cx="82" cy={y} r="2" />)}
          <g fill="none">
            <path d="M105 33h92m-92 8h62m-62 20h118m-118 12h87m-87 12h102" />
            <circle cx="219" cy="37" r="10" stroke="#b64a30" />
            <path d="M219 30v7l5 2" stroke="#b64a30" />
          </g>
        </g>
      ) : mode === "pitch" ? (
        <g
          transform="translate(58 15) skewX(-18) rotate(-5 95 45)"
          fill="none"
          stroke="#436351"
        >
          <rect x="18" y="8" width="185" height="92" />
          <path d="M110 8v92M18 27h29v54H18m185-54h-29v54h29" />
          <ellipse cx="110" cy="54" rx="19" ry="17" />
          <path strokeDasharray="3 3" d="m61 75 41-36 28 25 40-33" />
          {[
            [61, 75],
            [102, 39],
            [130, 64],
            [170, 31],
          ].map(([x, y]) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="3.6"
              fill="#b64a30"
              stroke="none"
            />
          ))}
        </g>
      ) : (
        <g fill="none" stroke="#9c442d" strokeWidth=".9">
          {Array.from({ length: 32 }, (_, i) => {
            const p = Array.from({ length: 120 }, (_, x) => {
              const u = (x / 119) * Math.PI * 2,
                r = 18 + i * 1.85;
              return [
                155 + 1.7 * r * Math.cos(u) + 10 * Math.sin(3 * u + i * 0.07),
                64 + 0.7 * r * Math.sin(u) + 9 * Math.cos(2 * u + i * 0.1),
              ].join(",");
            });
            return <polygon key={i} points={p.join(" ")} />;
          })}
        </g>
      )}
    </svg>
  );
}
