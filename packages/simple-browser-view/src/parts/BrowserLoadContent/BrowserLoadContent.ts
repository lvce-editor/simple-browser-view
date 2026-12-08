import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as Assert from '../Assert/Assert.ts'
import * as BrowserHistory from '../BrowserHistory/BrowserHistory.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserKeyBindings from '../BrowserKeyBindings/BrowserKeyBindings.ts'
import * as BrowserPreferences from '../BrowserPreferences/BrowserPreferences.ts'
import * as BrowserPreview from '../BrowserPreview/BrowserPreview.ts'
import * as BrowserSavedState from '../BrowserSavedState/BrowserSavedState.ts'
import * as BrowserSearchHistory from '../BrowserSearchHistory/BrowserSearchHistory.ts'
import * as BrowserTabCommands from '../BrowserTabCommands/BrowserTabCommands.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'
import * as BrowserVisitedSites from '../BrowserVisitedSites/BrowserVisitedSites.ts'
import * as CreateDefaultBrowserViewState from '../CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'
import * as ElectronWebContentsView from '../ElectronWebContentsView/ElectronWebContentsView.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as ExtensionViewUrl from '../ExtensionViewUrl/ExtensionViewUrl.ts'
import * as HtmlPreviewUrl from '../HtmlPreviewUrl/HtmlPreviewUrl.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'

const uriPrefix = 'simple-browser://'
const transferUri = 'simple-browser://transfer'

export const create = (uid: number, uri: string, x: number, y: number, width: number, height: number, platform: number = 0): BrowserViewState => {
  return {
    ...CreateDefaultBrowserViewState.createDefaultBrowserViewState(uid, uri, x, y, width, height, platform),
    headerHeight: BrowserTabs.getHeaderHeight(true),
  }
}

const getId = (uri: string): number => {
  const idPart = uri.slice(uriPrefix.length)
  if (!idPart) {
    return 0
  }
  return Number.parseInt(idPart)
}

// Values loaded for every viewlet instance: preferences, persisted histories and key bindings.
const loadSharedState = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const [preferences, searchHistory, visitedSites, history, fallThroughKeyBindings] = await Promise.all([
    BrowserPreferences.load(),
    BrowserSearchHistory.load(),
    BrowserVisitedSites.load(),
    BrowserHistory.load(),
    BrowserKeyBindings.getFallThroughKeyBindings(),
  ])
  const { openExternalLinks: _openExternalLinks, ...statePreferences } = preferences
  return {
    ...state,
    ...statePreferences,
    fallThroughKeyBindings,
    headerHeight: BrowserTabs.getHeaderHeight(preferences.tabsEnabled),
    history,
    searchHistory,
    visitedSites,
  }
}

const restrictTabs = (state: BrowserViewState, tabs: readonly BrowserTab[], selectedTabIndex: number): readonly BrowserTab[] => {
  const { tabsEnabled } = state
  return tabsEnabled ? tabs : [tabs[selectedTabIndex]]
}

const materializeSelectedPreview = async (
  state: BrowserViewState,
  tabs: readonly BrowserTab[],
  selectedTabIndex: number,
): Promise<readonly BrowserTab[]> => {
  const { platform } = state
  const selectedTab = tabs[selectedTabIndex]
  if (!BrowserTabs.isPreviewTab(selectedTab, platform)) {
    return tabs
  }
  const materialized = await BrowserPreview.materialize({ ...state, selectedTabIndex, tabs }, selectedTab)
  return tabs.with(selectedTabIndex, materialized)
}

const loadIframeContent = async (
  state: BrowserViewState,
  savedTabs: readonly BrowserTab[],
  savedSelectedTabIndex: number,
  iframeSrc: string,
): Promise<BrowserViewState> => {
  const { tabsEnabled } = state
  const restoredTabs = savedTabs.length > 0 ? savedTabs : [BrowserTabs.createTab({ iframeSrc, inputValue: iframeSrc })]
  const selectedTabIndex = tabsEnabled ? savedSelectedTabIndex : 0
  const tabs = await materializeSelectedPreview(state, restrictTabs(state, restoredTabs, savedSelectedTabIndex), selectedTabIndex)
  return BrowserTabs.activateTab({ ...state, isLoading: false }, tabs, selectedTabIndex)
}

const createRequestedSpecialTab = async (uri: string): Promise<BrowserTab> => {
  if (HtmlPreviewUrl.isHtmlPreviewUrl(uri)) {
    return BrowserTabs.createPreviewTab(uri)
  }
  if (ExtensionViewUrl.isExtensionViewUrl(uri)) {
    return BrowserTabCommands.createExtensionViewTab(uri)
  }
  return BrowserTabs.createHistoryTab()
}

