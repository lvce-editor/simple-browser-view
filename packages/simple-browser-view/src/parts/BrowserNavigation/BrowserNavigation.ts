import type { BrowserViewState, DownloadStatus } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserFind from '../BrowserFind/BrowserFind.ts'
import * as BrowserHistory from '../BrowserHistory/BrowserHistory.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserOverlay from '../BrowserOverlay/BrowserOverlay.ts'
import * as BrowserPreview from '../BrowserPreview/BrowserPreview.ts'
import * as BrowserSearchHistory from '../BrowserSearchHistory/BrowserSearchHistory.ts'
import * as BrowserSuggestionRequests from '../BrowserSuggestionRequests/BrowserSuggestionRequests.ts'
import * as BrowserSuggestions from '../BrowserSuggestions/BrowserSuggestions.ts'
import * as BrowserTabCommands from '../BrowserTabCommands/BrowserTabCommands.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'
import * as BrowserVisitedSites from '../BrowserVisitedSites/BrowserVisitedSites.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as ExtensionViewUrl from '../ExtensionViewUrl/ExtensionViewUrl.ts'
import * as FocusKey from '../FocusKey/FocusKey.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'
import * as HtmlPreviewUrl from '../HtmlPreviewUrl/HtmlPreviewUrl.ts'
import * as IframeSrc from '../IframeSrc/IframeSrc.ts'
import * as SimpleBrowserFavicon from '../SimpleBrowserFavicon/SimpleBrowserFavicon.ts'
import * as SimpleBrowserNewTabPage from '../SimpleBrowserNewTabPage/SimpleBrowserNewTabPage.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'

const cookieImportViewPrefix = 'cookie-import-view:///'

const openCookieImportView = (value: string): boolean => {
  if (!value.startsWith(cookieImportViewPrefix)) {
    return false
  }
  void BrowserHost.execute('Main.openUri', value)
  return true
}

const addToSearchHistory = (state: BrowserViewState, value: string): BrowserViewState => {
  const { searchHistory: oldSearchHistory, shortcuts } = state
  if (!IframeSrc.isSearchInput(value, shortcuts)) {
    return state
  }
  const searchHistory = BrowserSearchHistory.add(oldSearchHistory, value)
  if (searchHistory === oldSearchHistory) {
    return state
  }
  void BrowserSearchHistory.save(searchHistory)
  return {
    ...state,
    searchHistory,
  }
}

const navigateInBackground = (browserViewId: number, iframeSrc: string): void => {
  void ElectronWebContentsViewFunctions.setIframeSrc(browserViewId, iframeSrc)
}

const isPreviewTarget = (value: string): boolean => HtmlPreviewUrl.isHtmlPreviewUrl(value) || ExtensionViewUrl.isExtensionViewUrl(value)

const navigateInIframe = async (state: BrowserViewState, iframeSrc: string, value: string): Promise<BrowserViewState> => {
  const { addressValueVersion, selectedTabIndex, tabs } = state
  if (!BrowserTabs.isHttpUrl(iframeSrc)) {
    throw new Error('Browser previews require an HTTP URL')
  }
  await BrowserPreview.dispose(tabs[selectedTabIndex])
  const tab = BrowserTabs.createTab({ iframeSrc, inputValue: value, title: new URL(iframeSrc).host })
  return BrowserTabCommands.switchToTab(
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    { ...state, addressValueVersion: addressValueVersion + 1 },
    tabs.with(selectedTabIndex, tab),
    selectedTabIndex,
  )
}

const navigateFromSpecialTab = async (state: BrowserViewState, iframeSrc: string, value: string): Promise<BrowserViewState> => {
  const { selectedTabIndex, tabs } = state
  await BrowserPreview.dispose(tabs[selectedTabIndex])
  const tab = await BrowserTabCommands.createUnloadedTab(state)
  const nextTab = {
    ...tab,
    iframeSrc,
    inputValue: value,
    isLoading: true,
  }
  navigateInBackground(nextTab.browserViewId, iframeSrc)
  const newState = await BrowserTabCommands.switchToTab(state, tabs.with(selectedTabIndex, nextTab), selectedTabIndex)
  return BrowserTabs.updateTab({ ...newState, addressValueVersion: newState.addressValueVersion + 1 }, nextTab.browserViewId, {
    iframeSrc,
    inputValue: value,
    isLoading: true,
  })
}

