import type { ReleaseTeksten } from 'pwa-basis'

/**
 * Teksten bij de melding "Nieuwe versie geïnstalleerd" (F19): een tekst per release (x.y) en eventueel een
 * extra tekst per versie (x.y.z). Greco bepaalt de teksten.
 */
export const RELEASE_TEKSTEN: ReleaseTeksten = {
  releases: {
    '1.0':
      'Timer is klaar voor gebruik: timers met stappen en herhalen, spraakbegeleiding, inspreken met de microfoon, vergrendelen met het slotje en backup.',
  },
  versies: {},
}
