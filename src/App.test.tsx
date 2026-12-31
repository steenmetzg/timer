import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { LAATSTE_VERSIE_KEY } from './NewVersion'
import { KEY_PREFIX } from './storageKey'
import { maakBackup, leesBackup } from './backup'
import { INSTELLINGEN_KEY, STANDAARD_INSTELLINGEN } from './timers'

describe('Timer skelet', () => {
  it('toont de titel Timer met informatie en instellingen', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Timer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Informatie' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Instellingen' })).toBeInTheDocument()
  })

  it('geen versiemelding bij een eerste installatie (F19)', () => {
    render(<App />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(localStorage.getItem(LAATSTE_VERSIE_KEY)).toBe(__APP_VERSION__)
  })

  it('alle sleutels beginnen met timer- (AC13)', () => {
    expect(KEY_PREFIX).toBe('timer-')
    render(<App />)
    for (let i = 0; i < localStorage.length; i++) expect(localStorage.key(i)).toMatch(/^timer-/)
  })
})

describe('Timer hoofdscherm en bewerken', () => {
  it('begint met de voorbeeldtimers (AC1)', () => {
    render(<App />)
    const mijn = screen.getByRole('region', { name: 'Mijn timers' })
    expect(within(mijn).getByText('Eitje zacht')).toBeInTheDocument()
    expect(within(mijn).getByText('Interval 30/30')).toBeInTheDocument()
    expect(within(mijn).getByText('8 × (0:30 + 0:30)')).toBeInTheDocument()
  })

  it('maakt een timer Pasta van 8:00 en weigert een tweede pasta (AC3)', async () => {
    const user = userEvent.setup()
    render(<App />)
    const maak = async (naam: string) => {
      await user.click(screen.getByRole('button', { name: 'Nieuwe timer' }))
      await user.type(screen.getByRole('textbox', { name: 'Naam' }), naam)
      await user.type(screen.getByRole('textbox', { name: 'Tijd' }), '800')
      await user.click(screen.getByRole('button', { name: 'Bewaren' }))
    }
    await maak('Pasta')
    const mijn = screen.getByRole('region', { name: 'Mijn timers' })
    expect(within(mijn).getByText('Pasta')).toBeInTheDocument()
    expect(within(mijn).getByText('8 minuten')).toBeInTheDocument()
    await maak('pasta')
    expect(screen.getByText('Er is al een timer Pasta')).toBeInTheDocument()
  })

  it('tijd typen van rechts; Timer met stappen maakt Stap 1 en bewaart de stappen bij uitvinken (§6.3)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Nieuwe timer' }))
    await user.type(screen.getByRole('textbox', { name: 'Naam' }), 'Stoofvlees')
    const tijd = screen.getByRole('textbox', { name: 'Tijd' })
    await user.type(tijd, '6')
    expect(tijd).toHaveValue('0:06')
    await user.type(tijd, '00')
    expect(tijd).toHaveValue('6:00')
    await user.type(tijd, '{Backspace}')
    expect(tijd).toHaveValue('0:60')
    await user.type(tijd, '000')
    expect(tijd).toHaveValue('6:00:00')
    await user.click(screen.getByRole('checkbox', { name: 'Timer met stappen' }))
    expect(screen.queryByRole('textbox', { name: 'Tijd' })).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Naam stap 1' })).toHaveValue('Stap 1')
    expect(screen.getByRole('textbox', { name: 'Tijd stap 1' })).toHaveValue('6:00:00')
    await user.click(screen.getByRole('button', { name: 'Stap toevoegen' }))
    await user.type(screen.getByRole('textbox', { name: 'Tijd stap 2' }), '3000')
    expect(screen.getByText('6:30:00')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Timer met stappen' }))
    expect(screen.getByRole('textbox', { name: 'Tijd' })).toHaveValue('6:30:00')
    await user.click(screen.getByRole('checkbox', { name: 'Timer met stappen' }))
    expect(screen.getByRole('textbox', { name: 'Naam stap 2' })).toHaveValue('Stap 2')
    await user.click(screen.getByRole('checkbox', { name: 'Timer met stappen' }))
    await user.click(screen.getByRole('button', { name: 'Bewaren' }))
    const mijn = screen.getByRole('region', { name: 'Mijn timers' })
    expect(within(mijn).getByText('6 uur, 30 minuten')).toBeInTheDocument()
    await user.click(within(mijn).getByRole('button', { name: 'Stoofvlees bewerken' }))
    await user.click(screen.getByRole('checkbox', { name: 'Timer met stappen' }))
    expect(screen.getByRole('textbox', { name: 'Tijd stap 2' })).toHaveValue('30:00')
  })

  it('geen favorieten; tikken op de regel start, het potlood bewerkt (SPEC 0.20, 0.22)', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('region', { name: 'Favorieten' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Favoriet' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Eitje zacht bewerken' }))
    expect(screen.getByRole('textbox', { name: 'Naam' })).toHaveValue('Eitje zacht')
    await user.click(screen.getByRole('button', { name: 'Annuleren' }))
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    expect(screen.getByText('6:00', { selector: '.groot-tijd' })).toBeInTheDocument()
  })

  it('weggooien met het prullenbakje in Mijn timers kan ongedaan worden gemaakt (AC11)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht bewerken' }))
    expect(screen.queryByRole('button', { name: /weggooien/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Annuleren' }))
    await user.click(screen.getByRole('button', { name: 'Eitje zacht weggooien' }))
    expect(screen.getByText('Timer Eitje zacht weggegooid')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eitje zacht starten' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Ongedaan maken/ }))
    const mijn = screen.getByRole('region', { name: 'Mijn timers' })
    expect(within(mijn).getAllByRole('button', { name: /starten/ })[0]).toHaveAccessibleName('Eitje zacht starten')
  })
})

