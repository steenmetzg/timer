import {
  GripVertical,
  Info,
  Mic,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Star,
  Timer as TimerIcon,
  Trash2,
  X,
} from 'lucide-react'
import { type Lopend, type TimerDef, eindMoment, formatTijd, isGepauzeerd, opbouw, positie, totaleDuur } from './engine'
import { StopIcoon } from './Iconen'
import Ring from './Ring'
import { useRef, useState } from 'react'

interface Props {
  timers: TimerDef[]
  lopend: Lopend[]
  nu: number
  onStart: (t: TimerDef) => void
  onOpenLopend: (id: string) => void
  onPauzeWissel: (id: string) => void
  onStop: (id: string) => void
  onOpnieuw: (id: string) => void
  onNieuw: () => void
  onBewerk: (id: string) => void
  onFavoriet: (id: string) => void
  onWeggooien: (id: string) => void
  onVerplaats: (van: number, naar: number) => void
  spraak: boolean
  luistert: boolean
  onSpraak: () => void
  onInfo: () => void
  /** Onderaan, zoals de installatievraag. */
  onder?: React.ReactNode
  onInstellingen: () => void
}

function eindtijd(l: Lopend, nu: number): string {
  if (positie(l, nu).fase === 'klaar') return 'klaar'
  if (isGepauzeerd(l)) return 'gepauzeerd'
  const eind = eindMoment(l)
  if (eind === null) return 'doorlopend'
  return `nog tot ${new Date(eind).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`
}

export function NuBezigRegel({
  l,
  nu,
  onOpen,
  onPauzeWissel,
  onStop,
  onOpnieuw,
}: {
  l: Lopend
  nu: number
  onOpen: () => void
  onPauzeWissel: () => void
  onStop: () => void
  onOpnieuw: () => void
}) {
  const p = positie(l, nu)
  const klaar = p.fase === 'klaar'
  const over =
    p.fase === 'stap' ? p.resterendMs / p.stapDuurMs : p.fase === 'aftellen' ? p.resterendMs / l.aftellenMs : 0
  const tijd = p.fase === 'klaar' ? '0:00' : formatTijd(p.resterendMs)
  return (
    <li className="nu-regel">
      <button type="button" className="nu-open" onClick={onOpen} aria-label={`${l.timer.naam} openen`}>
        <Ring over={klaar ? 1 : over} maat={56} dikte={5} kleur={klaar ? 'var(--rood)' : undefined}>
          <span className={klaar ? 'nu-tijd rood' : 'nu-tijd'}>{tijd}</span>
        </Ring>
        <span className="nu-naam">
          <strong>{l.timer.naam}</strong>
          <small className={klaar ? 'rood vet' : undefined}>{eindtijd(l, nu)}</small>
        </span>
      </button>
      {klaar ? (
        <>
          <button type="button" className="rondknop" aria-label="Opnieuw" onClick={onOpnieuw}>
            <RotateCcw size={20} />
          </button>
          <button type="button" className="rondknop" aria-label="Weghalen" onClick={onStop}>
            <X size={21} strokeWidth={2.6} />
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="rondknop"
            aria-label={isGepauzeerd(l) ? 'Doorgaan' : 'Pauze'}
            onClick={onPauzeWissel}
          >
            {isGepauzeerd(l) ? <Play size={20} /> : <Pause size={22} strokeWidth={2.4} />}
          </button>
          <button type="button" className="rondknop" aria-label="Stoppen" onClick={onStop}>
            <StopIcoon />
          </button>
        </>
      )}
    </li>
  )
}

