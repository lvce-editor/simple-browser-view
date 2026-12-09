import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserComponentState from '../BrowserComponentState/BrowserComponentState.ts'
import * as BrowserFind from '../BrowserFind/BrowserFind.ts'
import * as BrowserFocus from '../BrowserFocus/BrowserFocus.ts'
import * as BrowserHistoryCommands from '../BrowserHistoryCommands/BrowserHistoryCommands.ts'
import * as BrowserHostState from '../BrowserHostState/BrowserHostState.ts'
import * as BrowserLifecycle from '../BrowserLifecycle/BrowserLifecycle.ts'
import * as BrowserLoadContent from '../BrowserLoadContent/BrowserLoadContent.ts'
import * as BrowserLogin from '../BrowserLogin/BrowserLogin.ts'
import * as BrowserMenuEntries from '../BrowserMenuEntries/BrowserMenuEntries.ts'
import * as BrowserNavigation from '../BrowserNavigation/BrowserNavigation.ts'
import * as BrowserOverlay from '../BrowserOverlay/BrowserOverlay.ts'
import * as BrowserPageCommands from '../BrowserPageCommands/BrowserPageCommands.ts'
import * as BrowserRender from '../BrowserRender/BrowserRender.ts'
import * as BrowserRenderers from '../BrowserRenderers/BrowserRenderers.ts'
import * as BrowserResize from '../BrowserResize/BrowserResize.ts'
import * as BrowserSavedState from '../BrowserSavedState/BrowserSavedState.ts'
import * as BrowserSuggestions from '../BrowserSuggestions/BrowserSuggestions.ts'
import * as BrowserTabCommands from '../BrowserTabCommands/BrowserTabCommands.ts'
import * as BrowserTabDrag from '../BrowserTabDrag/BrowserTabDrag.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as BrowserViewStates from '../BrowserViewStates/BrowserViewStates.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'
import * as GetKeyBindings from '../GetKeyBindings/GetKeyBindings.ts'
import * as RenderBrowserEventListeners from '../RenderBrowserEventListeners/RenderBrowserEventListeners.ts'

type StateCommand = (state: BrowserViewState, ...args: readonly never[]) => BrowserViewState | Promise<BrowserViewState>

const create = (uid: number, uri: string, x: number, y: number, width: number, height: number, platform: number = 0): void => {
  const state = BrowserLoadContent.create(uid, uri, x, y, width, height, platform)
  BrowserViewStates.set(uid, state, state)
}

const dispose = async (uid: number): Promise<void> => {
  const tuple = BrowserViewStates.get(uid) as ReturnType<typeof BrowserViewStates.get> | undefined
  if (!tuple) {
    return
  }
  BrowserRender.forget(uid)
  await BrowserLifecycle.dispose(tuple.newState)
  BrowserViewStates.dispose(uid)
}

