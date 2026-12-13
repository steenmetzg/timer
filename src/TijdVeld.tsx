import { leesCijfers, normaliseer, toonCijfers } from './tijdInvoer'

/** Een tijdveld waarin je alleen cijfers typt; ze schuiven van rechts in (§6.3). */
export default function TijdVeld({
  cijfers,
  onChange,
  label,
  className = 'tijd-veld',
}: {
  cijfers: string
  onChange: (c: string) => void
  label: string
  className?: string
}) {
  const naarEinde = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    requestAnimationFrame(() => el.setSelectionRange?.(el.value.length, el.value.length))
  }
  return (
    <input
      className={className}
      aria-label={label}
      inputMode="numeric"
      placeholder="0:00"
      value={toonCijfers(cijfers)}
      onFocus={naarEinde}
      onClick={naarEinde}
      onChange={(e) => {
        const c = leesCijfers(e.target.value)
        if (c !== null) onChange(c)
      }}
      onBlur={() => onChange(normaliseer(cijfers))}
    />
  )
}