export default function Hoofdscherm(props: Props) {
  const { timers, lopend, nu } = props
  const favorieten = timers.filter((t) => t.favoriet)
  const [sleep, setSleep] = useState<number | null>(null)
  const lijst = useRef<HTMLUListElement>(null)

  function sleepStart(e: React.PointerEvent, index: number) {
    e.preventDefault()
    setSleep(index)
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  function sleepBeweeg(e: React.PointerEvent) {
    if (sleep === null || !lijst.current) return
    const regels = [...lijst.current.querySelectorAll<HTMLElement>('.timer-regel')]
    const doel = regels.findIndex((r) => {
      const b = r.getBoundingClientRect()
      return e.clientY >= b.top && e.clientY < b.bottom
    })
    if (doel >= 0 && doel !== sleep) {
      props.onVerplaats(sleep, doel)
      setSleep(doel)
    }
  }

  return (
    <div className="app">
      <header className="titelbalk">
        <h1>Timer</h1>
        <div className="titelbalk-knoppen">
          <button type="button" className="icoonknop" aria-label="Informatie" onClick={props.onInfo}>
            <Info size={20} />
          </button>
          <button type="button" className="icoonknop" aria-label="Instellingen" onClick={props.onInstellingen}>
            <Settings size={20} />
          </button>
        </div>
      </header>

      {lopend.length > 0 && (
        <section className="blok" aria-label="Nu bezig">
          <h2>
            <TimerIcon size={15} strokeWidth={2.2} aria-hidden="true" /> Nu bezig
          </h2>
          <ul className="vlak lijst">
            {lopend.map((l) => (
              <NuBezigRegel
                key={l.id}
                l={l}
                nu={nu}
                onOpen={() => props.onOpenLopend(l.id)}
                onPauzeWissel={() => props.onPauzeWissel(l.id)}
                onStop={() => props.onStop(l.id)}
                onOpnieuw={() => props.onOpnieuw(l.id)}
              />
            ))}
          </ul>
        </section>
      )}

      {favorieten.length > 0 && (
        <section className="blok" aria-label="Favorieten">
          <h2>
            <Star size={14} fill="currentColor" aria-hidden="true" /> Favorieten
          </h2>
          <div className="tegels">
            {favorieten.map((t) => {
              const loopt = lopend.find((l) => l.timerId === t.id && positie(l, nu).fase !== 'klaar')
              const p = loopt ? positie(loopt, nu) : null
              return (
                <button
                  key={t.id}
                  type="button"
                  className={loopt ? 'tegel loopt' : 'tegel'}
                  onClick={() => (loopt ? props.onOpenLopend(loopt.id) : props.onStart(t))}
                >
                  <span className="tegel-naam">{t.naam}</span>
                  <span className="tegel-duur">
                    {p && p.fase !== 'klaar'
                      ? `loopt ${formatTijd(p.resterendMs)}`
                      : formatTijd(totaleDuur(t) ?? t.stappen[0].duurMs)}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className="blok" aria-label="Mijn timers">
        <h2>Mijn timers</h2>
        <ul className="vlak lijst" ref={lijst} onPointerMove={sleepBeweeg} onPointerUp={() => setSleep(null)}>
          {timers.map((t, i) => (
            <li key={t.id} className={sleep === i ? 'timer-regel sleept' : 'timer-regel'}>
              <span className="greep" aria-label="Verplaatsen" onPointerDown={(e) => sleepStart(e, i)}>
                <GripVertical size={20} />
              </span>
              <button type="button" className="timer-tekst" onClick={() => props.onStart(t)}>
                <span>{t.naam}</span>
                <small>{opbouw(t)}</small>
              </button>
              <button
                type="button"
                className={t.favoriet ? 'klein-knop ster aan' : 'klein-knop ster'}
                aria-label="Favoriet"
                aria-pressed={!!t.favoriet}
                onClick={() => props.onFavoriet(t.id)}
              >
                <Star size={20} fill={t.favoriet ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="klein-knop start"
                aria-label={`${t.naam} starten`}
                onClick={() => props.onStart(t)}
              >
                <Play size={20} fill="currentColor" />
              </button>
              <button
                type="button"
                className="klein-knop"
                aria-label={`${t.naam} bewerken`}
                onClick={() => props.onBewerk(t.id)}
              >
                <Pencil size={18} />
              </button>
              <button
                type="button"
                className="klein-knop"
                aria-label={`${t.naam} weggooien`}
                onClick={() => props.onWeggooien(t.id)}
              >
                <Trash2 size={18} />
              </button>
            </li>
          ))}
          <li className="timer-regel nieuw">
            <button type="button" className="timer-tekst nieuw-knop" onClick={props.onNieuw}>
              <Plus size={20} aria-hidden="true" />
              <span>Nieuwe timer</span>
            </button>
            {props.spraak && (
              <button
                type="button"
                className={props.luistert ? 'mic listening' : 'mic'}
                aria-label="Timer inspreken"
                aria-pressed={props.luistert}
                onClick={props.onSpraak}
              >
                <Mic size={18} />
              </button>
            )}
          </li>
        </ul>
      </section>
      {props.onder && <div className="onder-blok">{props.onder}</div>}
    </div>
  )
}
