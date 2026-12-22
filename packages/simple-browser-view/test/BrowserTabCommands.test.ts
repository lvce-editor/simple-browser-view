import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ParentRpc/ParentRpc.ts', () => ({
  invoke: jest.fn(),
}))

const ParentRpc = await import('../src/parts/ParentRpc/ParentRpc.ts')
const BrowserTabCommands = await import('../src/parts/BrowserTabCommands/BrowserTabCommands.ts')
const BrowserTabs = await import('../src/parts/BrowserTabs/BrowserTabs.ts')
const { createDefaultBrowserViewState } = await import('../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts')

const platformElectron = 2

const createState = (selectedTabIndex = 0): ReturnType<typeof createDefaultBrowserViewState> => {
  const tabs = [
    BrowserTabs.createTab({ browserViewId: 11, iframeSrc: 'https://a.example', title: 'A' }),
    BrowserTabs.createTab({ browserViewId: 12, iframeSrc: 'https://b.example', title: 'B' }),
    BrowserTabs.createTab({ browserViewId: 13, iframeSrc: 'https://c.example', title: 'C' }),
  ]
  return BrowserTabs.activateTab(createDefaultBrowserViewState(1, '', 0, 0, 800, 600, platformElectron), tabs, selectedTabIndex)
}

const getEmbedsCalls = (method: string): readonly unknown[][] =>
  jest
    .mocked(ParentRpc.invoke)
    .mock.calls.filter((call) => call[0] === 'SimpleBrowserHost.invokeEmbedsWorker' && call[1] === method)
    .map((call) => call.slice(2))

beforeEach(() => {
  jest.resetAllMocks()
  jest.mocked(ParentRpc.invoke).mockResolvedValue(undefined)
})

test('selects a tab, hiding the old view and showing the new one', async () => {
  const newState = await BrowserTabCommands.selectTab(createState(), 1)
  expect(newState.selectedTabIndex).toBe(1)
  expect(newState.browserViewId).toBe(12)
  expect(newState.title).toBe('B')
  expect(getEmbedsCalls('ElectronWebContentsView.show')).toStrictEqual([[12]])
  expect(getEmbedsCalls('ElectronWebContentsView.hide')).toStrictEqual([[11]])
  expect(getEmbedsCalls('ElectronWebContentsView.focus')).toStrictEqual([[12]])
})

test('ignores selecting the current or an invalid tab', async () => {
  const state = createState()
  expect(await BrowserTabCommands.selectTab(state, 0)).toBe(state)
  expect(await BrowserTabCommands.selectTab(state, 9)).toBe(state)
  expect(ParentRpc.invoke).not.toHaveBeenCalled()
})

test('cycles focus through tabs', async () => {
  const next = await BrowserTabCommands.focusNextTab(createState(2))
  const previous = await BrowserTabCommands.focusPreviousTab(createState(0))
  expect(next.selectedTabIndex).toBe(0)
  expect(previous.selectedTabIndex).toBe(2)
})

test('closes a background tab and remembers it', async () => {
  const newState = await BrowserTabCommands.closeTab(createState(2), 0)
  expect(newState.tabs.map((tab) => tab.title)).toStrictEqual(['B', 'C'])
  expect(newState.selectedTabIndex).toBe(1)
  expect(newState.closedTabs).toStrictEqual([{ iframeSrc: 'https://a.example', index: 0, title: 'A' }])
  expect(ParentRpc.invoke).toHaveBeenCalledWith('SimpleBrowserHost.disposeWebContentsView', 11)
})

test('closes the selected tab and activates its neighbour', async () => {
  const newState = await BrowserTabCommands.closeCurrentTab(createState(2))
  expect(newState.tabs.map((tab) => tab.title)).toStrictEqual(['A', 'B'])
  expect(newState.selectedTabIndex).toBe(1)
  expect(newState.browserViewId).toBe(12)
  expect(getEmbedsCalls('ElectronWebContentsView.show')).toStrictEqual([[12]])
})

test('replaces the last tab with an empty tab', async () => {
  const state = BrowserTabs.activateTab(createState(), [BrowserTabs.createTab({ browserViewId: 11, title: 'A' })], 0)
  const newState = await BrowserTabCommands.closeTab(state, 0)
  expect(newState.tabs).toHaveLength(1)
  expect(newState.tabs[0]).toMatchObject({ browserViewId: 0, title: 'New Tab' })
  expect(newState.focusAddressVersion).toBe(state.focusAddressVersion + 1)
})

test('closes tabs to the left and right and other tabs', async () => {
  const left = await BrowserTabCommands.closeTabsToTheLeft(createState(2), 2)
  expect(left.tabs.map((tab) => tab.title)).toStrictEqual(['C'])
  expect(left.selectedTabIndex).toBe(0)
  expect(left.closedTabs.map((tab) => tab.index)).toStrictEqual([0, 0])

  const right = await BrowserTabCommands.closeTabsToTheRight(createState(0), 0)
  expect(right.tabs.map((tab) => tab.title)).toStrictEqual(['A'])

  const others = await BrowserTabCommands.closeOtherTabs(createState(0), 1)
  expect(others.tabs.map((tab) => tab.title)).toStrictEqual(['B'])
  expect(others.browserViewId).toBe(12)
})

test('does not close tabs when the operation is a no-op', async () => {
  const state = createState()
  expect(await BrowserTabCommands.closeTabsToTheLeft(state, 0)).toBe(state)
  expect(await BrowserTabCommands.closeTabsToTheRight(state, 2)).toBe(state)
  expect(await BrowserTabCommands.closeTab({ ...state, tabsEnabled: false }, 0)).toStrictEqual({ ...state, tabsEnabled: false })
})

test('closes the tab of a destroyed native view without disposing it again', async () => {
  const newState = await BrowserTabCommands.handleBrowserViewDestroyed(createState(0), 12)
  expect(newState.tabs.map((tab) => tab.title)).toStrictEqual(['A', 'C'])
  expect(ParentRpc.invoke).not.toHaveBeenCalledWith('SimpleBrowserHost.disposeWebContentsView', 12)
  expect(ParentRpc.invoke).toHaveBeenCalledWith('SimpleBrowserHost.releaseWebContentsView')
})

test('freezes and releases the tab width on hover', () => {
  const state = createState()
  const hovered = BrowserTabCommands.handleTabsPointerOver(state, 120)
  expect(hovered.tabWidth).toBe(120)
  expect(BrowserTabCommands.handleTabsPointerOver(hovered, 90)).toBe(hovered)
  expect(BrowserTabCommands.handleTabsPointerOut(hovered, 10, 10)).toBe(hovered)
  expect(BrowserTabCommands.handleTabsPointerOut(hovered, 10, 100).tabWidth).toBeUndefined()
})
