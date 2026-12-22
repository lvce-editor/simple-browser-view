import { beforeEach, expect, jest, test } from '@jest/globals'

beforeEach(() => {
  jest.resetAllMocks()
})

jest.unstable_mockModule('../src/parts/BrowserStorage/BrowserStorage.ts', () => ({
  getKeyValue: jest.fn(),
  getLocalJson: jest.fn(),
  setKeyValue: jest.fn(),
  setLocalJson: jest.fn(),
}))

const BrowserHistory = await import('../src/parts/BrowserHistory/BrowserHistory.ts')
const BrowserStorage = await import('../src/parts/BrowserStorage/BrowserStorage.ts')

test('loads valid entries sorted from newest to oldest', async () => {
  jest.mocked(BrowserStorage.getKeyValue).mockResolvedValue([
    { date: 100, url: 'https://older.example/path' },
    { date: 300, url: 'https://newer.example/path' },
    { date: 200, url: 'file:///tmp/private.txt' },
    { date: 'invalid', url: 'https://invalid.example' },
  ])

  await expect(BrowserHistory.load()).resolves.toStrictEqual([
    { date: 300, url: 'https://newer.example/path' },
    { date: 100, url: 'https://older.example/path' },
  ])
  expect(BrowserStorage.getKeyValue).toHaveBeenCalledWith('simple-browser-history-v2')
})

test('returns an empty list when storage cannot be read', async () => {
  jest.mocked(BrowserStorage.getLocalJson).mockRejectedValue(new Error('storage unavailable'))

  await expect(BrowserHistory.load()).resolves.toStrictEqual([])
})

test('adds an http visit in date order', () => {
  const entries = [{ date: 100, url: 'https://older.example' }]

  expect(BrowserHistory.add(entries, 'http://newer.example/path', 200)).toStrictEqual([
    { date: 200, url: 'http://newer.example/path' },
    { date: 100, url: 'https://older.example' },
  ])
})

test('ignores unsupported urls', () => {
  const entries = [{ date: 100, url: 'https://example.com' }]

  expect(BrowserHistory.add(entries, 'file:///tmp/private.txt', 200)).toBe(entries)
})

test('removes one entry by index', () => {
  const entries = [
    { date: 200, url: 'https://newer.example' },
    { date: 100, url: 'https://older.example' },
  ]

  expect(BrowserHistory.remove(entries, '0')).toStrictEqual([{ date: 100, url: 'https://older.example' }])
})

test('ignores an invalid removal index', () => {
  const entries = [{ date: 100, url: 'https://example.com' }]

  expect(BrowserHistory.remove(entries, 'missing')).toBe(entries)
})

test('records an entry against the latest stored history', async () => {
  jest.mocked(BrowserStorage.getKeyValue).mockResolvedValue([{ date: 100, url: 'https://older.example' }])

  await expect(BrowserHistory.record('https://newer.example', 200)).resolves.toStrictEqual([
    { date: 200, url: 'https://newer.example' },
    { date: 100, url: 'https://older.example' },
  ])
  expect(BrowserStorage.setKeyValue).toHaveBeenCalledWith('simple-browser-history-v2', [
    { date: 200, url: 'https://newer.example' },
    { date: 100, url: 'https://older.example' },
  ])
})

test('removes the selected entry from the latest stored history', async () => {
  jest.mocked(BrowserStorage.getKeyValue).mockResolvedValue([
    { date: 300, url: 'https://newest.example' },
    { date: 200, url: 'https://selected.example' },
    { date: 100, url: 'https://oldest.example' },
  ])

  await expect(BrowserHistory.removeEntry({ date: 200, url: 'https://selected.example' })).resolves.toStrictEqual([
    { date: 300, url: 'https://newest.example' },
    { date: 100, url: 'https://oldest.example' },
  ])
})

test('storage write failures do not break history recording', async () => {
  jest.mocked(BrowserStorage.getLocalJson).mockResolvedValue([])
  jest.mocked(BrowserStorage.setKeyValue).mockRejectedValue(new Error('storage full'))

  await expect(BrowserHistory.record('https://example.com', 100)).resolves.toStrictEqual([{ date: 100, url: 'https://example.com' }])
})

test('migrates existing local-storage history into IndexedDB', async () => {
  jest.mocked(BrowserStorage.getKeyValue).mockResolvedValue(undefined)
  jest.mocked(BrowserStorage.getLocalJson).mockResolvedValue([{ date: 100, url: 'https://existing.example' }])

  await expect(BrowserHistory.load()).resolves.toStrictEqual([{ date: 100, url: 'https://existing.example' }])
  expect(BrowserStorage.setKeyValue).toHaveBeenCalledWith('simple-browser-history-v2', [{ date: 100, url: 'https://existing.example' }])
})

test('retains history beyond the previous one thousand entry limit', () => {
  const entries = Array.from({ length: 100_000 }, (_, index) => ({ date: 100_000 - index, url: `https://example.test/${index}` }))

  expect(BrowserHistory.normalize(entries)).toHaveLength(100_000)
})