describe('Spraak (F3, F23)', () => {
  let zin = ''
  beforeEach(() => {
    class NepHerkenning {
      lang = ''
      interimResults = false
      maxAlternatives = 1
      continuous = false
      onresult: ((e: { results: { transcript: string }[][] }) => void) | null = null
      onerror = null
      onend: (() => void) | null = null
      start() {
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: zin }]] })
          this.onend?.()
        }, 0)
      }
      abort() {
        this.onend?.()
      }
    }
    ;(window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition = NepHerkenning
  })
  afterEach(() => {
    delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
  })

  it('de microfoon bij Stap toevoegen voegt "Rust 30 seconden" toe als stap (§6.3)', async () => {
    zin = 'rust 30 seconden'
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Nieuwe timer' }))
    await user.click(screen.getByRole('checkbox', { name: 'Timer met stappen' }))
    await user.click(screen.getByRole('button', { name: 'Stap inspreken' }))
    expect(await screen.findByRole('textbox', { name: 'Naam stap 2' })).toHaveValue('Rust')
    expect(screen.getByRole('textbox', { name: 'Tijd stap 2' })).toHaveValue('0:30')
  })

  it('"pasta 8 minuten" vult Timer bewerken in (AC16)', async () => {
    zin = 'pasta 8 minuten'
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Timer inspreken' }))
    expect(await screen.findByRole('textbox', { name: 'Naam' })).toHaveValue('Pasta')
    expect(screen.getByRole('textbox', { name: 'Tijd' })).toHaveValue('8:00')
    expect(screen.getByText(/Verstaan: "pasta 8 minuten"/)).toBeInTheDocument()
  })

  it('"start timer van 6 minuten" start meteen Timer 6:00, niet in Mijn timers (AC17)', async () => {
    zin = 'start timer van 6 minuten'
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Timer inspreken' }))
    const nu = await screen.findByRole('region', { name: 'Nu bezig' })
    expect(within(nu).getByText('Timer 6:00')).toBeInTheDocument()
    expect(screen.getByText('Timer van 6:00 gestart')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Mijn timers' })).queryByText('Timer 6:00'),
    ).not.toBeInTheDocument()
  })
})

