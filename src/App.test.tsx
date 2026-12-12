import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { LAATSTE_VERSIE_KEY } from './NewVersion'
import { KEY_PREFIX } from './storageKey'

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
