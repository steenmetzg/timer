import { InstallatieVraag, spraakMogelijk, useAutoBackup, useInstallatieVraag, useSpraak } from 'pwa-basis'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type Lopend,
  type TimerDef,
  alarmeert,
  eindMoment,
  formatTijd,
  gebeurtenissen,
  hervat,
  isGepauzeerd,
  markeerKlaar,
  nieuwId,
  opnieuw,
  pauzeer,
  positie,
  rondeTekst,
  start,
  verleng,
  verstreken,
  volgendeStap,
  vorigeStap,
} from './engine'
import {
  alarm,
  heeftAlarmPlan,
  houdAlarmen,
  houdGeluidWakker,
  ontgrendelGeluid,
  planAlarm,
  stapSignaal,
  tik,
} from './geluid'
import Hoofdscherm from './Hoofdscherm'
import Informatie from './Informatie'
import Instellingen from './Instellingen'
import LopendScherm from './LopendScherm'
import NewVersion from './NewVersion'
import { backupConfig, inhoudTekst, leesBackup } from './backup'
import { useSchermAan } from './schermAan'
import { KEY_PREFIX } from './storageKey'
import { begrijpBeste } from './spraakTimer'
import { eigenStapnaam, kanSpreken, spreek, spreekMetPauze, warmSpraakOp } from './spreek'
import TimerBewerken from './TimerBewerken'
import {
  KLAAR_ZICHTBAAR_MS,
  bewaarInstellingen,
  bewaarLopend,
  bewaarTimers,
  laadInstellingen,
  laadLopend,
  laadTimers,
} from './timers'

type Scherm =
  | { soort: 'hoofd' }
  | { soort: 'instellingen' }
  | { soort: 'info' }
  | { soort: 'lopend'; id: string }
  | { soort: 'bewerk'; timer: TimerDef; nieuw: boolean; verstaan?: string }

interface Weggegooid {
  timer: TimerDef
  index: number
  totMs: number
}

/** Een melding van de telefoon als de app niet in beeld is (F11; werkt alleen zolang de browser de app laat draaien, O2). */
function toonMelding(tekst: string): void {
  if (document.visibilityState === 'visible' || !('Notification' in window) || Notification.permission !== 'granted')
    return
  const opties: NotificationOptions = {
    body: 'Tik om de timer te openen',
    tag: 'timer-klaar',
    requireInteraction: true,
  }
  navigator.serviceWorker?.ready
    .then((r) => r.showNotification(tekst, opties))
    .catch(() => {
      new Notification(tekst, opties)
    })
}

const ONGEDAAN_MS = 10_000
const ALARM_ELKE_MS = 1500
const ALARM_MAX_MS = 60_000
/** Na zo lang niet in beeld laten we alleen nog de laatste, recente gebeurtenis horen (F13). */
const RECENT_MS = 1500
/** Zo veel eerder beginnen met spreken, omdat de stem even nodig heeft. */
const SPRAAK_VOORUIT_MS = 300
/** Pauze tussen "Volgende stap" en de naam. */
const NAAM_NA_MS = 1300

