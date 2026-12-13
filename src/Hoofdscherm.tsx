import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Info,
  Mic,
  Pause,
  Pencil,
  Trash2,
  Play,
  Plus,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react'
import { useState } from 'react'
import {
  type Lopend,
  type TimerDef,
  alarmeert,
  eindMoment,
  formatTijd,
  isGepauzeerd,
  opbouw,
  positie,
  sorteerNuBezig,
} from './engine'
import { AppIcoon, StopIcoon } from './Iconen'
import Ring from './Ring'
import { useSchuiven } from './schuiven'
import { useVerborgen } from './verborgen'

interface Props {
  timers: TimerDef[]
  lopend: Lopend[]
  nu: number
  onStart: (t: TimerDef) => void
  onOpenLopend: (id: string) => void
  onPauzeWissel: (id: string) => void
  onStop: (id: string) => void
  /** Een afgelopen timer stoppen: hij blijft als "klaar" staan (F11, F22). */
  onAlarmStop: (id: string) => void
  onOpnieuw: (id: string) => void
  onNieuw: () => void
  onBewerk: (id: string) => void
  /** Weggooien met 10 seconden om het ongedaan te maken (F7). */
  onWeggooi: (id: string) => void
  onVerplaats: (van: number, naar: number) => void
  spraak: boolean
  luistert: boolean
  onSpraak: () => void
  onInfo: () => void
  onInstellingen: () => void
  /** Onderaan, zoals de installatievraag. */
  onder?: React.ReactNode
}

function eindtijd(l: Lopend, nu: number): string {
  if (positie(l, nu).fase === 'klaar') return 'klaar'
  if (isGepauzeerd(l)) return 'gepauzeerd'
  const eind = eindMoment(l)
  if (eind === null) return 'doorlopend'
  return `nog tot ${new Date(eind).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`
}

/** "+0:45": hoe lang een timer al afgelopen is (F11), met een kleiner plusteken. */
export function Over({ ms }: { ms: number }) {
  return (
    <>
      <span className="plus">+</span>
      {formatTijd(Math.floor(Math.max(0, ms) / 1000) * 1000)}
    </>
  )
}

export function NuBezigRegel({
  l,
  nu,
  onOpen,
  onPauzeWissel,
  onStop,
  onAlarmStop,
  onOpnieuw,
}: {
  l: Lopend
  nu: number
  onOpen: () => void
  onPauzeWissel: () => void
  onStop: () => void
  onAlarmStop: () => void
  onOpnieuw: () => void
}) {
  const p = positie(l, nu)
  const afgelopen = alarmeert(l, nu)
  const klaar = p.fase === 'klaar'
  const over =
    p.fase === 'stap' ? p.resterendMs / p.stapDuurMs : p.fase === 'aftellen' ? p.resterendMs / l.aftellenMs : 0
  let tijd: React.ReactNode = '0:00'
  let tekst = '0:00'
  if (afgelopen && p.fase === 'klaar') {
    tekst = formatTijd(Math.floor((nu - p.klaarOpMs) / 1000) * 1000)
    tijd = <Over ms={nu - p.klaarOpMs} />
  } else if (!klaar) tijd = tekst = formatTijd(p.resterendMs)
  const lengte = tekst.length >= 8 ? ' heel-lang' : tekst.length >= 6 ? ' lang' : ''
  return (
    <li className="nu-regel" data-id={l.id}>
      <button type="button" className="nu-open" onClick={onOpen} aria-label={`${l.timer.naam} openen`}>
        <Ring over={klaar ? 1 : over} maat={56} dikte={5} kleur={klaar ? 'var(--rood)' : undefined}>
          <span className={(klaar ? 'nu-tijd rood' : 'nu-tijd') + lengte}>{tijd}</span>
        </Ring>
        <span className="nu-naam">
          <strong>{l.timer.naam}</strong>
          <small className={klaar ? 'rood vet' : undefined}>{afgelopen ? 'afgelopen' : eindtijd(l, nu)}</small>
        </span>
      </button>
      {afgelopen ? (
        <button type="button" className="rondknop" aria-label="Stoppen" onClick={onAlarmStop}>
          <StopIcoon maat={20} />
        </button>
      ) : klaar ? (
        <>
          <button type="button" className="rondknop" aria-label="Opnieuw" onClick={onOpnieuw}>
            <RotateCcw size={18} strokeWidth={1.75} />
          </button>
          <button type="button" className="rondknop" aria-label="Weghalen" onClick={onStop}>
            <X size={18} strokeWidth={1.75} />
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
            {isGepauzeerd(l) ? <Play size={18} strokeWidth={1.75} /> : <Pause size={18} strokeWidth={1.75} />}
          </button>
          <button type="button" className="rondknop" aria-label="Stoppen" onClick={onStop}>
            <StopIcoon maat={20} />
          </button>
        </>
      )}
    </li>
  )
}

/**
 * De lipjes op de rand van een scrollende lijst (§6.2, zoals Lijstjes F29): bovenaan "↑ 2" als er regels boven het
 * vak staan, onderaan "↓ 3" als er regels onder staan. Ze liggen over de rand heen, zodat er niets verspringt.
 */