const navigateUnloadedTab = async (state: BrowserViewState, iframeSrc: string, value: string): Promise<BrowserViewState> => {
  const { addressValueVersion, selectedTabIndex, tabs } = state
  const tab = await BrowserTabCommands.createUnloadedTab(state)
  const nextTab = {
    ...tabs[selectedTabIndex],
    ...tab,
    iframeSrc,
    inputValue: value,
    isLoading: true,
  }
  navigateInBackground(tab.browserViewId, iframeSrc)
  const newState = await BrowserTabCommands.switchToTab(state, tabs.with(selectedTabIndex, nextTab), selectedTabIndex)
  const stateWithSearchHistory = addToSearchHistory(newState, value)
  return BrowserTabs.updateTab({ ...stateWithSearchHistory, addressValueVersion: addressValueVersion + 1 }, tab.browserViewId, {
    iframeSrc,
    inputValue: value,
    isLoading: true,
  })
}

const navigate = async (state: BrowserViewState, value: string): Promise<BrowserViewState> => {
  const { addressValueVersion, browserViewId, platform, selectedTabIndex, shortcuts, tabs, uid } = state
  BrowserSuggestionRequests.cancel(uid)
  if (openCookieImportView(value)) {
    return state
  }
  const iframeSrc = isPreviewTarget(value) ? value : IframeSrc.toIframeSrc(value, shortcuts)
  if (isPreviewTarget(iframeSrc)) {
    return BrowserTabCommands.openTab(state, iframeSrc, 'foreground-tab')
  }
  if (SimpleBrowserUrl.isHistoryUrl(iframeSrc)) {
    return BrowserTabCommands.openTab(state, SimpleBrowserUrl.simpleBrowserHistoryUrl, 'foreground-tab')
  }
  if (BrowserTabs.useIframe(platform)) {
    return navigateInIframe(state, iframeSrc, value)
  }
  if (BrowserTabs.isSpecialTab(tabs[selectedTabIndex], platform)) {
    return navigateFromSpecialTab(state, iframeSrc, value)
  }
  if (!browserViewId) {
    return navigateUnloadedTab(state, iframeSrc, value)
  }
  navigateInBackground(browserViewId, iframeSrc)
  void ElectronWebContentsViewFunctions.focus(browserViewId)
  const stateWithSearchHistory = addToSearchHistory(state, value)
  return BrowserTabs.updateTab({ ...stateWithSearchHistory, addressValueVersion: addressValueVersion + 1 }, browserViewId, {
    iframeSrc,
    inputValue: value,
    isLoading: true,
  })
}

export const acceptSuggestion = async (state: BrowserViewState, value?: unknown): Promise<BrowserViewState> => {
  const { selectedSuggestionIndex, suggestions } = state
  const suggestion = typeof value === 'string' ? value : BrowserSuggestions.getSuggestionValue(suggestions[selectedSuggestionIndex])
  if (typeof suggestion !== 'string') {
    return state
  }
  const newState = await BrowserSuggestions.closeSuggestions(state)
  return navigate(newState, suggestion)
}

export const setUrl = async (state: BrowserViewState, value: string): Promise<BrowserViewState> => {
  const newState = BrowserSuggestions.handleInput(state, value)
  return navigate(newState, newState.inputValue)
}

export const go = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay, selectedSuggestionIndex } = state
  if (hasSuggestionsOverlay && selectedSuggestionIndex >= 0) {
    return acceptSuggestion(state)
  }
  const newState = hasSuggestionsOverlay ? await BrowserSuggestions.closeSuggestions(state) : state
  return navigate(newState, newState.inputValue)
}

