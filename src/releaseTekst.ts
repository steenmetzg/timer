import type { ReleaseTeksten } from 'pwa-basis'

/**
 * Teksten bij de melding "Nieuwe versie geïnstalleerd" (F19): een tekst per release (x.y) en eventueel een
 * extra tekst per versie (x.y.z). Greco bepaalt de teksten.
 */
export const RELEASE_TEKSTEN: ReleaseTeksten = {
  releases: {
    '1.1':
      'Pas een lopende timer aan: 10 of 30 seconden erbij of eraf, en bij een timer met rondes een ronde erbij of eraf. Het alarm klinkt bij een timer met rondes nog maar 10 seconden.',
    '1.0':
      'Timer is klaar voor gebruik: timers met stappen en herhalen, spraakbegeleiding, inspreken met de microfoon, vergrendelen met het slotje en backup.',
  },
  versies: {},
}
