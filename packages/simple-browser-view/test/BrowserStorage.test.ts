import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ParentRpc/ParentRpc.ts', () => ({
  invoke: jest.fn(),
}))

const ParentRpc = await import('../src/parts/ParentRpc/ParentRpc.ts')
const BrowserStorage = await import('../src/parts/BrowserStorage/BrowserStorage.ts')

beforeEach(() => {
  jest.resetAllMocks()
})

test('reads and writes local storage json through the renderer worker', async () => {
  jest.mocked(ParentRpc.invoke).mockResolvedValue(['value'])

  await expect(BrowserStorage.getLocalJson('key')).resolves.toStrictEqual(['value'])
  await BrowserStorage.setLocalJson('key', ['other'])

  expect(ParentRpc.invoke).toHaveBeenNthCalledWith(1, 'LocalStorage.getJson', 'key')
  expect(ParentRpc.invoke).toHaveBeenNthCalledWith(2, 'LocalStorage.setJson', 'key', ['other'])
})

test('reads and writes indexed db values through the simple browser host', async () => {
  jest.mocked(ParentRpc.invoke).mockResolvedValue([{ date: 1, url: 'https://example.com' }])

  await expect(BrowserStorage.getKeyValue('history')).resolves.toStrictEqual([{ date: 1, url: 'https://example.com' }])
  await BrowserStorage.setKeyValue('history', [])

  expect(ParentRpc.invoke).toHaveBeenNthCalledWith(1, 'SimpleBrowserHost.getKeyValue', 'history')
  expect(ParentRpc.invoke).toHaveBeenNthCalledWith(2, 'SimpleBrowserHost.setKeyValue', 'history', [])
})
