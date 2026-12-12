/** Het stop-icoon (§6.2, §6.4): een opgevuld blauw vierkantje in een wit rondje met een blauwe rand. */
export function StopIcoon({ maat = 26 }: { maat?: number }) {
  return (
    <svg width={maat} height={maat} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#fff" stroke="var(--accent)" strokeWidth="1.8" />
      <rect x="8" y="8" width="8" height="8" rx="1" fill="var(--accent)" />
    </svg>
  )
}
