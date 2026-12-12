import { Info, Settings, Timer as TimerIcon } from 'lucide-react'
import NewVersion from './NewVersion'
import { IS_TEST } from './storageKey'

/** Het hoofdscherm (§6.2). Nog in aanbouw: dit is het skelet van stap 2. */
export default function App() {
  return (
    <div className="app">
      <header className="titelbalk">
        <h1>Timer</h1>
        <div className="titelbalk-knoppen">
          <button type="button" className="icoonknop" aria-label="Informatie">
            <Info size={20} />
          </button>
          <button type="button" className="icoonknop" aria-label="Instellingen">
            <Settings size={20} />
          </button>
        </div>
      </header>
      <section className="blok">
        <h2>
          <TimerIcon size={15} aria-hidden="true" /> In aanbouw
        </h2>
        <p className="vlak">
          Hier komen straks je timers. Versie {__APP_VERSION__}
          {IS_TEST ? ' (testversie)' : ''}.
        </p>
      </section>
      <NewVersion />
    </div>
  )
}
