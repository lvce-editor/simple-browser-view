import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ParentRpc/ParentRpc.ts', () => ({
  invoke: jest.fn(),
}))

const ParentRpc = await import('../src/parts/ParentRpc/ParentRpc.ts')
const BrowserRender = await import('../src/parts/BrowserRender/BrowserRender.ts')
const BrowserViewStates = await import('../src/parts/BrowserViewStates/BrowserViewStates.ts')
const { createDefaultBrowserViewState } = await import('../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts')

beforeEach(() => {
  jest.resetAllMocks()
  jest.mocked(ParentRpc.invoke).mockResolvedValue(undefined)
})

test('diffs, renders and commits the latest state', () => {
  const uid = 8101
  const oldState = createDefaultBrowserViewState(uid, '', 0, 0, 100, 100)
  const newState = { ...oldState, focusAddressVersion: 1, iframeSrc: 'https://example.com', inputValue: 'https://example.com', title: 'Example' }
  BrowserViewStates.set(uid, oldState, newState)

  const diff = BrowserRender.diff2(uid)
  expect(diff.length).toBeGreaterThan(0)
  const commands = BrowserRender.render2(uid, diff)
  expect(commands.length).toBeGreaterThan(0)
  expect(BrowserViewStates.get(uid).oldState).toBe(newState)
  expect(BrowserRender.diff2(uid)).toStrictEqual([])
  expect(BrowserRender.getTitle(uid)).toBe('Example')

  BrowserRender.forget(uid)
  BrowserViewStates.dispose(uid)
})

test('returns no differences for identical states', () => {
  const uid = 8102
  const state = createDefaultBrowserViewState(uid, '', 0, 0, 100, 100)
  BrowserViewStates.set(uid, state, state)
  expect(BrowserRender.diff2(uid)).toStrictEqual([])
  BrowserViewStates.dispose(uid)
})

test('does nothing after render when nothing was rendered', async () => {
  await BrowserRender.afterRender(8103)
  expect(ParentRpc.invoke).not.toHaveBeenCalled()
})
