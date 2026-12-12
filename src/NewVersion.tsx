import { useState } from 'react'
import { nieuweVersieMeldingen, versieGezien } from 'pwa-basis'
import { RELEASE_TEKSTEN } from './releaseTekst'
import { KEY_PREFIX } from './storageKey'

export const LAATSTE_VERSIE_KEY = `${KEY_PREFIX}laatst-geopende-versie`

/** Melding na het bijwerken van de app (F19). */
export default function NewVersion() {
  const [meldingen] = useState(() => {
    const m = nieuweVersieMeldingen({ huidig: __APP_VERSION__, sleutel: LAATSTE_VERSIE_KEY, teksten: RELEASE_TEKSTEN })
    versieGezien(LAATSTE_VERSIE_KEY, __APP_VERSION__)
    return m
  })
  const [open, setOpen] = useState(meldingen.length > 0)
  if (!open) return null
  return (
    <div className="melding" role="status">
      <strong>Nieuwe versie geïnstalleerd (v{__APP_VERSION__})</strong>
      {meldingen.map((m) => (
        <div key={m.release}>
          {meldingen.length > 1 && <h3>Nieuw in {m.release}</h3>}
          {m.tekst && <p>{m.tekst}</p>}
          {m.extra && <p>{m.extra}</p>}
        </div>
      ))}
      <button type="button" onClick={() => setOpen(false)}>
        Sluiten
      </button>
    </div>
  )
}