export const openOrRevealTab = async (state: BrowserViewState, url: string): Promise<BrowserViewState> => {
  const { iframeSrc, tabs } = state
  const index = tabs.findIndex((tab) => tab.iframeSrc === url)
  if (index !== -1) {
    const selected = await BrowserTabCommands.selectTab(state, index)
    return BrowserTabs.updateTab({ ...selected, addressValueVersion: selected.addressValueVersion + 1 }, selected.browserViewId, { inputValue: url })
  }
  if (!iframeSrc) {
    return setUrl(state, url)
  }
  return BrowserTabCommands.openTab(state, url, 'foreground-tab')
}

export const handleWillNavigate = async (state: BrowserViewState, browserViewId: unknown, value?: unknown): Promise<BrowserViewState> => {
  const [actualBrowserViewId, url] = BrowserTabs.parseWebContentsEvent(state, browserViewId, value)
  const clearedState = await BrowserOverlay.removeLoginChallenges(state, (challenge) => Number(challenge.browserViewId) === actualBrowserViewId)
  return BrowserTabs.updateTab(clearedState, actualBrowserViewId, {
    favicon: '',
    iframeSrc: SimpleBrowserNewTabPage.toDisplayUrl(String(url)),
    isAudioPlaying: false,
    isLoading: true,
  })
}

const shouldPreserveAddress = async (state: BrowserViewState, actualBrowserViewId: number, isFocused: boolean | undefined): Promise<boolean> => {
  const { browserViewId, isLoading, uid } = state
  if (actualBrowserViewId !== browserViewId || isLoading || isFocused || (await BrowserHost.getFocusKey()) !== FocusKey.FocusSimpleBrowserInput) {
    return false
  }
  return BrowserHost.isFocusedInstance(uid)
}

export const handleDidNavigate = async (state: BrowserViewState, browserViewId: unknown, value?: unknown): Promise<BrowserViewState> => {
  const { addressValueVersion, browserViewId: selectedBrowserViewId, history: oldHistory, inputValue, tabs, uid } = state
  const [actualBrowserViewId, rawUrl] = BrowserTabs.parseWebContentsEvent(state, browserViewId, value)
  const url = String(rawUrl)
  const displayUrl = SimpleBrowserNewTabPage.toDisplayUrl(url)
  const { canGoBack, canGoForward, isFocused, url: currentUrl } = await ElectronWebContentsViewFunctions.getStats(actualBrowserViewId)
  if (currentUrl && currentUrl !== url) {
    return state
  }
  const isSelected = actualBrowserViewId === selectedBrowserViewId
  const tab = tabs.find((candidate) => candidate.browserViewId === actualBrowserViewId)
  if (isSelected && tab?.pageSnapshot && BrowserVisibility.isVisible(uid)) {
    await ElectronWebContentsViewFunctions.show(actualBrowserViewId)
    if ((await BrowserHost.getFocusKey()) === FocusKey.FocusSimpleBrowser) {
      await ElectronWebContentsViewFunctions.focus(actualBrowserViewId)
    }
  }
  const preserveAddress = await shouldPreserveAddress(state, actualBrowserViewId, isFocused)
  const newState = BrowserTabs.updateTab(state, actualBrowserViewId, {
    canGoBack,
    canGoForward,
    iframeSrc: displayUrl,
    inputValue: preserveAddress ? inputValue : displayUrl,
    isLoading: false,
    pageSnapshot: undefined,
  })
  const history = await BrowserHistory.record(url)
  const stateWithHistory: BrowserViewState = {
    ...newState,
    addressValueVersion: addressValueVersion + (isSelected ? 1 : 0),
    history: history || oldHistory,
  }
  return isSelected ? BrowserFind.refreshFind(stateWithHistory) : stateWithHistory
}

export const handleDidNavigationCancel = async (state: BrowserViewState, browserViewId: unknown): Promise<BrowserViewState> => {
  const { browserViewId: selectedBrowserViewId, tabs, uid } = state
  const [actualBrowserViewId] = BrowserTabs.parseWebContentsEvent(state, browserViewId)
  const tab = tabs.find((candidate) => candidate.browserViewId === actualBrowserViewId)
  if (actualBrowserViewId === selectedBrowserViewId && tab?.pageSnapshot && BrowserVisibility.isVisible(uid)) {
    await ElectronWebContentsViewFunctions.show(actualBrowserViewId)
  }
  return BrowserTabs.updateTab(state, actualBrowserViewId, {
    isLoading: false,
    pageSnapshot: undefined,
  })
}

