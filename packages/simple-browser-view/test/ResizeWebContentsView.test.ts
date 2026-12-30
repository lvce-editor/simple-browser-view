import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ParentRpc/ParentRpc.ts', () => ({
  invoke: jest.fn(),
}))

const ParentRpc = await import('../src/parts/ParentRpc/ParentRpc.ts')
const BrowserPageCommands = await import('../src/parts/BrowserPageCommands/BrowserPageCommands.ts')
const BrowserResize = await import('../src/parts/BrowserResize/BrowserResize.ts')
const BrowserTabs = await import('../src/parts/BrowserTabs/BrowserTabs.ts')
const { createDefaultBrowserViewState } = await import('../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts')

const platformElectron = 2
const windowId = 3
const host = { windowZoomLevel: 0 }

// Answers like the renderer worker and the main process: only the renderer worker knows the window,
// and the zoom level of an unknown window is reported as 1.
const invokeHost = async (method: string, ...params: readonly unknown[]): Promise<unknown> => {
  if (method === 'GetWindowId.getWindowId') {
    return windowId
  }
  if (method === 'SimpleBrowserHost.invokeSharedProcess' && params[0] === 'GetWindowId.getWindowId') {
    return -1
  }
  if (method === 'SimpleBrowserHost.invokeSharedProcess' && params[0] === 'ElectronWindow.getZoom') {
    return params[1] === windowId ? host.windowZoomLevel : 1
  }
  return undefined
}

const createState = (): ReturnType<typeof createDefaultBrowserViewState> => {
  const tabs = [BrowserTabs.createTab({ browserViewId: 11 }), BrowserTabs.createTab({ browserViewId: 12 })]
  const state = { ...createDefaultBrowserViewState(1, '', 955, 29, 900, 1019, platformElectron), headerHeight: 65 }
  return BrowserTabs.activateTab(state, tabs, 1)
}

const getBounds = (): readonly unknown[][] =>
  jest
    .mocked(ParentRpc.invoke)
    .mock.calls.filter((call) => call[1] === 'ElectronWebContentsView.resizeWebContentsView')
    .map((call) => call.slice(2))

beforeEach(() => {
  jest.resetAllMocks()
  jest.mocked(ParentRpc.invoke).mockImplementation(invokeHost)
  host.windowZoomLevel = 0
})

test('places the pages of all tabs directly below the browser header', async () => {
  await BrowserResize.resizeEffect(createState())
  expect(getBounds()).toStrictEqual([
    [11, 955, 94, 900, 954],
    [12, 955, 94, 900, 954],
  ])
})

test('scales the page bounds by the zoom of the own window', async () => {
  host.windowZoomLevel = 2
  await BrowserResize.resizeEffect(createState())
  expect(getBounds()).toStrictEqual([
    [11, 1375, 135, 1296, 1374],
    [12, 1375, 135, 1296, 1374],
  ])
})

test('opens the page context menu at the pointer', async () => {
  await BrowserPageCommands.handleContextMenu(createState(), { browserViewId: 12, x: 10, y: 20 })
  expect(ParentRpc.invoke).toHaveBeenCalledWith('SimpleBrowserHost.openBrowserContextMenu', 965, 114, expect.anything(), 12)
})
