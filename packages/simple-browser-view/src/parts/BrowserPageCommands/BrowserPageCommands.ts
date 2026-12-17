import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserMenuEntries from '../BrowserMenuEntries/BrowserMenuEntries.ts'
import * as BrowserPreview from '../BrowserPreview/BrowserPreview.ts'
import * as BrowserTabCommands from '../BrowserTabCommands/BrowserTabCommands.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'
import * as GetWindowZoomLevel from '../GetWindowZoomLevel/GetWindowZoomLevel.ts'
import * as MenuEntryId from '../MenuEntryId/MenuEntryId.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'

export const backward = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId } = state
  if (!browserViewId) {
    return state
  }
  await ElectronWebContentsViewFunctions.backward(browserViewId)
  const { canGoBack, canGoForward, url } = await ElectronWebContentsViewFunctions.getStats(browserViewId)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    canGoBack,
    canGoForward,
    iframeSrc: url,
    isLoading: false,
  }
}

export const forward = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId, canGoForward } = state
  if (!browserViewId || !canGoForward) {
    return {
      ...state,
      isLoading: false,
    }
  }
  const newCanGoForward = await ElectronWebContentsViewFunctions.forward(browserViewId)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    canGoBack: true,
    canGoForward: Boolean(newCanGoForward),
    isLoading: true,
  }
}

export const cancelNavigation = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId } = state
  await ElectronWebContentsViewFunctions.cancelNavigation(browserViewId)
  const { canGoBack, canGoForward, url } = await ElectronWebContentsViewFunctions.getStats(browserViewId)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    canGoBack,
    canGoForward,
    iframeSrc: url,
    isLoading: false,
  }
}

export const reload = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId, selectedTabIndex, tabs } = state
  const tab = getItemAtIndex(tabs, selectedTabIndex)
  if (tab?.previewUid) {
    await BrowserPreview.reload(tab)
    return state
  }
  if (!browserViewId) {
    return state
  }
  await ElectronWebContentsViewFunctions.reload(browserViewId)
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    isLoading: true,
  }
}

const setZoomLevel = async (state: BrowserViewState, zoomLevel: number): Promise<BrowserViewState> => {
  const { browserViewId, selectedTabIndex, tabs, zoomLevel: oldZoomLevel } = state
  if (zoomLevel === oldZoomLevel) {
    return state
  }
  if (browserViewId) {
    await ElectronWebContentsViewFunctions.setZoomLevel(browserViewId, zoomLevel)
  }
  const newTabs = tabs.with(selectedTabIndex, { ...tabs[selectedTabIndex], zoomLevel })
  // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
  return { ...state, tabs: newTabs, zoomLevel }
}

export const zoomIn = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { zoomLevel } = state
  return setZoomLevel(state, Math.min(3, zoomLevel + 0.5))
}

export const zoomOut = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { zoomLevel } = state
  return setZoomLevel(state, Math.max(-3, zoomLevel - 0.5))
}

export const resetZoom = async (state: BrowserViewState): Promise<BrowserViewState> => setZoomLevel(state, 0)

export const openExternal = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { iframeSrc } = state
  if (SimpleBrowserUrl.isHistoryUrl(iframeSrc)) {
    return state
  }
  await BrowserHost.execute('Open.openExternal', iframeSrc)
  return state
}

export const openHistory = async (state: BrowserViewState): Promise<BrowserViewState> => {
  return BrowserTabCommands.openTab(state, SimpleBrowserUrl.simpleBrowserHistoryUrl, 'foreground-tab')
}

export const openBackgroundTab = async (state: BrowserViewState, url: string): Promise<BrowserViewState> => {
  const { tabsEnabled } = state
  if (!tabsEnabled) {
    await BrowserHost.execute('Main.openBackgroundTab', 'simple-browser://', { iframeSrc: url })
    return state
  }
  return BrowserTabCommands.openTab(state, url, 'background-tab')
}

export const openDownloads = async (state: BrowserViewState): Promise<BrowserViewState> => {
  await BrowserHost.openDownloads()
  return state
}

export const importFirefoxCookies = async (state: BrowserViewState): Promise<BrowserViewState> => {
  await BrowserHost.execute('Main.openUri', 'cookie-import-view:///')
  return state
}

export const toggleDevTools = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId } = state
  await ElectronWebContentsViewFunctions.toggleDevTools(browserViewId)
  return state
}

export const openDevtools = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId } = state
  if (!browserViewId) {
    return state
  }
  await ElectronWebContentsViewFunctions.openDevtools(browserViewId)
  return state
}

export const inspectElement = async (state: BrowserViewState, x: number, y: number): Promise<BrowserViewState> => {
  const { browserViewId } = state
  await ElectronWebContentsViewFunctions.inspectElement(browserViewId, x, y)
  return state
}

export const copyImage = async (state: BrowserViewState, x: number, y: number): Promise<BrowserViewState> => {
  const { browserViewId } = state
  await ElectronWebContentsViewFunctions.copyImageAt(browserViewId, x, y)
  return state
}

// Getters: these return a value instead of a new state.
export const getDomTree = async (state: BrowserViewState): Promise<unknown> => {
  const { browserViewId } = state
  return ElectronWebContentsViewFunctions.getDomTree(browserViewId)
}