// Commands that update the viewlet state. They run one at a time per viewlet, like the renderer worker's serialized commands.
const stateCommands: Readonly<Record<string, StateCommand>> = {
  acceptSuggestion: BrowserNavigation.acceptSuggestion,
  applyFindResult: BrowserFind.applyFindResult,
  applySuggestions: BrowserSuggestions.applySuggestions,
  backgroundLoadContent: BrowserLoadContent.backgroundLoadContent,
  backward: BrowserPageCommands.backward,
  cancelLogin: BrowserLogin.cancelLogin,
  cancelLoginOnEscape: BrowserLogin.cancelLoginOnEscape,
  cancelNavigation: BrowserPageCommands.cancelNavigation,
  clearHistory: BrowserHistoryCommands.clearHistory,
  closeCurrentTab: BrowserTabCommands.closeCurrentTab,
  closeFind: BrowserFocus.closeFind,
  closeOtherTabs: BrowserTabCommands.closeOtherTabs,
  closeSuggestions: BrowserSuggestions.closeSuggestions,
  closeTab: BrowserTabCommands.closeTab,
  closeTabsToTheLeft: BrowserTabCommands.closeTabsToTheLeft,
  closeTabsToTheRight: BrowserTabCommands.closeTabsToTheRight,
  copyImage: BrowserPageCommands.copyImage,
  createNewTab: BrowserTabCommands.createNewTab,
  duplicateTab: BrowserTabCommands.duplicateTab,
  escapeAddress: BrowserFocus.escapeAddress,
  findNext: BrowserFind.findNext,
  findPrevious: BrowserFind.findPrevious,
  finishLoadContent: BrowserLoadContent.finishLoadContent,
  focusAddress: BrowserFocus.focusAddress,
  focusNextTab: BrowserTabCommands.focusNextTab,
  focusPreviousTab: BrowserTabCommands.focusPreviousTab,
  forward: BrowserPageCommands.forward,
  go: BrowserNavigation.go,
  handleAddressBlur: BrowserSuggestions.handleAddressBlur,
  handleAddressFocus: BrowserSuggestions.handleAddressFocus,
  handleAudioStateChanged: BrowserNavigation.handleAudioStateChanged,
  handleBrowserViewDestroyed: BrowserTabCommands.handleBrowserViewDestroyed,
  handleColorThemeChanged: BrowserTabCommands.updateNewTabPages,
  handleContextMenu: BrowserPageCommands.handleContextMenu,
  handleContextMenuAction: BrowserPageCommands.handleContextMenuAction,
  handleDidNavigate: BrowserNavigation.handleDidNavigate,
  handleDidNavigationCancel: BrowserNavigation.handleDidNavigationCancel,
  handleDownloadStateChanged: BrowserNavigation.handleDownloadStateChanged,
  handleFaviconError: BrowserNavigation.handleFaviconError,
  handleFindInput: BrowserFind.handleFindInput,
  handleFocusIn: BrowserFocus.handleFocusIn,
  handleHistoryInput: BrowserHistoryCommands.handleHistoryInput,
  handleHistoryScroll: BrowserHistoryCommands.handleHistoryScroll,
  handleInput: BrowserSuggestions.handleInput,
  handleKeyBinding: BrowserFocus.handleKeyBinding,
  handleLogin: BrowserLogin.handleLogin,
  handlePageFaviconUpdated: BrowserNavigation.handlePageFaviconUpdated,
  handleSettingsChanged: BrowserLifecycle.handleSettingsChanged,
  handleSuggestionPointerDown: BrowserSuggestions.handleSuggestionPointerDown,
  handleTabAdopted: BrowserLifecycle.handleTabAdopted,
  handleTabContextMenu: BrowserPageCommands.handleTabContextMenu,
  handleTabDragLeave: BrowserTabDrag.handleTabDragLeave,
  handleTabDragOver: BrowserTabDrag.handleTabDragOver,
  handleTabDragStart: BrowserTabDrag.handleTabDragStart,
  handleTabDrop: BrowserTabDrag.handleTabDrop,
  handleTabPointerDown: BrowserTabCommands.handleTabPointerDown,
  handleTabsDragOver: BrowserTabDrag.handleTabsDragOver,
  handleTabsPointerOut: BrowserTabCommands.handleTabsPointerOut,
  handleTabsPointerOver: BrowserTabCommands.handleTabsPointerOver,
  handleTitleUpdated: BrowserNavigation.handleTitleUpdated,
  handleWillNavigate: BrowserNavigation.handleWillNavigate,
  handleWindowOpen: BrowserTabCommands.handleWindowOpen,
  hideForTabDrag: BrowserVisibility.hideForTabDrag,
  hideOverlay: BrowserOverlay.hideOverlay,
  hideTabHover: BrowserOverlay.hideTabHover,
  importFirefoxCookies: BrowserPageCommands.importFirefoxCookies,
  inspectElement: BrowserPageCommands.inspectElement,
  loadContent: BrowserLoadContent.loadContent,
  moveTabToBrowser: BrowserLifecycle.moveTabToBrowser,
  muteTab: BrowserTabCommands.muteTab,
  openBackgroundTab: BrowserPageCommands.openBackgroundTab,
  openDevtools: BrowserPageCommands.openDevtools,
  openDownloads: BrowserPageCommands.openDownloads,
  openExternal: BrowserPageCommands.openExternal,
  openHistory: BrowserPageCommands.openHistory,
  openOrRevealTab: BrowserNavigation.openOrRevealTab,
  openTab: BrowserTabCommands.openTab,
  prepareFullWidth: BrowserLifecycle.prepareFullWidth,
  reload: BrowserPageCommands.reload,
  reloadTab: BrowserTabCommands.reloadTab,
  removeHistoryEntry: BrowserHistoryCommands.removeHistoryEntry,
  reopenClosedTab: BrowserTabCommands.reopenClosedTab,
  resetTabDrag: BrowserTabDrag.resetTabDrag,
  resetZoom: BrowserPageCommands.resetZoom,
  resize: BrowserResize.resize,
  selectNextSuggestion: BrowserSuggestions.selectNextSuggestion,
  selectPreviousSuggestion: BrowserSuggestions.selectPreviousSuggestion,
  selectTab: BrowserTabCommands.selectTab,
  setChildTitle: BrowserTabs.setChildTitle,
  setComponentState: BrowserComponentState.setComponentState,
  setFullWidth: BrowserLifecycle.setFullWidth,
  setUrl: BrowserNavigation.setUrl,
  showAfterTabDrag: BrowserVisibility.showAfterTabDrag,
  showDownloadsMenu: BrowserPageCommands.showDownloadsMenu,
  showMenu: BrowserPageCommands.showMenu,
  showOverlay: BrowserOverlay.showOverlay,
  showTabHover: BrowserOverlay.showTabHover,
  submitLogin: BrowserLogin.submitLogin,
  toggleDevTools: BrowserPageCommands.toggleDevTools,
  toggleFind: BrowserFocus.toggleFind,
  toggleFindMatchCase: BrowserFind.toggleFindMatchCase,
  toggleFullWidth: BrowserLifecycle.toggleFullWidth,
  zoomIn: BrowserPageCommands.zoomIn,
  zoomOut: BrowserPageCommands.zoomOut,
}