function Lipjes({ v }: { v: ReturnType<typeof useVerborgen> }) {
  return (
    <>
      {v.boven > 0 && (
        <button type="button" className="lipje boven" onClick={v.omhoog} aria-label={`Nog ${v.boven} hierboven`}>
          <ChevronUp size={14} strokeWidth={2.6} aria-hidden="true" />
          {v.boven}
        </button>
      )}
      {v.onder > 0 && (
        <button type="button" className="lipje onder" onClick={v.omlaag} aria-label={`Nog ${v.onder} hieronder`}>
          <ChevronDown size={14} strokeWidth={2.6} aria-hidden="true" />
          {v.onder}
        </button>
      )}
    </>
  )
}

export default function Hoofdscherm(props: Props) {
  const { timers, lopend, nu } = props
  const [sleep, setSleep] = useState<number | null>(null)
  const [nuLijst, setNuLijst] = useState<HTMLUListElement | null>(null)
  const [mijnLijst, setMijnLijst] = useState<HTMLUListElement | null>(null)
  const nuVerborgen = useVerborgen(nuLijst, lopend.length)
  const nuGesorteerd = sorteerNuBezig(lopend, nu)
  useSchuiven(nuLijst, nuGesorteerd.map((l) => l.id).join(','))
  const mijnVerborgen = useVerborgen(mijnLijst, timers.length)

  function sleepStart(e: React.PointerEvent, index: number) {
    e.preventDefault()
    setSleep(index)
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  function sleepBeweeg(e: React.PointerEvent) {
    if (sleep === null || !mijnLijst) return
    const regels = [...mijnLijst.querySelectorAll<HTMLElement>('.timer-regel')]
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
    <div className="app hoofdscherm">
      <header className="titelbalk">
        <h1 className="app-titel">
          <AppIcoon /> Timer
        </h1>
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
        <section className="blok nu-bezig" aria-label="Nu bezig">
          <h2>{lopend.length > 1 ? `Nu bezig (${lopend.length})` : 'Nu bezig'}</h2>
          <div className="vlak lijst-vlak">
            <ul className="lijst nu-lijst" ref={setNuLijst}>
              {nuGesorteerd.map((l) => (
                <NuBezigRegel
                  key={l.id}
                  l={l}
                  nu={nu}
                  onOpen={() => props.onOpenLopend(l.id)}
                  onPauzeWissel={() => props.onPauzeWissel(l.id)}
                  onStop={() => props.onStop(l.id)}
                  onAlarmStop={() => props.onAlarmStop(l.id)}
                  onOpnieuw={() => props.onOpnieuw(l.id)}
                />
              ))}
            </ul>
            <Lipjes v={nuVerborgen} />
          </div>
        </section>
      )}

      <section className="blok mijn-timers" aria-label="Mijn timers">
        <h2>Mijn timers</h2>
        <div className="vlak lijst-vlak">
          <ul
            className="lijst mijn-lijst"
            ref={setMijnLijst}
            onPointerMove={sleepBeweeg}
            onPointerUp={() => setSleep(null)}
          >
            {timers.map((t, i) => (
              <li key={t.id} className={sleep === i ? 'timer-regel sleept' : 'timer-regel'}>
                <span className="greep" aria-label="Verplaatsen" onPointerDown={(e) => sleepStart(e, i)}>
                  <GripVertical size={20} />
                </span>
                <button
                  type="button"
                  className="timer-tekst"
                  aria-label={`${t.naam} starten`}
                  onClick={() => props.onStart(t)}
                >
                  <span>{t.naam}</span>
                  <small>{opbouw(t)}</small>
                </button>
                <button
                  type="button"
                  className="klein-knop prullenbak"
                  aria-label={`${t.naam} weggooien`}
                  onClick={() => props.onWeggooi(t.id)}
                >
                  <Trash2 size={18} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="klein-knop potlood"
                  aria-label={`${t.naam} bewerken`}
                  onClick={() => props.onBewerk(t.id)}
                >
                  <Pencil size={18} strokeWidth={1.75} />
                </button>
              </li>
            ))}
            {timers.length === 0 && <li className="leeg">Nog geen timers. Maak er een met de plusknop.</li>}
          </ul>
          <Lipjes v={mijnVerborgen} />
        </div>
        {props.onder && <div className="onder-blok">{props.onder}</div>}
      </section>

      <div className="zwevend">
        {props.spraak && (
          <button
            type="button"
            className={props.luistert ? 'mic zwevend-mic listening' : 'mic zwevend-mic'}
            aria-label="Timer inspreken"
            aria-pressed={props.luistert}
            onClick={props.onSpraak}
          >
            <Mic size={20} />
          </button>
        )}
        <button type="button" className="zwevend-plus" aria-label="Nieuwe timer" onClick={props.onNieuw}>
          <Plus size={28} strokeWidth={2.6} />
        </button>
      </div>
    </div>
  )
}