const loadSpecialTabContent = async (
  state: BrowserViewState,
  savedTabs: readonly BrowserTab[],
  savedSelectedTabIndex: number,
): Promise<BrowserViewState> => {
  const { platform, tabsEnabled, uri } = state
  const savedSelectedTab = savedTabs[savedSelectedTabIndex] as BrowserTab | undefined
  const restoreSaved = Boolean(savedSelectedTab) && BrowserTabs.isSpecialTab(savedSelectedTab, platform)
  const restoredTabs = restoreSaved ? savedTabs : [await createRequestedSpecialTab(uri)]
  const restoredIndex = restoreSaved ? savedSelectedTabIndex : 0
  const selectedTabIndex = tabsEnabled && restoreSaved ? savedSelectedTabIndex : 0
  const tabs = await materializeSelectedPreview(state, restrictTabs(state, restoredTabs, restoredIndex), selectedTabIndex)
  const selectedTab = tabs[selectedTabIndex]
  return {
    ...state,
    browserViewId: 0,
    canGoBack: false,
    canGoForward: false,
    historySearchValue: '',
    iframeSrc: selectedTab.iframeSrc,
    inputValue: selectedTab.inputValue,
    muted: false,
    selectedTabIndex,
    tabs,
    title: selectedTab.title,
  }
}

const loadNativeContent = async (
  state: BrowserViewState,
  savedTabs: readonly BrowserTab[],
  savedSelectedTabIndex: number,
  iframeSrc: string,
): Promise<BrowserViewState> => {
  const { fallThroughKeyBindings, headerHeight, height, tabsEnabled, uri, width, x, y } = state
  const id = getId(uri)
  const browserViewId = await ElectronWebContentsView.createWebContentsView(id, fallThroughKeyBindings)
  await ElectronWebContentsViewFunctions.setFallthroughKeyBindings(browserViewId, fallThroughKeyBindings)
  await ElectronWebContentsViewFunctions.resizeWebContentsView(browserViewId, x, y + headerHeight, width, height - headerHeight)
  Assert.number(browserViewId)
  // Native IDs are reused after an app restart; a matching ID can still belong to a new, empty view.
  const existingStats = id && id === browserViewId ? await ElectronWebContentsViewFunctions.getStats(browserViewId) : undefined
  const existingUrl = existingStats?.url ?? ''
  if (!iframeSrc || !existingUrl) {
    await ElectronWebContentsViewFunctions.setIframeSrc(browserViewId, iframeSrc || (await BrowserTabCommands.getNewTabUrl(state)))
  }
  const { canGoBack, canGoForward, isAudioMuted, title } = await ElectronWebContentsViewFunctions.getStats(browserViewId)
  const restoredTabs =
    savedTabs.length > 0
      ? savedTabs
      : [BrowserTabs.createTab({ browserViewId: 0, iframeSrc, inputValue: iframeSrc, title: title || 'Simple Browser' })]
  const selectedTabIndex = tabsEnabled ? savedSelectedTabIndex : 0
  const tabsToRestore = restrictTabs(state, restoredTabs, savedSelectedTabIndex)
  const savedActiveTab = tabsToRestore[selectedTabIndex]
  const muted = Boolean(isAudioMuted)
  const activeTab = BrowserTabs.createTab({
    ...savedActiveTab,
    browserViewId,
    canGoBack,
    canGoForward,
    iframeSrc,
    inputValue: savedActiveTab.inputValue,
    muted,
    title: title || savedActiveTab.title || 'Simple Browser',
  })
  return {
    ...state,
    browserViewId,
    canGoBack,
    canGoForward,
    iframeSrc: activeTab.iframeSrc,
    inputValue: activeTab.inputValue,
    muted,
    selectedTabIndex,
    tabs: tabsToRestore.with(selectedTabIndex, activeTab),
    title: activeTab.title,
    uri: id ? uri : `${uriPrefix}${browserViewId}`,
  }
}

export const loadContentFully = async (initialState: BrowserViewState, savedState: unknown): Promise<BrowserViewState> => {
  const state = await loadSharedState(initialState)
  const { platform, uri } = state
  const savedTabs = BrowserSavedState.getTabs(savedState)
  const savedSelectedTabIndex = BrowserSavedState.getSelectedTabIndex(savedState, savedTabs)
  const savedSelectedTab = savedTabs[savedSelectedTabIndex] as BrowserTab | undefined
  const iframeSrc = savedSelectedTab ? savedSelectedTab.iframeSrc : BrowserSavedState.getUrl(savedState)
  if (BrowserTabs.useIframe(platform) && !BrowserTabs.isSpecialUri(uri)) {
    return loadIframeContent(state, savedTabs, savedSelectedTabIndex, iframeSrc)
  }
  // A transfer destination starts empty; the existing tab retains its native view.
  if (uri === transferUri) {
    return state
  }
  if (BrowserTabs.isSpecialUri(uri) || BrowserTabs.isSpecialTab(savedSelectedTab, platform)) {
    return loadSpecialTabContent(state, savedTabs, savedSelectedTabIndex)
  }
  return loadNativeContent(state, savedTabs, savedSelectedTabIndex, iframeSrc)
}

