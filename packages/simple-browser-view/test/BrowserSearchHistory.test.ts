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

const BrowserSearchHistory = await import('../src/parts/BrowserSearchHistory/BrowserSearchHistory.ts')
const BrowserStorage = await import('../src/parts/BrowserStorage/BrowserStorage.ts')

test('loads normalized recent searches', async () => {
  jest.mocked(BrowserStorage.getLocalJson).mockResolvedValue([' cheeseburger ', 'CHEESEBURGER', '', 42, 'cheese cake'])

  await expect(BrowserSearchHistory.load()).resolves.toStrictEqual(['cheeseburger', 'cheese cake'])
  expect(BrowserStorage.getLocalJson).toHaveBeenCalledWith('simple-browser-search-history')
})

test('returns an empty list when storage cannot be read', async () => {
  jest.mocked(BrowserStorage.getLocalJson).mockRejectedValue(new Error('storage unavailable'))

  await expect(BrowserSearchHistory.load()).resolves.toStrictEqual([])
})

test('moves a repeated search to the front', () => {
  expect(BrowserSearchHistory.add(['cheese cake', 'Cheeseburger'], 'cheeseburger')).toStrictEqual(['cheeseburger', 'cheese cake'])
})

test('suggests recent searches by prefix in recency order', () => {
  expect(BrowserSearchHistory.getSuggestions(['cheeseburger recipe', 'cheese cake', 'best cheese'], 'cheese')).toStrictEqual([
    { favicon: '', type: 'history', value: 'cheeseburger recipe' },
    { favicon: '', type: 'history', value: 'cheese cake' },
  ])
})

test('saves searches without surfacing storage failures', async () => {
  const searches = ['cheeseburger']
  jest.mocked(BrowserStorage.setLocalJson).mockRejectedValue(new Error('storage full'))

  await expect(BrowserSearchHistory.save(searches)).resolves.toBeUndefined()
  expect(BrowserStorage.setLocalJson).toHaveBeenCalledWith('simple-browser-search-history', searches)
})
