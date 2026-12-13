import { useSpraak } from 'pwa-basis'
import { ArrowLeft, GripVertical, Mic, Plus, Trash2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { type Herhalen, type Stap, type TimerDef, MAX_RONDES, MAX_STAP_MS, formatTijd, nieuwId } from './engine'
import { begrijpBeste } from './spraakTimer'
import TijdVeld from './TijdVeld'
import { cijfersNaarMs, msNaarCijfers } from './tijdInvoer'
import { heeftStappen, naamBestaat } from './timers'

interface Props {
  /** De timer om te bewerken, of een nieuwe (nog niet bewaarde) timer. */
  timer: TimerDef
  nieuw: boolean
  /** Wat de app verstond, als de timer is ingesproken (F3). */
  verstaan?: string
  timers: TimerDef[]
  /** Microfoon op de regel met naam en tijd (F3). */
  spraak: boolean
  /** Alleen bij een bestaande timer: weggooien (F7, §6.3). */
  onWeggooien?: () => void
  onBewaar: (t: TimerDef) => void
  onAnnuleer: () => void
}

interface StapVeld {
  id: string
  naam: string
  cijfers: string
}

const naarVeld = (s: Stap): StapVeld => ({ id: s.id, naam: s.naam, cijfers: msNaarCijfers(s.duurMs) })

/** Nieuwe timer en Timer bewerken: één scherm (F3, F4, §6.3). */
export default function TimerBewerken(props: Props) {
  const { timer, nieuw, timers, onBewaar, onAnnuleer, onWeggooien } = props
  const begin = heeftStappen(timer)
  const [naam, setNaam] = useState(timer.naam)
  const [metStappen, setMetStappen] = useState(begin)
  const [tijd, setTijd] = useState(begin ? '' : msNaarCijfers(timer.stappen[0]?.duurMs ?? 0))
  const [stappen, setStappen] = useState<StapVeld[]>(
    (begin ? timer.stappen : (timer.bewaardeStappen ?? [])).map(naarVeld),
  )
  const [herhalen, setHerhalen] = useState<Herhalen>(timer.herhalen)
  const [aantal, setAantal] = useState(
    String(typeof timer.herhalen === 'number' && timer.herhalen > 1 ? timer.herhalen : 2),
  )
  const [schermAan, setSchermAan] = useState(!!timer.schermAan)
  const [spraakAftellen, setSpraakAftellen] = useState(!!timer.spraakAftellen)
  const [stapNoemen, setStapNoemen] = useState(!!timer.stapNoemen)
  const [verstaan, setVerstaan] = useState(props.verstaan)
  const [fouten, setFouten] = useState<Record<string, string>>({})
  const [sleep, setSleep] = useState<number | null>(null)
  const lijst = useRef<HTMLUListElement>(null)

  const modus = herhalen === 1 ? 'een' : herhalen === 'doorlopend' ? 'doorlopend' : 'n'
  const totaalMs = stappen.reduce((som, s) => som + cijfersNaarMs(s.cijfers), 0)

  const mic = useSpraak(
    'Timer',
    (alternatieven) => {
      const r = begrijpBeste(alternatieven)
      setVerstaan(alternatieven[0] ?? '')
      if (!r) return
      const u = r.uitkomst
      if (u.naam) setNaam(u.naam)
      if (u.soort === 'maak') setHerhalen(u.herhalen)
      if (u.stappen.length > 1 || (u.stappen.length === 1 && metStappen)) {
        setStappen(
          u.stappen.map((s, i) => ({
            id: nieuwId(),
            naam: s.naam || `Stap ${i + 1}`,
            cijfers: msNaarCijfers(s.duurMs),
          })),
        )
        setMetStappen(true)
      } else if (u.stappen.length === 1) {
        setTijd(msNaarCijfers(u.stappen[0].duurMs))
      }
    },
    (fout) => setVerstaan(fout),
  )

  // Microfoon bij Stap toevoegen: "Rust 30 seconden" voegt een stap toe; meer stappen in één zin mag ook.
  const stapMic = useSpraak(
    'Timer',
    (alternatieven) => {
      const r = begrijpBeste(alternatieven)
      setVerstaan(alternatieven[0] ?? '')
      if (!r) return
      const u = r.uitkomst
      setStappen((oud) => [
        ...oud,
        ...u.stappen.map((x, i) => ({
          id: nieuwId(),
          naam: x.naam || (u.stappen.length === 1 && u.naam) || `Stap ${oud.length + i + 1}`,
          cijfers: msNaarCijfers(x.duurMs),
        })),
      ])
    },
    (fout) => setVerstaan(fout),
  )

  function zetMetStappen(aan: boolean) {
    if (aan) {
      if (stappen.length === 0) setStappen([{ id: nieuwId(), naam: 'Stap 1', cijfers: tijd }])
      setTijd('')
    } else {
      setTijd(msNaarCijfers(totaalMs))
    }
    setMetStappen(aan)
  }

  function wijzigStap(i: number, deel: Partial<StapVeld>) {
    setStappen((s) => s.map((x, j) => (j === i ? { ...x, ...deel } : x)))
  }

  function leesTijd(c: string): number | null {
    const ms = cijfersNaarMs(c)
    return ms >= 1000 && ms <= MAX_STAP_MS ? ms : null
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
    for (const [i, s] of stappen.entries()) {
      const ms = leesTijd(s.cijfers)
      if (ms !== null) klaar.push({ id: s.id, naam: s.naam.trim() || `Stap ${i + 1}`, duurMs: ms })
      else if (metStappen) f[s.id] = 'Vul een tijd in'
    }
    const enkel = leesTijd(tijd)
    if (!metStappen && enkel === null) f.tijd = 'Vul een tijd in'
    let h: Herhalen = herhalen
    if (modus === 'n') {
      const a = Number(aantal)
      if (!Number.isInteger(a) || a < 2 || a > MAX_RONDES) f.herhalen = `Kies 2 tot ${MAX_RONDES} keer`
      else h = a
    }
    setFouten(f)
    if (Object.keys(f).length) return
    const basis = { ...timer, naam: n, herhalen: h, schermAan, spraakAftellen, aftellen: false }
    if (metStappen) {
      onBewaar({ ...basis, metStappen: true, stappen: klaar, bewaardeStappen: undefined, stapNoemen })
    } else {
      const id = timer.stappen.length === 1 && !begin ? timer.stappen[0].id : nieuwId()
      onBewaar({
        ...basis,
        metStappen: false,
        stappen: [{ id, naam: '', duurMs: enkel! }],
        bewaardeStappen: klaar.length ? klaar : undefined,
        stapNoemen,
      })
    }
  }

  function sleepBeweeg(e: React.PointerEvent) {
    if (sleep === null || !lijst.current) return
    const regels = [...lijst.current.querySelectorAll<HTMLElement>('.stap-regel')]
    const doel = regels.findIndex((r) => {
      const b = r.getBoundingClientRect()
      return e.clientY >= b.top && e.clientY < b.bottom
    })
    if (doel >= 0 && doel !== sleep && doel < stappen.length) {
      setStappen((s) => {
        const kopie = [...s]
        const [x] = kopie.splice(sleep, 1)
        kopie.splice(doel, 0, x)
        return kopie
      })
      setSleep(doel)
    }
  }

  const herhaalKeuze = (
    <>
      <div className="schuifkeuze" role="radiogroup" aria-label="Herhalen">
        <button type="button" role="radio" aria-checked={modus === 'een'} onClick={() => setHerhalen(1)}>
          Eén keer
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={modus === 'n'}
          onClick={() => setHerhalen(Math.max(2, Number(aantal) || 2))}
        >
          Meer keer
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
    </>
  )

  return (
    <div className="app bewerk-scherm">
      <header className="titelbalk">
        <button type="button" className="icoonknop" aria-label="Terug" onClick={onAnnuleer}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="titel-midden">{nieuw ? 'Nieuwe timer' : 'Timer bewerken'}</h1>
        <span className="icoonknop-plek" />
      </header>

      {verstaan !== undefined && (
        <p className="verstaan" role="status">
          Verstaan: "{verstaan}". Controleer de timer en bewaar hem.
        </p>
      )}

      <section className="blok" aria-label="Timer">
        <div className="kop-regel">
          <h2>Timer</h2>
          <label className="schuif klein">
            <span>Scherm aanhouden</span>
            <input type="checkbox" role="switch" checked={schermAan} onChange={(e) => setSchermAan(e.target.checked)} />
          </label>
        </div>
        <div className="vlak bewerk">
          <div className="naam-regel">
            <input
              aria-label="Naam"
              placeholder="Naam"
              value={naam}
              onChange={(e) => setNaam(e.target.value)}
              autoFocus={nieuw && !props.verstaan}
            />
            {!metStappen && <TijdVeld label="Tijd" cijfers={tijd} onChange={setTijd} />}
            {props.spraak && (
              <button
                type="button"
                className={mic.listening ? 'mic groot listening' : 'mic groot'}
                aria-label={mic.listening ? 'Stoppen met luisteren' : 'Naam en tijd inspreken'}
                aria-pressed={mic.listening}
                onClick={() => (mic.listening ? mic.stop() : mic.start())}
              >
                <Mic size={20} />
              </button>
            )}
          </div>
          {fouten.naam && <p className="fout">{fouten.naam}</p>}
          {fouten.tijd && <p className="fout">{fouten.tijd}</p>}
          <label className="vinkje">
            <input type="checkbox" checked={metStappen} onChange={(e) => zetMetStappen(e.target.checked)} />
            <span>Timer met stappen</span>
          </label>
          {!metStappen && herhaalKeuze}
        </div>
      </section>

      {metStappen && (
        <>
          <section className="blok" aria-label="Stappen">
            <h2>Stappen</h2>
            <ul
              className="vlak lijst stappen"
              ref={lijst}
              onPointerMove={sleepBeweeg}
              onPointerUp={() => setSleep(null)}
            >
              {stappen.map((s, i) => (
                <li key={s.id} className={sleep === i ? 'stap-regel sleept' : 'stap-regel'}>
                  <div className="stap-velden">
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
                    <input
                      className="stap-naam"
                      aria-label={`Naam stap ${i + 1}`}
                      placeholder={`Stap ${i + 1}`}
                      value={s.naam}
                      onChange={(e) => wijzigStap(i, { naam: e.target.value })}
                    />
                    <TijdVeld
                      className="tijd-veld stap-duur"
                      label={`Tijd stap ${i + 1}`}
                      cijfers={s.cijfers}
                      onChange={(c) => wijzigStap(i, { cijfers: c })}
                    />
                    <button
                      type="button"
                      className="klein-knop potlood"
                      aria-label={`Stap ${i + 1} weggooien`}
                      disabled={stappen.length < 2}
                      onClick={() => setStappen((x) => x.filter((_, j) => j !== i))}
                    >
                      <X size={18} strokeWidth={1.75} />
                    </button>
                  </div>
                  {fouten[s.id] && <p className="fout">{fouten[s.id]}</p>}
                </li>
              ))}
              <li className="totaal-regel">
                <span>Totaal</span>
                <strong className="totaal-tijd">{formatTijd(totaalMs)}</strong>
                <span className="totaal-plek" />
              </li>
              <li className="stap-regel toevoeg-regel">
                <button
                  type="button"
                  className="timer-tekst nieuw-knop"
                  onClick={() =>
                    setStappen((s) => [...s, { id: nieuwId(), naam: `Stap ${s.length + 1}`, cijfers: '' }])
                  }
                >
                  <Plus size={18} aria-hidden="true" />
                  <span>Stap toevoegen</span>
                </button>
                {props.spraak && (
                  <button
                    type="button"
                    className={stapMic.listening ? 'mic listening' : 'mic'}
                    aria-label={stapMic.listening ? 'Stoppen met luisteren' : 'Stap inspreken'}
                    aria-pressed={stapMic.listening}
                    onClick={() => (stapMic.listening ? stapMic.stop() : stapMic.start())}
                  >
                    <Mic size={18} />
                  </button>
                )}
              </li>
            </ul>
          </section>

          <section className="blok" aria-label="Herhalen">
            <h2>Herhalen</h2>
            <div>{herhaalKeuze}</div>
          </section>
        </>
      )}

      <section className="blok" aria-label="Aftellen">
        <h2>Aftellen</h2>
        <div className="vlak schuifjes">
          <label className="schuif">
            <span>
              Aftellen met spraak
              <small>"5, 4, 3, 2, 1" in plaats van tikjes</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={spraakAftellen}
              onChange={(e) => setSpraakAftellen(e.target.checked)}
            />
          </label>
          {metStappen && (
            <label className="schuif">
              <span>
                Volgende stap noemen
                <small>"Volgende stap … {stappen[1]?.naam || 'Rust'} … 5, 4, 3, 2, 1"</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={stapNoemen}
                onChange={(e) => setStapNoemen(e.target.checked)}
              />
            </label>
          )}
        </div>
      </section>

      <div className="knoppen-onder">
        <button type="button" className="knop" onClick={onAnnuleer}>
          Annuleren
        </button>
        <button type="button" className="knop blauw" onClick={bewaar}>
          Bewaren
        </button>
      </div>
      {onWeggooien && (
        <button type="button" className="knop weggooien" onClick={onWeggooien}>
          <Trash2 size={18} aria-hidden="true" /> Timer weggooien
        </button>
      )}
    </div>
  )
}