const getPlaceholderTitle = (iframeSrc: string): string => {
  if (SimpleBrowserUrl.isHistoryUrl(iframeSrc)) {
    return 'History'
  }
  if (HtmlPreviewUrl.isHtmlPreviewUrl(iframeSrc)) {
    return 'HTML Preview'
  }
  return ''
}

// Renders saved tabs immediately; native views are created afterwards in `finishLoadContent`.
export const loadContent = async (state: BrowserViewState, savedState: unknown): Promise<BrowserViewState> => {
  const { uri } = state
  if (uri === transferUri) {
    return loadContentFully(state, savedState)
  }
  const { audioIndicatorEnabled, tabHoverEnabled, tabsEnabled, unloadTabs } = await BrowserPreferences.load()
  const savedTabs = BrowserSavedState.getTabs(savedState)
  const selectedTabIndex = BrowserSavedState.getSelectedTabIndex(savedState, savedTabs)
  const restoredTab = savedTabs[selectedTabIndex] as BrowserTab | undefined
  const iframeSrc = restoredTab?.iframeSrc || (BrowserTabs.isSpecialUri(uri) ? uri : BrowserSavedState.getUrl(savedState))
  const tabs = savedTabs.length > 0 ? savedTabs : [BrowserTabs.createTab({ iframeSrc, inputValue: iframeSrc, title: getPlaceholderTitle(iframeSrc) })]
  const visibleTabs = tabsEnabled ? tabs : [tabs[selectedTabIndex]]
  const visibleSelectedTabIndex = tabsEnabled ? selectedTabIndex : 0
  const selectedTab = visibleTabs[visibleSelectedTabIndex]
  return {
    ...state,
    audioIndicatorEnabled,
    browserViewId: 0,
    canGoBack: false,
    canGoForward: false,
    headerHeight: BrowserTabs.getHeaderHeight(tabsEnabled),
    iframeSrc: selectedTab.iframeSrc,
    inputValue: selectedTab.inputValue,
    isLoading: true,
    muted: false,
    pendingSavedState: savedState,
    selectedTabIndex: visibleSelectedTabIndex,
    tabHoverEnabled,
    tabs: visibleTabs,
    tabsEnabled,
    title: selectedTab.title,
    unloadTabs,
  }
}

export const finishLoadContent = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { pendingSavedState, uid } = state
  const newState = await loadContentFully({ ...state, isLoading: false, pendingSavedState: undefined }, pendingSavedState)
  if (BrowserVisibility.isVisible(uid)) {
    await BrowserVisibility.show(newState)
  }
  return newState
}

export const loadContentLater = async (state: BrowserViewState): Promise<void> => {
  const { uid } = state
  await BrowserHost.executeViewletCommand(uid, 'finishLoadContent')
}

// Loads a tab opened in the background (for example from a page link) without showing it.
export const backgroundLoadContent = async (initialState: BrowserViewState, savedState: unknown): Promise<BrowserViewState> => {
  const { platform } = initialState
  if (BrowserTabs.useIframe(platform)) {
    return loadContentFully(initialState, savedState)
  }
  const state = await loadSharedState(initialState)
  const { fallThroughKeyBindings, headerHeight, height, width, x, y } = state
  const iframeSrc = BrowserSavedState.getUrl(savedState)
  const browserViewId = await ElectronWebContentsView.createWebContentsView(0, fallThroughKeyBindings)
  Assert.number(browserViewId)
  await ElectronWebContentsViewFunctions.resizeWebContentsView(browserViewId, x, y + headerHeight, width, height - headerHeight)
  const result = await ElectronWebContentsViewFunctions.setIframeSrc(browserViewId, iframeSrc || (await BrowserTabCommands.getNewTabUrl(state)))
  const title = result?.newTitle || 'Simple Browser'
  const tabs = [BrowserTabs.createTab({ browserViewId, iframeSrc, inputValue: iframeSrc, title })]
  return {
    ...state,
    browserViewId,
    iframeSrc,
    inputValue: iframeSrc,
    selectedTabIndex: 0,
    tabs,
    title,
    uri: `${uriPrefix}${browserViewId}`,
    zoomLevel: 0,
  }
}
