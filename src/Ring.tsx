interface Props {
  /** 0..1: hoeveel er nog over is */
  over: number
  maat: number
  dikte: number
  kleur?: string
  children?: React.ReactNode
}

/** De ring die met de stap leegloopt (§6.2, §6.4). */
export default function Ring({ over, maat, dikte, kleur = 'var(--accent)', children }: Props) {
  const r = (maat - dikte) / 2
  const omtrek = 2 * Math.PI * r
  const deel = Math.max(0, Math.min(1, over))
  return (
    <div className="ring" style={{ width: maat, height: maat }}>
      <svg width={maat} height={maat} viewBox={`0 0 ${maat} ${maat}`} aria-hidden="true">
        <circle cx={maat / 2} cy={maat / 2} r={r} fill="#fff" stroke="var(--line)" strokeWidth={dikte} />
        {deel > 0 && (
          <circle
            cx={maat / 2}
            cy={maat / 2}
            r={r}
            fill="none"
            stroke={kleur}
            strokeWidth={dikte}
            strokeLinecap="round"
            strokeDasharray={`${omtrek * deel} ${omtrek}`}
            transform={`rotate(-90 ${maat / 2} ${maat / 2})`}
          />
        )}
      </svg>
      <div className="ring-inhoud">{children}</div>
    </div>
  )
}