export default function App() {
  const [timers, setTimers] = useState<TimerDef[]>(laadTimers)
  const [lopend, setLopend] = useState<Lopend[]>(laadLopend)
  const [instellingen, setInstellingen] = useState(laadInstellingen)
  const [scherm, setScherm] = useState<Scherm>({ soort: 'hoofd' })
  const [nu, setNu] = useState(() => Date.now())
  const [melding, setMelding] = useState<{ tekst: string; totMs: number } | null>(null)
  const [weggegooid, setWeggegooid] = useState<Weggegooid | null>(null)
  const laatst = useRef(nu)
  const installatieVraag = useInstallatieVraag(KEY_PREFIX)
  const laatsteAlarm = useRef(0)
  const verwerk = useRef((_nu: number) => {})

  useEffect(() => bewaarTimers(timers), [timers])
  useEffect(() => bewaarLopend(lopend), [lopend])
  useEffect(() => bewaarInstellingen(instellingen), [instellingen])

  // De klok: alleen tikken als er iets loopt of telt.
  const tikt = lopend.length > 0 || weggegooid !== null || melding !== null
  useEffect(() => {
    if (!tikt) return
    const stap = () => {
      const n = Date.now()
      setNu(n)
      verwerk.current(n)
    }
    const i = setInterval(stap, 250)
    const zicht = stap
    document.addEventListener('visibilitychange', zicht)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', zicht)
    }
  }, [tikt])

  // Geluid mag pas na een tik van de gebruiker.
  useEffect(() => {
    const f = () => {
      ontgrendelGeluid()
      warmSpraakOp()
    }
    document.addEventListener('pointerdown', f)
    return () => document.removeEventListener('pointerdown', f)
  }, [])

  // Aftellen met spraak (F10): vooruit inplannen, zodat elk cijfer op de seconde valt ondanks de vertraging van de
  // stem en de klok van 250 ms.
  function plantSpraak(l: Lopend, van: number, nu: number, volume: number) {
    const { spraakAftellen } = l.timer
    if (!spraakAftellen || !kanSpreken()) return
    for (const g of gebeurtenissen(l, van + SPRAAK_VOORUIT_MS, nu + SPRAAK_VOORUIT_MS)) {
      const wacht = g.opMs - SPRAAK_VOORUIT_MS - Date.now()
      if (wacht < -RECENT_MS) continue
      if (g.soort === 'tik' && spraakAftellen) {
        window.setTimeout(() => spreek(String(g.seconde), volume, true), Math.max(0, wacht))
      } else if (g.soort === 'aankondiging' && eigenStapnaam(g.volgende.naam)) {
        const naam = g.volgende.naam.trim()
        window.setTimeout(() => spreek('Volgende stap', volume, true), Math.max(0, wacht))
        window.setTimeout(() => spreek(naam, volume), Math.max(0, wacht) + NAAM_NA_MS)
      }
    }
  }

  // Spraakbegeleiding (F10): aan het begin van elke ronde "Interval … ronde 2 van 8 begonnen". Alleen als de ronde
  // tussen de vorige en deze tik begon, dus niet na een pauze midden in de eerste stap of als de app lang weg was.
  function meldRonde(l: Lopend, van: number, nu: number, volume: number) {
    if (!l.timer.spraakAftellen || !kanSpreken() || l.gestartOpMs === null || nu - van > RECENT_MS) return
    const p = positie(l, nu)
    if (p.fase !== 'stap' || p.stapIndex !== 0) return
    const vanV = verstreken(l, van)
    const nuV = verstreken(l, nu)
    const begin = nuV - (p.stapDuurMs - p.resterendMs)
    if (nuV === 0 || !(begin > vanV || (begin === 0 && vanV === 0))) return
    const tekst = rondeTekst(l.timer.naam, p.ronde, p.rondes)
    if (!tekst) return
    if (tekst[0]) spreekMetPauze(tekst[0], tekst[1], volume)
    else spreek(tekst[1], volume, true)
  }

  // Geluiden, alarm, en afgelopen timers afhandelen (F10, F11, F22). Draait bij elke tik van de klok, met de
  // toestand van dat moment.
  useEffect(() => {
    verwerk.current = (nu: number) => {
      const van = laatst.current
      laatst.current = nu
      const { volume, trillen } = instellingen
      let wijzig = false
      let nieuwAlarm: string | null = null
      const volgende: Lopend[] = []
      for (const l of lopend) {
        for (const g of gebeurtenissen(l, van, nu)) {
          if (nu - g.opMs > RECENT_MS) continue
          if (g.soort === 'tik') {
            if (!(l.timer.spraakAftellen && kanSpreken())) tik(volume)
          } else if (g.soort === 'aankondiging') {
            // wordt hieronder vooruit ingepland
          } else if (g.soort === 'stapKlaar') stapSignaal(volume, trillen)
          else {
            nieuwAlarm = l.id
            if (instellingen.meldingen) toonMelding(`${l.timer.naam} is klaar`)
          }
        }
        if (l.klaarOpMs !== undefined && nu - l.klaarOpMs > KLAAR_ZICHTBAAR_MS) {
          wijzig = true
          continue
        }
        volgende.push(l)
        plantSpraak(l, van, nu, volume)
        meldRonde(l, van, nu, volume)
      }
      // Het alarm klinkt hoogstens 1 minuut; de tijd loopt door tot je stopt (F11).
      const alarmerend = volgende.some((l) => {
        if (!alarmeert(l, nu)) return false
        const p = positie(l, nu)
        return p.fase === 'klaar' && nu - p.klaarOpMs < ALARM_MAX_MS
      })
      if (alarmerend && nu - laatsteAlarm.current >= ALARM_ELKE_MS) {
        laatsteAlarm.current = nu
        // Is het alarm vooruit ingepland (O2), dan klinkt dat al; hier alleen nog trillen.
        const gepland = volgende.some((l) => alarmeert(l, nu) && heeftAlarmPlan(l.id))
        if (gepland) {
          if (trillen) navigator.vibrate?.([300, 150, 300])
        } else alarm(volume, trillen, instellingen.alarmGeluid)
      }
      houdGeluidWakker()
      if (nieuwAlarm && document.visibilityState === 'visible') setScherm({ soort: 'lopend', id: nieuwAlarm })
      if (wijzig) setLopend(volgende)
      if (melding && nu >= melding.totMs) setMelding(null)
      if (weggegooid && nu >= weggegooid.totMs) setWeggegooid(null)
    }
  })

  // Het alarm vooruit inplannen op de klok van de geluidskaart, zodat het ook klinkt als de telefoon de app met het
  // scherm uit nauwelijks laat draaien (O2). Opnieuw bij elke wijziging (pauze, verlengen, stoppen, volume).
  useEffect(() => {
    const ids = new Set<string>()
    for (const l of lopend) {
      const eind = eindMoment(l)
      if (l.klaarOpMs !== undefined || eind === null) continue
      ids.add(l.id)
      planAlarm(l.id, eind, instellingen.volume, instellingen.alarmGeluid, ALARM_ELKE_MS, ALARM_MAX_MS)
    }
    houdAlarmen(ids)
  }, [lopend, instellingen.volume, instellingen.alarmGeluid])
  useEffect(() => () => houdAlarmen(new Set()), [])

  const actief = lopend.some((l) => l.timer.schermAan && positie(l, nu).fase !== 'klaar')
  useSchermAan(actief)

  const toon = useCallback((tekst: string, ms = 3000) => setMelding({ tekst, totMs: Date.now() + ms }), [])

  // Backup (F18): de automatische backup draait bij het openen van de app.
  const backup = backupConfig(timers, instellingen)
  const autoBackup = useAutoBackup(backup, (m) => toon(m.text, 6000))

  // Spraak (F3, F23).
  const kanSpraak = spraakMogelijk() && instellingen.spraak
  const spraak = useSpraak(
    'Timer',
    (alternatieven) => {
      const r = begrijpBeste(alternatieven)
      if (!r) {
        toon(`Ik verstond "${alternatieven[0] ?? ''}", maar geen duur. Zeg bijvoorbeeld: pasta 8 minuten.`, 6000)
        return
      }
      const { uitkomst, tekst } = r
      const stappen = uitkomst.stappen.map((x) => ({ id: nieuwId(), naam: x.naam, duurMs: x.duurMs }))
      if (uitkomst.soort === 'start') {
        const tijd = formatTijd(stappen[0].duurMs)
        const def: TimerDef = {
          id: nieuwId(),
          naam: `${uitkomst.naam} ${tijd}`,
          stappen,
          herhalen: 1,
          schermAan: instellingen.schermAanStandaard,
        }
        const n = Date.now()
        laatst.current = n
        setNu(n)
        setLopend((ls) => [...ls, start(def, n)])
        toon(`${uitkomst.naam} van ${tijd} gestart`)
      } else {
        setMelding(null)
        setScherm({
          soort: 'bewerk',
          nieuw: true,
          verstaan: tekst,
          timer: {
            id: nieuwId(),
            naam: uitkomst.naam,
            stappen,
            herhalen: uitkomst.herhalen,
            schermAan: instellingen.schermAanStandaard,
            aftellen: false,
          },
        })
      }
    },
    (fout) => toon(fout, 5000),
  )

  function wijzigLopend(id: string, f: (l: Lopend, nu: number) => Lopend) {
    const t = Date.now()
    setNu(t)
    setLopend((ls) => ls.map((l) => (l.id === id ? f(l, t) : l)))
  }

  function stop(id: string) {
    setLopend((ls) => ls.filter((l) => l.id !== id))
    if (scherm.soort === 'lopend' && scherm.id === id) setScherm({ soort: 'hoofd' })
  }

  function startTimer(t: TimerDef) {
    const n = Date.now()
    const l = start({ ...t, aftellen: false }, n, { timerId: t.id })
    laatst.current = n
    setNu(n)
    setLopend((ls) => [...ls, l])
    setScherm({ soort: 'lopend', id: l.id })
  }

  function weggooien(id: string) {
    const index = timers.findIndex((t) => t.id === id)
    if (index < 0) return
    setWeggegooid({ timer: timers[index], index, totMs: Date.now() + ONGEDAAN_MS })
    setTimers((ts) => ts.filter((t) => t.id !== id))
  }

  function ongedaan() {
    if (!weggegooid) return
    const { timer, index } = weggegooid
    setTimers((ts) => [...ts.slice(0, index), timer, ...ts.slice(index)])
    setWeggegooid(null)
  }

  function verplaats(van: number, naar: number) {
    setTimers((ts) => {
      const kopie = [...ts]
      const [x] = kopie.splice(van, 1)
      kopie.splice(naar, 0, x)
      return kopie
    })
  }

  function nieuweTimer() {
    setScherm({
      soort: 'bewerk',
      nieuw: true,
      timer: {
        id: nieuwId(),
        naam: '',
        stappen: [{ id: nieuwId(), naam: '', duurMs: 0 }],
        herhalen: 1,
        schermAan: instellingen.schermAanStandaard,
        aftellen: false,
      },
    })
  }

  let inhoud: React.ReactNode
  const huidig = scherm.soort === 'lopend' ? lopend.find((l) => l.id === scherm.id) : undefined
  if (scherm.soort === 'lopend' && huidig) {
    inhoud = (
      <LopendScherm
        key={huidig.id}
        l={huidig}
        nu={nu}
        onTerug={() => setScherm({ soort: 'hoofd' })}
        onPauzeWissel={() => wijzigLopend(huidig.id, (l, n) => (isGepauzeerd(l) ? hervat(l, n) : pauzeer(l, n)))}
        onStop={() => stop(huidig.id)}
        onVerleng={(ms) => wijzigLopend(huidig.id, (l, t) => verleng(l, t, ms))}
        onVorige={() => wijzigLopend(huidig.id, vorigeStap)}
        onVolgende={() => wijzigLopend(huidig.id, volgendeStap)}
        onAlarmStop={() => {
          wijzigLopend(huidig.id, markeerKlaar)
          setScherm({ soort: 'hoofd' })
        }}
        onOpnieuw={() => wijzigLopend(huidig.id, opnieuw)}
      />
    )
  } else if (scherm.soort === 'instellingen') {
    inhoud = (
      <Instellingen
        instellingen={instellingen}
        spraakMogelijk={spraakMogelijk()}
        onWijzig={setInstellingen}
        backup={{
          c: backup,
          auto: autoBackup,
          lees: (tekst) => {
            const b = leesBackup(tekst)
            return {
              gemaakt: b.gemaakt,
              inhoud: inhoudTekst(b.timers),
              zetTerug: () => {
                setTimers(b.timers)
                setInstellingen(b.instellingen)
              },
            }
          },
        }}
        onTerug={() => setScherm({ soort: 'hoofd' })}
      />
    )
  } else if (scherm.soort === 'info') {
    inhoud = <Informatie onTerug={() => setScherm({ soort: 'hoofd' })} />
  } else if (scherm.soort === 'bewerk') {
    const { timer, nieuw, verstaan } = scherm
    inhoud = (
      <TimerBewerken
        timer={timer}
        nieuw={nieuw}
        verstaan={verstaan}
        spraak={kanSpraak}
        timers={timers}
        onAnnuleer={() => setScherm({ soort: 'hoofd' })}
        onBewaar={(t) => {
          setTimers((ts) => (nieuw ? [...ts, t] : ts.map((x) => (x.id === t.id ? t : x))))
          setScherm({ soort: 'hoofd' })
        }}
      />
    )
  } else {
    inhoud = (
      <Hoofdscherm
        timers={timers}
        lopend={lopend}
        nu={nu}
        onStart={startTimer}
        onOpenLopend={(id) => setScherm({ soort: 'lopend', id })}
        onPauzeWissel={(id) => wijzigLopend(id, (l, n) => (isGepauzeerd(l) ? hervat(l, n) : pauzeer(l, n)))}
        onStop={stop}
        onOpnieuw={(id) => wijzigLopend(id, opnieuw)}
        onNieuw={nieuweTimer}
        onBewerk={(id) => {
          const t = timers.find((x) => x.id === id)
          if (t) setScherm({ soort: 'bewerk', timer: t, nieuw: false })
        }}
        onWeggooi={weggooien}
        onAlarmStop={(id) => wijzigLopend(id, markeerKlaar)}
        onVerplaats={verplaats}
        spraak={kanSpraak}
        luistert={spraak.listening}
        onSpraak={() => (spraak.listening ? spraak.stop() : spraak.start())}
        onInfo={() => setScherm({ soort: 'info' })}
        onder={<InstallatieVraag app="Timer" vraag={installatieVraag} />}
        onInstellingen={() => setScherm({ soort: 'instellingen' })}
      />
    )
  }

  return (
    <>
      {inhoud}
      {weggegooid && scherm.soort === 'hoofd' && (
        <div className="melding onder" role="status">
          <span>Timer {weggegooid.timer.naam} weggegooid</span>
          <button type="button" onClick={ongedaan}>
            Ongedaan maken ({Math.max(1, Math.ceil((weggegooid.totMs - nu) / 1000))})
          </button>
        </div>
      )}
      {spraak.listening && (
        <div className="melding onder" role="status">
          <span>Luisteren… Zeg bijvoorbeeld: pasta 8 minuten, of start timer van 6 minuten</span>
        </div>
      )}
      {melding && !weggegooid && !spraak.listening && (
        <div className="melding onder" role="alert">
          <span>{melding.tekst}</span>
        </div>
      )}
      <NewVersion />
    </>
  )
}
