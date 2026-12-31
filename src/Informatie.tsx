import { ArrowLeft } from 'lucide-react'
import { spraakMogelijk } from 'pwa-basis'
import { IS_TEST } from './storageKey'

/** Informatie (F20). Tekst door Greco te redigeren. */
export default function Informatie({ onTerug }: { onTerug: () => void }) {
  return (
    <div className="app">
      <header className="titelbalk">
        <button type="button" className="icoonknop" aria-label="Terug" onClick={onTerug}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="titel-midden">Over Timer</h1>
        <span className="icoonknop-plek" />
      </header>

      <section className="blok info">
        <h2>Wat doet Timer?</h2>
        <div className="vlak">
          <p>
            Timer is een kookwekker en intervaltimer in één. Een timer heeft één of meer stappen, elk met een eigen
            duur, en kan een aantal keer of doorlopend herhalen. Zo maak je "Pasta 8:00" of "8 × (0:30 Werk + 0:30
            Rust)". Je bewaart je timers in Mijn timers en start ze met één tik op de naam. Meerdere timers kunnen
            tegelijk lopen.
          </p>
          <p>
            Een timer maak je met een naam en een tijd; je typt alleen cijfers, 6-0-0 wordt 6:00. Zet je "Timer met
            stappen" aan, dan geef je elke stap een eigen naam en tijd.
          </p>
          <p>
            In de laatste 5 seconden van een stap hoor je tikjes, of met Spraakbegeleiding "5, 4, 3, 2, 1" en bij een
            timer die vaker loopt aan het begin van elke ronde bijvoorbeeld "Interval … ronde 2 van 8 begonnen". Aan het
            einde van een stap hoor je een kort signaal en begint meteen de volgende. Aan het einde van de timer gaat
            het alarm, tot je stopt of hoogstens 1 minuut (10 seconden bij een timer met rondes); de tijd loopt door, zodat je ziet hoe lang hij al klaar is.
            Daarna start je hem met één tik opnieuw.
          </p>
        </div>
      </section>

      {spraakMogelijk() && (
        <section className="blok info">
          <h2>Inspreken</h2>
          <div className="vlak">
            <p>
              Tik op de microfoon bij Nieuwe timer en zeg bijvoorbeeld "pasta 8 minuten" of "interval 8 keer 30 seconden
              werk 30 seconden rust". Timer vult de timer in; jij controleert en bewaart hem. Begin je met "start",
              "zet" of "begin", zoals "start timer van 6 minuten", dan start de timer meteen, zonder hem te bewaren.
              Inspreken werkt alleen met internet.
            </p>
          </div>
        </section>
      )}

      <section className="blok info">
        <h2>Tip: telefoon in je zak</h2>
        <div className="vlak">
          <p>
            Met het slotje bij een lopende timer vergrendel je de app: het scherm blijft aan maar reageert niet op
            aanraken. Houd 2 seconden vast om te ontgrendelen. De knoppen en vegen van de telefoon zelf kan de app niet
            tegenhouden. Wil je dat ook, zet dan op Android <strong>App vastzetten</strong> aan (Instellingen,
            Beveiliging, App vastzetten) en zet Timer vast via het overzicht van je apps.
          </p>
        </div>
      </section>

      <section className="blok info">
        <h2>Privacy</h2>
        <div className="vlak">
          <p>
            Je timers en instellingen staan alleen op je telefoon. Timer telt anoniem hoe vaak de app wordt
            geïnstalleerd en geopend; wat je in je timers zet, wordt nooit verstuurd.
          </p>
        </div>
      </section>

      <p className="uitleg versie">
        Versie {__APP_VERSION__}
        {IS_TEST ? ' (testversie)' : ''}
      </p>
    </div>
  )
}
