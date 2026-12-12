import { sleutelVoorvoegsel } from 'pwa-basis'

// Alle opslag van de app begint met "timer-", omdat Lijstjes en WoonWerk dezelfde opslag van de browser delen
// (AC13). De testversie op /timer/test/ (gebouwd met VITE_TEST=1) gebruikt "timer-test-".
export const IS_TEST = import.meta.env.VITE_TEST === '1'
export const KEY_PREFIX = sleutelVoorvoegsel('timer', IS_TEST)