export const insertCss = async (state: BrowserViewState, css: string): Promise<unknown> => {
  const { browserViewId } = state
  return ElectronWebContentsViewFunctions.insertCss(browserViewId, css)
}

export const insertJavaScript = async (state: BrowserViewState, code: string): Promise<unknown> => {
  const { browserViewId } = state
  return ElectronWebContentsViewFunctions.insertJavaScript(browserViewId, code, true)
}

type ContextMenuAction = (browserViewId: number, ...args: readonly never[]) => Promise<unknown>

const contextMenuActions: Readonly<Record<string, ContextMenuAction>> = {
  backward: ElectronWebContentsViewFunctions.backward,
  copyImage: ElectronWebContentsViewFunctions.copyImageAt,
  forward: ElectronWebContentsViewFunctions.forward,
  inspectElement: ElectronWebContentsViewFunctions.inspectElement,
  passwords: ElectronWebContentsViewFunctions.passwords,
  reload: ElectronWebContentsViewFunctions.reload,
  toggleDevTools: ElectronWebContentsViewFunctions.toggleDevTools,
}

export const handleContextMenuAction = async (
  state: BrowserViewState,
  browserViewId: number,
  action: string,
  args: readonly unknown[] = [],
): Promise<BrowserViewState> => {
  const { tabs } = state
  if (tabs.every((tab) => tab.browserViewId !== browserViewId)) {
    return state
  }
  if (action === 'openBackgroundTab') {
    return openBackgroundTab(state, String(args[0]))
  }
  if (!Object.hasOwn(contextMenuActions, action)) {
    return state
  }
  const fn = contextMenuActions[action] as (browserViewId: number, ...args: readonly unknown[]) => Promise<unknown>
  await fn(browserViewId, ...args)
  return state
}

const reportMenuError = (error: unknown): void => {
  console.error('[simple-browser-view] Failed to open browser menu', error)
}

const openBrowserContextMenu = async (x: number, y: number, entries: readonly unknown[], browserViewId: number): Promise<void> => {
  try {
    await BrowserHost.openBrowserContextMenu(x, y, entries, browserViewId)
  } catch (error) {
    reportMenuError(error)
  }
}

interface PageContextMenuParams extends BrowserMenuEntries.ContextMenuParams {
  readonly browserViewId: number
  readonly x: number
  readonly y: number
}

export const handleContextMenu = async (state: BrowserViewState, params: PageContextMenuParams): Promise<BrowserViewState> => {
  const { headerHeight, tabs, uid, x: stateX, y: stateY } = state
  const { browserViewId, x: pageX, y: pageY } = params
  const tab = tabs.find((candidate) => candidate.browserViewId === browserViewId)
  if (!tab) {
    return state
  }
  const zoom = 1.2 ** (await GetWindowZoomLevel.getWindowZoomLevel())
  const x = Math.round(stateX * zoom + pageX)
  const y = Math.round((stateY + headerHeight) * zoom + pageY)
  const entries = BrowserMenuEntries.getPageMenuEntries(pageX, pageY, { ...params, canGoBack: tab.canGoBack, canGoForward: tab.canGoForward }).map(
    (entry) =>
      entry.command?.startsWith('SimpleBrowser.')
        ? {
            ...entry,
            args: [uid, 'handleContextMenuAction', browserViewId, entry.command.slice('SimpleBrowser.'.length), entry.args ?? []],
            command: 'Viewlet.executeViewletCommand',
          }
        : entry,
  )
  // Opening a menu can enqueue overlay changes or actions on this same viewlet.
  void openBrowserContextMenu(x, y, entries, browserViewId)
  return state
}

const showMenuSafe = async (show: () => Promise<void>): Promise<void> => {
  try {
    await show()
  } catch (error) {
    reportMenuError(error)
  }
}

export const handleTabContextMenu = async (state: BrowserViewState, index: unknown, x: number, y: number): Promise<BrowserViewState> => {
  const { tabs, uid } = state
  const tabIndex = Number(index)
  if (!tabs[tabIndex]) {
    return state
  }
  // Opening a menu can enqueue overlay changes or actions on this same viewlet.
  void showMenuSafe(async () => BrowserHost.showContextMenu(uid, MenuEntryId.SimpleBrowserTab, x, y, tabIndex))
  return state
}

export const showMenu = async (
  state: BrowserViewState,
  x: number,
  toolbarTop: number,
  buttonTop: number,
  buttonHeight: number,
): Promise<BrowserViewState> => {
  const { browserViewId, uid, y: stateY } = state
  const y = stateY + toolbarTop + buttonTop + buttonHeight
  void showMenuSafe(async () => BrowserHost.showContextMenuBelow(uid, MenuEntryId.SimpleBrowserToolbar, x, y, browserViewId))
  return state
}

export const showDownloadsMenu = async (
  state: BrowserViewState,
  x: number,
  toolbarTop: number,
  buttonTop: number,
  buttonHeight: number,
): Promise<BrowserViewState> => {
  const { browserViewId, uid, y: stateY } = state
  const y = stateY + toolbarTop + buttonTop + buttonHeight
  void showMenuSafe(async () => BrowserHost.showContextMenuBelow(uid, MenuEntryId.SimpleBrowserDownloads, x, y, browserViewId))
  return state
}