describe('Instellingen en informatie', () => {
  it('bewaart instellingen (F17)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Instellingen' }))
    await user.click(screen.getByRole('switch', { name: 'Trillen' }))
    await user.click(screen.getByRole('radio', { name: 'Belletje' }))
    const opgeslagen = JSON.parse(localStorage.getItem(INSTELLINGEN_KEY) ?? '{}')
    expect(opgeslagen).toMatchObject({ trillen: false, alarmGeluid: 'bel' })
    await user.click(screen.getByRole('button', { name: 'Terug' }))
    expect(screen.getByRole('region', { name: 'Mijn timers' })).toBeInTheDocument()
  })

  it('backup inlezen zet de timers en instellingen terug (AC12)', async () => {
    const timers = [{ id: 'p', naam: 'Pasta', stappen: [{ id: 's', naam: '', duurMs: 480_000 }], herhalen: 1 }]
    const tekst = maakBackup(timers, { ...STANDAARD_INSTELLINGEN, trillen: false }, new Date(2026, 11, 1))
    expect(leesBackup(tekst).timers).toEqual(timers)
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Instellingen' }))
    fireEvent.change(screen.getByLabelText('Backupbestand'), { target: { files: [new File([tekst], 'b.json')] } })
    await user.click(await screen.findByRole('button', { name: 'Inlezen' }))
    expect(screen.getByRole('switch', { name: 'Trillen' })).not.toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Terug' }))
    const mijn = screen.getByRole('region', { name: 'Mijn timers' })
    expect(within(mijn).getByText('Pasta')).toBeInTheDocument()
    expect(within(mijn).queryByText('Eitje zacht')).not.toBeInTheDocument()
  })

  it('informatie toont de versie (F20)', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Informatie' }))
    expect(screen.getByText(new RegExp(`Versie ${__APP_VERSION__.replace(/\./g, '\\.')}`))).toBeInTheDocument()
    expect(screen.getByText('App vastzetten')).toBeInTheDocument()
  })
})

