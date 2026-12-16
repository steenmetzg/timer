import { Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSchermAan } from './schermAan'

const VASTHOUDEN_MS = 2000

/**
 * De donkere laag over de lopende timer (F24, §6.4): vangt elke aanraking op; alleen 2 seconden vasthouden
 * ontgrendelt. Tijdens het vasthouden loopt rond je vinger een ring vol.
 */
export default function Vergrendeld({ onOntgrendel }: { onOntgrendel: () => void }) {
  const [vast, setVast] = useState<{ x: number; y: number; sinds: number } | null>(null)
  const [nu, setNu] = useState(0)
  const klaar = useRef(onOntgrendel)
  // Vergrendeld blijft het scherm altijd aan, ook als Scherm aanhouden bij deze timer uit staat (O2).
  useSchermAan(true)
  useEffect(() => {
    klaar.current = onOntgrendel
  })

  useEffect(() => {
    if (!vast) return
    const i = setInterval(() => {
      const t = Date.now()
      setNu(t)
      if (t - vast.sinds >= VASTHOUDEN_MS) klaar.current()
    }, 50)
    return () => clearInterval(i)
  }, [vast])

  const deel = vast ? Math.min(1, (nu - vast.sinds) / VASTHOUDEN_MS) : 0
  const r = 34
  const omtrek = 2 * Math.PI * r

  return (
    <div
      className="vergrendeld"
      role="dialog"
      aria-label="Vergrendeld"
      onPointerDown={(e) => {
        e.preventDefault()
        const t = Date.now()
        setNu(t)
        setVast({ x: e.clientX, y: e.clientY, sinds: t })
      }}
      onPointerUp={() => setVast(null)}
      onPointerCancel={() => setVast(null)}
      onPointerLeave={() => setVast(null)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {vast && (
        <svg
          className="vasthoud-ring"
          style={{ left: vast.x - 40, top: vast.y - 40 }}
          width="80"
          height="80"
          aria-hidden="true"
        >
          <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="5" />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${omtrek * deel} ${omtrek}`}
            transform="rotate(-90 40 40)"
          />
        </svg>
      )}
      <div className="vergrendeld-onder">
        <Lock size={28} aria-hidden="true" />
        <span>Houd 2 seconden vast om te ontgrendelen</span>
      </div>
    </div>
  )
}
