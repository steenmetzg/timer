import { ArrowLeft, Lock, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { type Lopend, MAX_RONDES, formatTijd, heeftRondes, isGepauzeerd, positie, rondesVan } from './engine'
import { StopIcoon } from './Iconen'
import { useState } from 'react'
import { Over } from './Hoofdscherm'
import Ring from './Ring'
import Vergrendeld from './Vergrendeld'
import { KEY_PREFIX } from './storageKey'

/** Onthoudt dat je het slotje kent; dan staat de tip niet meer onderaan (O2). */
const SLOT_TIP_KEY = `${KEY_PREFIX}slot-tip-gezien`

interface Props {
  l: Lopend
  nu: number
  onTerug: () => void
  onPauzeWissel: () => void
  onStop: () => void
  /** De getoonde stap verlengen (of de laatste stap als de timer is afgelopen). */
  onVerleng: (ms: number) => void
  onRondeErbij: () => void
  onVorige: () => void
  onVolgende: () => void
  /** Het alarm stoppen: de timer blijft als "klaar" in het overzicht staan (F11, F22). */
  onAlarmStop: () => void
  onOpnieuw: () => void
}

const RING = 260

/** De lopende timer (F9, F11, F25, §6.4). */
export default function LopendScherm({
  l,
  nu,
  onTerug,
  onPauzeWissel,
  onStop,
  onVerleng,
  onRondeErbij,
  onVorige,
  onVolgende,
  onAlarmStop,
  onOpnieuw,
}: Props) {
  const p = positie(l, nu)
  const meerStappen = l.timer.stappen.length > 1
  const [slot, setSlot] = useState(false)
  const [tip, setTip] = useState(() => localStorage.getItem(SLOT_TIP_KEY) !== '1')
  const tipWeg = () => {
    localStorage.setItem(SLOT_TIP_KEY, '1')
    setTip(false)
  }
  // Bij het eindalarm ontgrendelt de app vanzelf (F24).
  const vergrendeld = slot && p.fase !== 'klaar'

  let inhoud: React.ReactNode
  if (p.fase === 'aftellen') {
    inhoud = (
      <>
        <p className="stap-titel">
          Klaar voor <strong>{p.volgende.naam || l.timer.naam}</strong>
        </p>
        <Ring over={p.resterendMs / l.aftellenMs} maat={RING} dikte={12}>
          <span className="groot-cijfer">{Math.ceil(p.resterendMs / 1000)}</span>
        </Ring>
        <div className="knoppen-lopend">
          <button type="button" className="knop groot blauw" onClick={onVolgende}>
            <SkipForward size={20} aria-hidden="true" /> Overslaan
          </button>
          <StopKnop onClick={onStop} />
        </div>
      </>
    )
  } else if (p.fase === 'klaar') {
    inhoud = (
      <>
        <p className="klaar-titel">{l.timer.naam} is klaar</p>
        <Ring over={1} maat={RING} dikte={12} kleur="var(--rood)">
          <span className="groot-tijd rood">{l.klaarOpMs === undefined ? <Over ms={nu - p.klaarOpMs} /> : '0:00'}</span>
          <span className="ronde">
            afgelopen om {new Date(p.klaarOpMs).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </Ring>
        <div className="knoppen-lopend">
          <button type="button" className="knop groot blauw" onClick={onAlarmStop}>
            Stoppen
          </button>
          <ErbijKnoppen l={l} onVerleng={onVerleng} onRondeErbij={onRondeErbij} />
          <div className="knoppen-rij">
            <button type="button" className="knop" onClick={onOpnieuw}>
              <RotateCcw size={18} aria-hidden="true" /> Opnieuw
            </button>
          </div>
        </div>
      </>
    )
  } else {
    const rood = p.resterendMs <= 5000
    inhoud = (
      <>
        <p className="stap-titel">{meerStappen ? p.stap.naam || `Stap ${p.stapIndex + 1}` : ' '}</p>
        <Ring over={p.resterendMs / p.stapDuurMs} maat={RING} dikte={12}>
          <span className={`groot-tijd${rood ? ' rood' : ''}${p.resterendMs > 3_600_000 ? ' lang' : ''}`}>
            {formatTijd(p.resterendMs)}
          </span>
          {p.rondes !== 1 && (
            <span className="ronde">{p.rondes === null ? `Ronde ${p.ronde}` : `Ronde ${p.ronde} van ${p.rondes}`}</span>
          )}
        </Ring>
        <p className="daarna">
          {p.volgende && meerStappen ? (
            <>
              Daarna: {p.volgende.naam || 'volgende stap'} {formatTijd(p.volgende.duurMs)}
            </>
          ) : (
            ' '
          )}
        </p>
        <div className="knoppen-lopend">
          <div className="knoppen-rij">
            <button type="button" className="knop groot blauw" onClick={onPauzeWissel}>
              {isGepauzeerd(l) ? (
                <>
                  <Play size={20} aria-hidden="true" /> Doorgaan
                </>
              ) : (
                <>
                  <Pause size={20} aria-hidden="true" /> Pauze
                </>
              )}
            </button>
            <StopKnop onClick={onStop} />
          </div>
          <ErbijKnoppen l={l} onVerleng={onVerleng} onRondeErbij={onRondeErbij} />
          {meerStappen && (
            <div className="knoppen-rij">
              <button type="button" className="knop" onClick={onVorige}>
                <SkipBack size={18} aria-hidden="true" /> Vorige
              </button>
              <button type="button" className="knop" onClick={onVolgende}>
                Volgende <SkipForward size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </>
    )
  }

  return (
    <div className="app lopend">
      <header className="titelbalk">
        <button type="button" className="icoonknop" aria-label="Terug" onClick={onTerug}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="titel-midden">{l.timer.naam}</h1>
        {p.fase === 'klaar' ? (
          <span className="icoonknop-plek" />
        ) : (
          <button
            type="button"
            className="icoonknop"
            aria-label="Vergrendelen"
            onClick={() => {
              tipWeg()
              setSlot(true)
            }}
          >
            <Lock size={20} />
          </button>
        )}
      </header>
      <div className="lopend-inhoud">{inhoud}</div>
      {tip && p.fase !== 'klaar' && (
        <div className="melding onder" role="status">
          <span>
            Zet het scherm niet uit, want dan hoor je het alarm niet. Tik op het slotje: dan blijft het scherm aan en
            kan er niets per ongeluk worden aangetikt.
          </span>
          <button type="button" onClick={tipWeg}>
            Begrepen
          </button>
        </div>
      )}
      {vergrendeld && <Vergrendeld onOntgrendel={() => setSlot(false)} />}
    </div>
  )
}

function StopKnop({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="knop stoppen" onClick={onClick}>
      <StopIcoon maat={22} /> Stoppen
    </button>
  )
}

/** "+ 10 sec", "+ 30 sec" en, bij een timer met een vast aantal rondes, "+ 1 ronde" (F9, F11). */
function ErbijKnoppen({
  l,
  onVerleng,
  onRondeErbij,
}: {
  l: Lopend
  onVerleng: (ms: number) => void
  onRondeErbij: () => void
}) {
  return (
    <div className="knoppen-rij erbij">
      {[10, 30].map((sec) => (
        <button
          key={sec}
          type="button"
          className="knop"
          aria-label={`${sec} seconden erbij`}
          onClick={() => onVerleng(sec * 1000)}
        >
          <Plus size={18} aria-hidden="true" /> {sec} sec
        </button>
      ))}
      {heeftRondes(l) && (
        <button
          type="button"
          className="knop"
          aria-label="1 ronde erbij"
          disabled={rondesVan(l) === MAX_RONDES}
          onClick={onRondeErbij}
        >
          <Plus size={18} aria-hidden="true" /> 1 ronde
        </button>
      )}
    </div>
  )
}