export const handleTitleUpdated = async (state: BrowserViewState, browserViewId: unknown, value?: unknown): Promise<BrowserViewState> => {
  const { browserViewId: selectedBrowserViewId, uid } = state
  const [actualBrowserViewId, rawTitle] = BrowserTabs.parseWebContentsEvent(state, browserViewId, value)
  const title = typeof rawTitle === 'string' ? rawTitle : ''
  const newState = BrowserTabs.updateTab(state, actualBrowserViewId, { title: title || 'New Tab' })
  if (actualBrowserViewId === selectedBrowserViewId) {
    await BrowserHost.emitTitleUpdated(uid, title)
  }
  return newState
}

export const handlePageFaviconUpdated = (state: BrowserViewState, browserViewId: unknown, favicons?: unknown): BrowserViewState => {
  const { tabs, visitedSites: oldVisitedSites } = state
  const [actualBrowserViewId, actualFavicons] = BrowserTabs.parseWebContentsEvent(state, browserViewId, favicons)
  const faviconData: unknown = Array.isArray(actualFavicons) ? actualFavicons[0] || '' : ''
  const tab = tabs.find((candidate) => candidate.browserViewId === actualBrowserViewId)
  if (!tab) {
    return state
  }
  const favicon = SimpleBrowserFavicon.create(faviconData)
  if (tab.favicon !== favicon) {
    SimpleBrowserFavicon.dispose(tab.favicon)
  }
  const faviconUrl = SimpleBrowserFavicon.getSource(faviconData)
  const newState = BrowserTabs.updateTab(state, actualBrowserViewId, { favicon, faviconUrl })
  const visitedSites = BrowserVisitedSites.add(oldVisitedSites, tab.iframeSrc, faviconUrl)
  if (visitedSites === oldVisitedSites) {
    return newState
  }
  void BrowserVisitedSites.save(visitedSites)
  return {
    ...newState,
    visitedSites,
  }
}

export const handleAudioStateChanged = (state: BrowserViewState, browserViewId: unknown, audible?: unknown): BrowserViewState => {
  const [actualBrowserViewId, isAudioPlaying] = BrowserTabs.parseWebContentsEvent(state, browserViewId, audible)
  return BrowserTabs.updateTab(state, actualBrowserViewId, { isAudioPlaying: Boolean(isAudioPlaying) })
}

export const handleDownloadStateChanged = (
  state: BrowserViewState,
  browserViewId: unknown,
  downloadId: unknown,
  status?: unknown,
): BrowserViewState => {
  const { downloadStates: oldDownloadStates, tabs } = state
  const [actualBrowserViewId, rawDownloadId] = BrowserTabs.parseWebContentsEvent(state, browserViewId, downloadId)
  const isDownloadId = typeof rawDownloadId === 'string' || typeof rawDownloadId === 'number'
  const actualDownloadId = isDownloadId && rawDownloadId ? String(rawDownloadId) : ''
  if (!actualDownloadId || tabs.every((tab) => tab.browserViewId !== actualBrowserViewId)) {
    return state
  }
  if (status === 'started') {
    return { ...state, downloadStates: { ...oldDownloadStates, [actualDownloadId]: 'downloading' } }
  }
  if (oldDownloadStates[actualDownloadId] !== 'downloading') {
    return state
  }
  const downloadStates: Record<string, DownloadStatus> = { ...oldDownloadStates }
  delete downloadStates[actualDownloadId]
  if (status === 'completed') {
    downloadStates.completed = 'completed'
  }
  return { ...state, downloadStates }
}

export const handleFaviconError = (state: BrowserViewState, index: unknown, src: string): BrowserViewState => {
  const { tabs } = state
  const tab = getItemAtIndex(tabs, Number(index))
  if (!tab || tab.favicon !== src) {
    return state
  }
  return BrowserTabs.updateTab(state, tab.browserViewId, { favicon: '' })
}