describe('Lopende timers', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 12, 12, 0, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('+ 1 ronde alleen bij een vast aantal rondes, ook na afloop (AC23)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    expect(screen.getByRole('button', { name: '10 seconden erbij' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 ronde erbij' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Stoppen' }))
    await user.click(screen.getByRole('button', { name: 'Interval 30/30 starten' }))
    expect(screen.getByText('Ronde 1 van 8')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '1 ronde erbij' }))
    expect(screen.getByText('Ronde 1 van 9')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(9 * 60_000 + 1000)
    })
    expect(screen.getByText('Interval 30/30 is klaar')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '1 ronde erbij' }))
    expect(screen.getByText('Ronde 10 van 10')).toBeInTheDocument()
  })

  it('tijd en rondes eraf; grijs als het niet kan, weg na afloop (AC25)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Interval 30/30 starten' }))
    await user.click(screen.getByRole('button', { name: '10 seconden eraf' }))
    expect(screen.getByText(/^0:(19|20)$/, { selector: '.groot-tijd' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '30 seconden eraf' })).toBeDisabled()
    for (let i = 0; i < 7; i++) await user.click(screen.getByRole('button', { name: '1 ronde eraf' }))
    expect(screen.getByText('Ronde 1 van 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '1 ronde eraf' })).toBeDisabled()
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(screen.getByText('Interval 30/30 is klaar')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /eraf/ })).toBeNull()
  })

  it('start Eitje zacht op 6:00, + 30 sec, en twee timers tegelijk (AC2, AC9)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    expect(screen.getByText('6:00', { selector: '.groot-tijd' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '30 seconden erbij' }))
    expect(screen.getByText(/^6:(29|30)$/, { selector: '.groot-tijd' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Terug' }))
    await user.click(screen.getByRole('button', { name: 'Interval 30/30 starten' }))
    await user.click(screen.getByRole('button', { name: 'Terug' }))
    const nu = screen.getByRole('region', { name: 'Nu bezig' })
    expect(within(nu).getByText('Eitje zacht')).toBeInTheDocument()
    expect(within(nu).getByText('Interval 30/30')).toBeInTheDocument()
  })

  it('spraakbegeleiding noemt het begin van elke ronde: "Kort … ronde 2 van 3 begonnen" (F10)', async () => {
    const gezegd: string[] = []
    vi.stubGlobal('SpeechSynthesisUtterance', function (this: { text: string }, tekst: string) {
      this.text = tekst
    })
    vi.stubGlobal('speechSynthesis', {
      speaking: false,
      pending: false,
      getVoices: () => [],
      cancel: () => {},
      speak: (u: { text: string }) => gezegd.push(u.text),
    })
    localStorage.setItem(
      'timer-data',
      JSON.stringify([
        { id: 'k', naam: 'Kort', stappen: [{ id: 'a', naam: '', duurMs: 10_000 }], herhalen: 3, spraakAftellen: true },
      ]),
    )
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Kort starten' }))
    await act(() => vi.advanceTimersByTime(1_500))
    expect(gezegd).toContain('ronde 1 van 3 begonnen')
    await act(() => vi.advanceTimersByTime(10_000))
    expect(gezegd.filter((t) => t === 'Kort').length).toBe(2)
    expect(gezegd).toContain('ronde 2 van 3 begonnen')
    expect(gezegd).toContain('1')
    vi.unstubAllGlobals()
  })

  it('tip over het slotje tot je het slotje gebruikt of Begrepen tikt (O2)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    expect(screen.getByText(/Zet het scherm niet uit/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Vergrendelen' }))
    expect(screen.queryByText(/Zet het scherm niet uit/)).not.toBeInTheDocument()
    expect(localStorage.getItem(`${KEY_PREFIX}slot-tip-gezien`)).toBe('1')
  })

  it('na verversen lopen de timers door (AC10)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    unmount()
    vi.setSystemTime(new Date(2026, 11, 12, 12, 2, 0))
    render(<App />)
    const nu = screen.getByRole('region', { name: 'Nu bezig' })
    expect(within(nu).getByText(/^(4:00|3:59)$/)).toBeInTheDocument()
  })

  it('alarm stoppen laat de timer als klaar staan; opnieuw begint weer op 6:00 (AC15)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    await act(async () => {
      vi.advanceTimersByTime(361_000)
    })
    expect(screen.getByText('Eitje zacht is klaar')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Stoppen' }))
    const nu = screen.getByRole('region', { name: 'Nu bezig' })
    expect(within(nu).getByText('klaar')).toBeInTheDocument()
    await user.click(within(nu).getByRole('button', { name: 'Opnieuw' }))
    expect(within(nu).getByText('6:00')).toBeInTheDocument()
    await user.click(within(nu).getByRole('button', { name: 'Stoppen' }))
    expect(screen.queryByRole('region', { name: 'Nu bezig' })).not.toBeInTheDocument()
  })

  it('na afloop loopt de tijd door tot je stopt, ook na de minuut alarm (F11, SPEC 0.23)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    await act(async () => {
      vi.advanceTimersByTime(360_000 + 90_000)
    })
    expect(screen.getByText('Eitje zacht is klaar')).toBeInTheDocument()
    expect(screen.getByText('1:30')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Terug' }))
    const nu = screen.getByRole('region', { name: 'Nu bezig' })
    expect(within(nu).getByText('afgelopen')).toBeInTheDocument()
    await user.click(within(nu).getByRole('button', { name: 'Stoppen' }))
    expect(within(nu).getByText('klaar')).toBeInTheDocument()
    expect(within(nu).getByText('0:00')).toBeInTheDocument()
  })

  it('vergrendelen: 2 seconden vasthouden ontgrendelt, het alarm ontgrendelt vanzelf (AC18)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Eitje zacht starten' }))
    await user.click(screen.getByRole('button', { name: 'Vergrendelen' }))
    const laag = screen.getByRole('dialog', { name: 'Vergrendeld' })
    fireEvent.pointerDown(laag, { clientX: 100, clientY: 100 })
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    fireEvent.pointerUp(laag)
    expect(screen.getByRole('dialog', { name: 'Vergrendeld' })).toBeInTheDocument()
    fireEvent.pointerDown(laag, { clientX: 100, clientY: 100 })
    await act(async () => {
      vi.advanceTimersByTime(2100)
    })
    expect(screen.queryByRole('dialog', { name: 'Vergrendeld' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Vergrendelen' }))
    await act(async () => {
      vi.advanceTimersByTime(361_000)
    })
    expect(screen.getByText('Eitje zacht is klaar')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Vergrendeld' })).not.toBeInTheDocument()
  })
})
