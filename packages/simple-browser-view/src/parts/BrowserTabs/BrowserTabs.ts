import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as ExtensionViewUrl from '../ExtensionViewUrl/ExtensionViewUrl.ts'
import * as HtmlPreviewUrl from '../HtmlPreviewUrl/HtmlPreviewUrl.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'

export const navigationHeaderHeight = 30
export const tabsHeaderHeight = 35

// Platform ids from @lvce-editor/constants PlatformType.
const platformWeb = 1
const platformRemote = 3

const httpUrlRegex = /^https?:\/\//i

export const isHttpUrl = (url: unknown): boolean => typeof url === 'string' && httpUrlRegex.test(url)

// Web and remote builds have no native views; http pages are shown in iframes instead.
export const useIframe = (platform: number): boolean => platform === platformWeb || platform === platformRemote

export const getHeaderHeight = (tabsEnabled: boolean): number => navigationHeaderHeight + (tabsEnabled ? tabsHeaderHeight : 0)

export type BrowserTabOptions = Partial<BrowserTab>

export const createTab = (options: BrowserTabOptions): BrowserTab => {
  const {
    browserViewId = 0,
    canGoBack = false,
    canGoForward = false,
    favicon = '',
    faviconUrl = favicon,
    iframeSrc = '',
    inputValue = '',
    isAudioPlaying = false,
    isLoading = false,
    muted = false,
    pageSnapshot,
    previewUid,
    title,
    zoomLevel = 0,
  } = options
  return {
    browserViewId,
    canGoBack,
    canGoForward,
    favicon,
    faviconUrl,
    iframeSrc,
    inputValue,
    isAudioPlaying,
    isLoading,
    muted,
    pageSnapshot,
    previewUid,
    title: title || 'New Tab',
    zoomLevel,
  }
}

export const isHistoryTab = (tab: BrowserTab | undefined): boolean => SimpleBrowserUrl.isHistoryUrl(tab?.iframeSrc)

export const isPreviewUrl = (url: unknown, platform: number): boolean =>
  (useIframe(platform) && isHttpUrl(url)) || HtmlPreviewUrl.isHtmlPreviewUrl(url) || ExtensionViewUrl.isExtensionViewUrl(url)

export const isPreviewTab = (tab: BrowserTab | undefined, platform: number): boolean => isPreviewUrl(tab?.iframeSrc, platform)

export const isSpecialTab = (tab: BrowserTab | undefined, platform: number): boolean => isHistoryTab(tab) || isPreviewTab(tab, platform)

export const isSpecialUri = (uri: string): boolean =>
  SimpleBrowserUrl.isHistoryUrl(uri) || HtmlPreviewUrl.isHtmlPreviewUrl(uri) || ExtensionViewUrl.isExtensionViewUrl(uri)

export const createPreviewTab = (url: string): BrowserTab => createTab({ iframeSrc: url, inputValue: url, title: 'HTML Preview' })

export const createHistoryTab = (): BrowserTab =>
  createTab({
    browserViewId: 0,
    iframeSrc: SimpleBrowserUrl.simpleBrowserHistoryUrl,
    inputValue: SimpleBrowserUrl.simpleBrowserHistoryUrl,
    title: 'History',
  })

export const isValidTabIndex = (tabs: readonly BrowserTab[], index: unknown): boolean => {
  const tabIndex = Number(index)
  return Number.isSafeInteger(tabIndex) && tabIndex >= 0 && tabIndex < tabs.length
}

// Updates the tab owning `browserViewId` (or the selected tab for id 0); the selected tab is mirrored onto the state.
export const updateTab = (state: BrowserViewState, browserViewId: number, updates: Partial<BrowserTab>): BrowserViewState => {
  const { selectedTabIndex, tabs } = state
  if (tabs.length === 0) {
    return { ...state, ...updates }
  }
  const tabIndex = browserViewId ? tabs.findIndex((tab) => tab.browserViewId === browserViewId) : selectedTabIndex
  if (tabIndex === -1) {
    return state
  }
  const newTabs = tabs.with(tabIndex, { ...tabs[tabIndex], ...updates })
  if (tabIndex !== selectedTabIndex) {
    return { ...state, tabs: newTabs }
  }
  return {
    ...state,
    ...updates,
    tabs: newTabs,
  }
}

export const activateTab = (state: BrowserViewState, tabs: readonly BrowserTab[], selectedTabIndex: number): BrowserViewState => {
  const tab = tabs[selectedTabIndex]
  return {
    ...state,
    browserViewId: tab.browserViewId,
    canGoBack: tab.canGoBack,
    canGoForward: tab.canGoForward,
    iframeSrc: tab.iframeSrc,
    inputValue: tab.inputValue,
    isAudioPlaying: tab.isAudioPlaying,
    isLoading: tab.isLoading,
    muted: tab.muted,
    selectedTabIndex,
    tabs,
    title: tab.title,
    zoomLevel: tab.zoomLevel,
  }
}

const numericIdRegex = /^\d+$/

// Native view events either carry the view id first, or (legacy) only the value for the selected view.
export const parseWebContentsEvent = (state: BrowserViewState, browserViewId: unknown, value?: unknown): readonly [number, unknown] => {
  if (typeof browserViewId === 'number' || (typeof browserViewId === 'string' && numericIdRegex.test(browserViewId))) {
    return [Number(browserViewId), value]
  }
  const { browserViewId: selectedBrowserViewId } = state
  return [selectedBrowserViewId, browserViewId]
}

export const setChildTitle = (state: BrowserViewState, childUid: number, title: string): BrowserViewState => {
  const { selectedTabIndex, tabs } = state
  const tabIndex = tabs.findIndex((tab) => tab.previewUid === childUid)
  if (tabIndex === -1) {
    return state
  }
  const tabTitle = title || 'HTML Preview'
  const newTabs = tabs.with(tabIndex, { ...tabs[tabIndex], title: tabTitle })
  if (tabIndex !== selectedTabIndex) {
    return { ...state, tabs: newTabs }
  }
  return { ...state, tabs: newTabs, title: tabTitle }
}
