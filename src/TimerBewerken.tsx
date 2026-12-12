import { ArrowLeft, GripVertical, Plus, Star, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { type Herhalen, type Stap, type TimerDef, MAX_RONDES, formatTijd, leesDuur, nieuwId } from './engine'
import { naamBestaat } from './timers'

interface Props {
  /** De timer om te bewerken, of een nieuwe (nog niet bewaarde) timer. */
  timer: TimerDef
  nieuw: boolean
  /** Wat de app verstond, als de timer is ingesproken (F3). */
  verstaan?: string
  timers: TimerDef[]
  /** Mag deze timer favoriet worden (max. 6, F21)? */
  magFavoriet: boolean
  onBewaar: (t: TimerDef) => void
  onAnnuleer: () => void
}

interface StapVeld {
  id: string
  naam: string
  duur: string
}

function naarVeld(s: Stap): StapVeld {
  return { id: s.id, naam: s.naam, duur: s.duurMs > 0 ? formatTijd(s.duurMs) : '' }
}

/** Timer bewerken (F4, §6.3). */
export default function TimerBewerken({ timer, nieuw, verstaan, timers, magFavoriet, onBewaar, onAnnuleer }: Props) {
  const [naam, setNaam] = useState(timer.naam)
  const [stappen, setStappen] = useState<StapVeld[]>(timer.stappen.map(naarVeld))
  const [herhalen, setHerhalen] = useState<Herhalen>(timer.herhalen)
  const [aantal, setAantal] = useState(
    String(typeof timer.herhalen === 'number' && timer.herhalen > 1 ? timer.herhalen : 2),
  )
  const [favoriet, setFavoriet] = useState(!!timer.favoriet)
  const [schermAan, setSchermAan] = useState(!!timer.schermAan)
  const [aftellen, setAftellen] = useState(!!timer.aftellen)
  const [fouten, setFouten] = useState<Record<string, string>>({})
  const [sleep, setSleep] = useState<number | null>(null)
  const lijst = useRef<HTMLUListElement>(null)

  const modus = herhalen === 1 ? 'een' : herhalen === 'doorlopend' ? 'doorlopend' : 'n'

  function wijzigStap(i: number, deel: Partial<StapVeld>) {
    setStappen((s) => s.map((x, j) => (j === i ? { ...x, ...deel } : x)))
  }

  function bewaar() {
    const f: Record<string, string> = {}
    const n = naam.trim()
    if (!n) f.naam = 'Geef de timer een naam'
    else if (naamBestaat(timers, n, timer.id)) {
      const bestaand = timers.find((t) => t.naam.trim().toLocaleLowerCase('nl') === n.toLocaleLowerCase('nl'))
      f.naam = `Er is al een timer ${bestaand?.naam ?? n}`
    }
    const klaar: Stap[] = []
    stappen.forEach((s) => {
      const ms = leesDuur(s.duur)
      if (ms === null) f[s.id] = 'Vul een duur in, bijvoorbeeld 8:00 of 0:30'
      else klaar.push({ id: s.id, naam: s.naam.trim(), duurMs: ms })
    })
    let h: Herhalen = herhalen
    if (modus === 'n') {
      const a = Number(aantal)
      if (!Number.isInteger(a) || a < 2 || a > MAX_RONDES) f.herhalen = `Kies 2 tot ${MAX_RONDES} keer`
      else h = a
    }
    setFouten(f)
    if (Object.keys(f).length) return
    onBewaar({ ...timer, naam: n, stappen: klaar, herhalen: h, favoriet, schermAan, aftellen })
  }

  function sleepBeweeg(e: React.PointerEvent) {
    if (sleep === null || !lijst.current) return
    const regels = [...lijst.current.querySelectorAll<HTMLElement>('.stap-regel')]
    const doel = regels.findIndex((r) => {
      const b = r.getBoundingClientRect()
      return e.clientY >= b.top && e.clientY < b.bottom
    })
    if (doel >= 0 && doel !== sleep) {
      setStappen((s) => {
        const kopie = [...s]
        const [x] = kopie.splice(sleep, 1)
        kopie.splice(doel, 0, x)
        return kopie
      })
      setSleep(doel)
    }
  }

  return (
    <div className="app">
      <header className="titelbalk">
        <button type="button" className="icoonknop" aria-label="Terug" onClick={onAnnuleer}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="titel-midden">{nieuw ? 'Nieuwe timer' : 'Timer bewerken'}</h1>
        <span className="icoonknop-plek" />
      </header>

      {verstaan !== undefined && (
        <p className="verstaan" role="status">
          Verstaan: "{verstaan}".{' '}
          {timer.naam ? 'Controleer de timer en bewaar hem.' : 'Vul nog een naam in en bewaar de timer.'}
        </p>
      )}
      <div className="vlak bewerk">
        <div className="naam-regel">
          <input
            aria-label="Naam"
            placeholder="Naam, bijvoorbeeld Pasta"
            value={naam}
            onChange={(e) => setNaam(e.target.value)}
            autoFocus={nieuw}
          />
          <button
            type="button"
            className={favoriet ? 'klein-knop ster aan' : 'klein-knop ster'}
            aria-label="Favoriet"
            aria-pressed={favoriet}
            onClick={() => {
              if (!favoriet && !magFavoriet) setFouten({ ...fouten, naam: 'Je hebt al 6 favorieten' })
              else setFavoriet(!favoriet)
            }}
          >
            <Star size={22} fill={favoriet ? 'currentColor' : 'none'} />
          </button>
        </div>
        {fouten.naam && <p className="fout">{fouten.naam}</p>}
      </div>

      <section className="blok" aria-label="Stappen">
        <h2>Stappen</h2>
        <ul className="vlak lijst" ref={lijst} onPointerMove={sleepBeweeg} onPointerUp={() => setSleep(null)}>
          {stappen.map((s, i) => (
            <li key={s.id} className={sleep === i ? 'stap-regel sleept' : 'stap-regel'}>
              <div className="stap-velden">
                {stappen.length > 1 && (
                  <span
                    className="greep"
                    aria-label="Verplaatsen"
                    onPointerDown={(e) => {
                      e.preventDefault()
                      setSleep(i)
                    }}
                  >
                    <GripVertical size={20} />
                  </span>
                )}
                <input
                  className="stap-naam"
                  aria-label={`Naam stap ${i + 1}`}
                  placeholder={stappen.length > 1 ? `Stap ${i + 1}` : 'Naam stap (mag leeg)'}
                  value={s.naam}
                  onChange={(e) => wijzigStap(i, { naam: e.target.value })}
                />
                <input
                  className="stap-duur"
                  aria-label={`Duur stap ${i + 1}`}
                  placeholder="mm:ss"
                  inputMode="numeric"
                  value={s.duur}
                  onChange={(e) => wijzigStap(i, { duur: e.target.value })}
                  onBlur={() => {
                    const ms = leesDuur(s.duur)
                    if (ms !== null) wijzigStap(i, { duur: formatTijd(ms) })
                  }}
                />
                {stappen.length > 1 && (
                  <button
                    type="button"
                    className="klein-knop"
                    aria-label={`Stap ${i + 1} weggooien`}
                    onClick={() => setStappen((x) => x.filter((_, j) => j !== i))}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              {fouten[s.id] && <p className="fout">{fouten[s.id]}</p>}
            </li>
          ))}
          <li className="stap-regel">
            <button
              type="button"
              className="timer-tekst nieuw-knop"
              onClick={() => setStappen((s) => [...s, { id: nieuwId(), naam: '', duur: '' }])}
            >
              <Plus size={20} aria-hidden="true" />
              <span>Stap toevoegen</span>
            </button>
          </li>
        </ul>
      </section>

      <section className="blok" aria-label="Herhalen">
        <h2>Herhalen</h2>
        <div className="vlak">
          <div className="keuze" role="radiogroup" aria-label="Herhalen">
            <button type="button" role="radio" aria-checked={modus === 'een'} onClick={() => setHerhalen(1)}>
              1 keer
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={modus === 'n'}
              onClick={() => setHerhalen(Math.max(2, Number(aantal) || 2))}
            >
              N keer
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={modus === 'doorlopend'}
              onClick={() => setHerhalen('doorlopend')}
            >
              Doorlopend
            </button>
          </div>
          {modus === 'n' && (
            <label className="aantal-regel">
              <input
                className="aantal"
                aria-label="Aantal keer"
                inputMode="numeric"
                value={aantal}
                onChange={(e) => setAantal(e.target.value.replace(/\D/g, '').slice(0, 2))}
              />
              <span>keer</span>
            </label>
          )}
          {fouten.herhalen && <p className="fout">{fouten.herhalen}</p>}
        </div>
      </section>

      <div className="vlak schuifjes">
        <label className="schuif">
          <span>Scherm aan houden</span>
          <input type="checkbox" role="switch" checked={schermAan} onChange={(e) => setSchermAan(e.target.checked)} />
        </label>
        <label className="schuif">
          <span>Aftellen (5 s)</span>
          <input type="checkbox" role="switch" checked={aftellen} onChange={(e) => setAftellen(e.target.checked)} />
        </label>
      </div>

      <div className="knoppen-onder">
        <button type="button" className="knop" onClick={onAnnuleer}>
          Annuleren
        </button>
        <button type="button" className="knop blauw" onClick={bewaar}>
          Bewaren
        </button>
      </div>
    </div>
  )
}
