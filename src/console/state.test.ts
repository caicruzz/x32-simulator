import { describe, expect, it } from 'vitest'
import { x32Compact } from './profile'
import { createConsoleState, liveChannels, reachesMain, selectedChannel } from './state'

const sources = [
  { name: 'Vocal', color: '#2f7bff', stem: 'vocal', gain: 43 },
  { name: 'Guitar', color: '#f2a33a', stem: 'guitar' },
]

describe('createConsoleState', () => {
  it('fills a whole layer, with empty channels after the sources', () => {
    const s = createConsoleState(x32Compact, sources)
    expect(s.channels).toHaveLength(8)
    expect(liveChannels(s).map(c => c.name)).toEqual(['Vocal', 'Guitar'])
    expect(s.channels[0]!.gain).toBe(43)
    expect(s.channels[1]!.gain).toBe(x32Compact.gain.defaultValue)
    expect(s.channels[2]).toMatchObject({ name: 'Ch03', stem: undefined })
  })
  it('starts silent by default and accepts overrides', () => {
    expect(createConsoleState(x32Compact, sources).channels[0]!.fader).toBe(-90)
    const s = createConsoleState(x32Compact, sources, { fader: 0, mainLR: false, mainFader: -10 })
    expect(s.channels[0]).toMatchObject({ fader: 0, mainLR: false })
    expect(s.main.fader).toBe(-10)
  })
})

describe('reachesMain', () => {
  const open = () => createConsoleState(x32Compact, sources, { fader: 0, mainLR: true, mainFader: 0 })
  it('is true only when every link is open', () => {
    expect(reachesMain(open(), x32Compact, 0)).toBe(true)
    const cases: ((s: ReturnType<typeof open>) => void)[] = [
      s => { s.channels[0]!.fader = -90 },
      s => { s.channels[0]!.mainLR = false },
      s => { s.channels[0]!.mute = true },
      s => { s.main.fader = -90 },
      s => { s.main.mute = true },
    ]
    for (const breakIt of cases) { const s = open(); breakIt(s); expect(reachesMain(s, x32Compact, 0)).toBe(false) }
  })
  it('is false for empty channels', () => {
    expect(reachesMain(open(), x32Compact, 5)).toBe(false)
  })
})

describe('selectedChannel', () => {
  it('returns the selected channel, or nothing for main', () => {
    const s = createConsoleState(x32Compact, sources)
    expect(selectedChannel(s)?.name).toBe('Vocal')
    s.selected = 'main'
    expect(selectedChannel(s)).toBeUndefined()
  })
})
