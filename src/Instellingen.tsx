import { ArrowLeft, Mic, Volume2 } from 'lucide-react'
import { type AutoBackup, type BackupConfig, BackupInstellingen, type GelezenBackup } from 'pwa-basis'
import { useState } from 'react'
import { ALARM_GELUIDEN, type AlarmGeluid, alarm, ontgrendelGeluid } from './geluid'
import type { Instellingen as InstellingenT } from './timers'

interface Props {
  instellingen: InstellingenT
  spraakMogelijk: boolean
  onWijzig: (i: InstellingenT) => void
  backup: { c: BackupConfig; auto: AutoBackup; lees: (tekst: string) => GelezenBackup }
  onTerug: () => void
}

function Schuif({ label, aan, onWijzig }: { label: string; aan: boolean; onWijzig: (aan: boolean) => void }) {
  return (
    <label className="schuif">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={aan} onChange={(e) => onWijzig(e.target.checked)} />
    </label>
  )
}

/** Instellingen en backup (F17, F18, §6.5). */
export default function Instellingen({ instellingen: i, spraakMogelijk, onWijzig, backup, onTerug }: Props) {
  const [meldingFout, setMeldingFout] = useState<string | null>(null)
  const zet = (deel: Partial<InstellingenT>) => onWijzig({ ...i, ...deel })
  const speel = (geluid: AlarmGeluid = i.alarmGeluid, volume = i.volume) => {
    ontgrendelGeluid()
    alarm(volume, false, geluid)
  }

  async function meldingenWissel(aan: boolean) {
    setMeldingFout(null)
    if (!aan) return zet({ meldingen: false })
    if (!('Notification' in window)) return setMeldingFout('Deze telefoon of browser kan geen meldingen tonen.')
    const toestemming = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (toestemming === 'granted') zet({ meldingen: true })
    else setMeldingFout('Je hebt geen toestemming gegeven. Dat kun je veranderen in de instellingen van je telefoon.')
  }

  return (
    <div className="app">
      <header className="titelbalk">
        <button type="button" className="icoonknop" aria-label="Terug" onClick={onTerug}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="titel-midden">Instellingen en backup</h1>
        <span className="icoonknop-plek" />
      </header>

      <section className="blok" aria-label="Geluid">
        <h2>Geluid</h2>
        <div className="vlak schuifjes">
          <div className="instelling">
            <span>Alarm</span>
            <div className="keuze klein" role="radiogroup" aria-label="Alarmgeluid">
              {ALARM_GELUIDEN.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="radio"
                  aria-checked={i.alarmGeluid === g.id}
                  onClick={() => {
                    zet({ alarmGeluid: g.id })
                    speel(g.id)
                  }}
                >
                  {g.naam}
                </button>
              ))}
            </div>
          </div>
          <div className="instelling">
            <span>Volume {Math.round(i.volume * 100)}%</span>
            <div className="volume">
              <input
                type="range"
                aria-label="Volume"
                min={10}
                max={100}
                step={10}
                value={Math.round(i.volume * 100)}
                onChange={(e) => zet({ volume: Number(e.target.value) / 100 })}
              />
              <button type="button" className="klein-knop start" aria-label="Beluisteren" onClick={() => speel()}>
                <Volume2 size={20} />
              </button>
            </div>
          </div>
          <Schuif label="Trillen" aan={i.trillen} onWijzig={(trillen) => zet({ trillen })} />
        </div>
        <p className="uitleg">Het volume is een deel van het mediavolume van je telefoon.</p>
      </section>

      <section className="blok" aria-label="Timers">
        <h2>Timers</h2>
        <div className="vlak schuifjes">
          <Schuif
            label="Scherm aan houden bij nieuwe timers"
            aan={i.schermAanStandaard}
            onWijzig={(schermAanStandaard) => zet({ schermAanStandaard })}
          />
          <Schuif
            label="Melding als een timer afloopt"
            aan={i.meldingen}
            onWijzig={(aan) => void meldingenWissel(aan)}
          />
        </div>
        {meldingFout && <p className="fout">{meldingFout}</p>}
      </section>

      {spraakMogelijk && (
        <section className="blok" aria-label="Spraak">
          <h2>Spraak</h2>
          <p className="uitleg boven">
            Met de microfoonknop spreek je een timer of een stap in. Werkt alleen met internet.
          </p>
          <div className="modes single" role="group" aria-label="Spraak">
            <button
              type="button"
              className={i.spraak ? 'mode selected' : 'mode'}
              aria-pressed={i.spraak}
              onClick={() => zet({ spraak: !i.spraak })}
            >
              <Mic size={20} strokeWidth={1.75} aria-hidden />
              <span>Microfoon</span>
            </button>
          </div>
        </section>
      )}

      <section className="blok" aria-label="Backup">
        <h2>Backup</h2>
        <div className="vlak">
          <BackupInstellingen
            c={backup.c}
            auto={backup.auto}
            lees={backup.lees}
            vervangt="al je timers en instellingen"
          />
        </div>
      </section>
    </div>
  )
}