type Getter = (state: BrowserViewState, ...args: readonly never[]) => unknown

// Commands that read the state or only cause side effects.
const getters: Readonly<Record<string, Getter>> = {
  getComponentDom: BrowserRenderers.getComponentDom,
  getComponentState: BrowserComponentState.getComponentState,
  getDomTree: BrowserPageCommands.getDomTree,
  getHostState: BrowserHostState.getHostState,
  hide: BrowserVisibility.hide,
  insertCss: BrowserPageCommands.insertCss,
  insertJavaScript: BrowserPageCommands.insertJavaScript,
  loadContentLater: BrowserLoadContent.loadContentLater,
  resizeEffect: BrowserResize.resizeEffect,
  saveState: BrowserSavedState.saveState,
  show: BrowserVisibility.show,
}

const prefix = (commands: Readonly<Record<string, unknown>>, wrap: (fn: never) => unknown): Record<string, unknown> => {
  const result: Record<string, unknown> = {}
  for (const [name, fn] of Object.entries(commands)) {
    result[`SimpleBrowser.${name}`] = wrap(fn as never)
  }
  return result
}

const statelessCommands = {
  'SimpleBrowser.afterRender': BrowserRender.afterRender,
  'SimpleBrowser.create': create,
  'SimpleBrowser.diff2': BrowserRender.diff2,
  'SimpleBrowser.dispose': dispose,
  'SimpleBrowser.getKeyBindings': GetKeyBindings.getKeyBindings,
  'SimpleBrowser.getMenuEntries': BrowserMenuEntries.getMenuEntries,
  'SimpleBrowser.getMenuIds': BrowserMenuEntries.getMenuIds,
  'SimpleBrowser.getTitle': BrowserRender.getTitle,
  'SimpleBrowser.render2': BrowserRender.render2,
  'SimpleBrowser.renderEventListeners': RenderBrowserEventListeners.renderBrowserEventListeners,
}

// Commands the workbench can run on the focused Simple Browser (`SimpleBrowser.<id>`).
export const commandIds: readonly string[] = [...Object.keys(stateCommands), 'getDomTree', 'insertCss', 'insertJavaScript']

export const browserCommandMap: Readonly<Record<string, unknown>> = {
  ...prefix(stateCommands, BrowserViewStates.wrapSerialCommand),
  ...prefix(getters, BrowserViewStates.wrapGetter),
  ...statelessCommands,
}
