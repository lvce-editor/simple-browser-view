import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/SharedProcess/SharedProcess.ts', () => ({
  invoke: jest.fn(),
}))

const SharedProcess = await import('../src/parts/SharedProcess/SharedProcess.ts')
const BrowserSearchSuggestions = await import('../src/parts/BrowserSearchSuggestions/BrowserSearchSuggestions.ts')

beforeEach(() => {
  jest.resetAllMocks()
})

test('requests google suggestions through the shared process and keeps the first seven strings', async () => {
  jest.mocked(SharedProcess.invoke).mockResolvedValue(['cheese', ['a', '', 1, 'b', 'c', 'd', 'e', 'f', 'g', 'h']])

  await expect(BrowserSearchSuggestions.get('cheese burger')).resolves.toStrictEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g'])
  expect(SharedProcess.invoke).toHaveBeenCalledWith(
    'ElectronNet.getJson',
    'https://suggestqueries.google.com/complete/search?client=chrome&hl=en&q=cheese%20burger',
  )
})

test('ignores malformed provider responses', async () => {
  jest.mocked(SharedProcess.invoke).mockResolvedValue({ suggestions: [] })

  await expect(BrowserSearchSuggestions.get('cheese')).resolves.toStrictEqual([])
})
