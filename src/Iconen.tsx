/** Het stop-icoon (§6.2, §6.4): een opgevuld blauw vierkantje in een wit rondje met een blauwe rand. */
export function StopIcoon({ maat = 26 }: { maat?: number }) {
  return (
    <svg width={maat} height={maat} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#fff" stroke="var(--accent)" strokeWidth="1.8" />
      <rect x="8" y="8" width="8" height="8" rx="1" fill="var(--accent)" />
    </svg>
  )
}

/** Het app-icoon (§6.2): een blauw vierkantje met een witte stopwatch, zoals public/icon.svg. */
export function AppIcoon({ maat = 28 }: { maat?: number }) {
  return (
    <svg width={maat} height={maat} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="var(--accent)" />
      <g
        transform="translate(4 4) scale(0.8333)"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 2h4M12 14l3-3" />
        <circle cx="12" cy="14" r="8" />
      </g>
    </svg>
  )
}
