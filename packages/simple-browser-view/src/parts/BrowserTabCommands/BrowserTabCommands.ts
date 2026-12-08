import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { ClosedTab } from '../ClosedTab/ClosedTab.ts'
import type { PageSnapshot } from '../PageSnapshot/PageSnapshot.ts'
import * as BrowserFind from '../BrowserFind/BrowserFind.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserOverlay from '../BrowserOverlay/BrowserOverlay.ts'
import * as BrowserPreview from '../BrowserPreview/BrowserPreview.ts'
import * as BrowserSuggestionRequests from '../BrowserSuggestionRequests/BrowserSuggestionRequests.ts'
import * as BrowserSuggestions from '../BrowserSuggestions/BrowserSuggestions.ts'
import * as BrowserTabDrag from '../BrowserTabDrag/BrowserTabDrag.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as ElectronWebContentsView from '../ElectronWebContentsView/ElectronWebContentsView.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as ExtensionViewUrl from '../ExtensionViewUrl/ExtensionViewUrl.ts'
import * as HtmlPreviewUrl from '../HtmlPreviewUrl/HtmlPreviewUrl.ts'
import * as Preferences from '../Preferences/Preferences.ts'
import * as SimpleBrowserFavicon from '../SimpleBrowserFavicon/SimpleBrowserFavicon.ts'
import * as SimpleBrowserNewTabPage from '../SimpleBrowserNewTabPage/SimpleBrowserNewTabPage.ts'
import * as SimpleBrowserPageSnapshot from '../SimpleBrowserPageSnapshot/SimpleBrowserPageSnapshot.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'

export type Disposition = 'background-tab' | 'foreground-tab'

interface TabDeactivation {
  readonly pageSnapshot?: PageSnapshot | undefined
  readonly shouldUnload: boolean
}

// Matches FocusSimpleBrowser in the renderer worker WhenExpression.
const focusSimpleBrowser = 37

const closeSuggestionsIfOpen = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay } = state
  return hasSuggestionsOverlay ? BrowserSuggestions.closeSuggestions(state) : state
}

const showAndFocusSelectedTab = async (selectedTab: BrowserTab): Promise<void> => {
  if (!selectedTab.browserViewId || selectedTab.pageSnapshot || BrowserTabs.isHistoryTab(selectedTab)) {
    return
  }
  await ElectronWebContentsViewFunctions.show(selectedTab.browserViewId)
  await ElectronWebContentsViewFunctions.focus(selectedTab.browserViewId)
}

export const createUnloadedTab = async (state: BrowserViewState): Promise<BrowserTab> => {
  const { fallThroughKeyBindings, headerHeight, height, width, x, y } = state
  const browserViewId = await ElectronWebContentsView.createWebContentsView(0, fallThroughKeyBindings)
  await ElectronWebContentsViewFunctions.hide(browserViewId)
  await ElectronWebContentsViewFunctions.resizeWebContentsView(browserViewId, x, y + headerHeight, width, height - headerHeight)
  return BrowserTabs.createTab({ browserViewId })
}

const createEmptyTab = (): BrowserTab => {
  return BrowserTabs.createTab({})
}

export const createExtensionViewTab = async (url: string): Promise<BrowserTab> => {
  const view = await BrowserHost.getExtensionView(ExtensionViewUrl.decode(url))
  if (!view) {
    throw new Error(`Extension view not found: ${url}`)
  }
  return BrowserTabs.createTab({ iframeSrc: url, inputValue: url, title: view.title })
}

export const getNewTabUrl = async (state: BrowserViewState): Promise<string> => {
  const { chromeTheme, suggestionsEnabled } = state
  const colorThemeCss = chromeTheme === 'inherit' ? await BrowserHost.getColorThemeCss() : ''
  return SimpleBrowserNewTabPage.getUrl(colorThemeCss, suggestionsEnabled, chromeTheme)
}

export const updateNewTabPages = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { tabs } = state
  const newTabUrl = await getNewTabUrl(state)
  await Promise.all(
    tabs
      .filter((tab) => !tab.iframeSrc && tab.browserViewId)
      .map((tab) => ElectronWebContentsViewFunctions.setIframeSrc(tab.browserViewId, newTabUrl)),
  )
  return state
}

export const handleColorThemeChanged = updateNewTabPages

const navigateInBackground = (browserViewId: number, iframeSrc: string): void => {
  void ElectronWebContentsViewFunctions.setIframeSrc(browserViewId, iframeSrc)
}

export const materializeTab = async (state: BrowserViewState, tab: BrowserTab): Promise<BrowserTab> => {
  const { platform } = state
  if (BrowserTabs.isPreviewTab(tab, platform)) {
    return BrowserPreview.materialize(state, tab)
  }
  if (BrowserTabs.isHistoryTab(tab) || !tab.iframeSrc) {
    return tab
  }
  const createdTab = await createUnloadedTab(state)
  navigateInBackground(createdTab.browserViewId, tab.iframeSrc)
  return {
    ...tab,
    browserViewId: createdTab.browserViewId,
    isLoading: true,
  }
}

const prepareTabDeactivation = async (state: BrowserViewState, tab: BrowserTab | undefined): Promise<TabDeactivation> => {
  const { unloadTabs } = state
  if (!tab || !unloadTabs || !tab.browserViewId || tab.isAudioPlaying || tab.muted) {
    return { shouldUnload: false }
  }
  if (tab.pageSnapshot) {
    return { pageSnapshot: tab.pageSnapshot, shouldUnload: true }
  }
  try {
    const pageSnapshot = await SimpleBrowserPageSnapshot.capture(tab.browserViewId)
    return { pageSnapshot, shouldUnload: true }
  } catch (error) {
    console.error('[simple-browser-view] Failed to capture Simple Browser tab snapshot', error)
    return { shouldUnload: false }
  }
}

export const switchToTab = async (
  state: BrowserViewState,
  initialTabs: readonly BrowserTab[],
  selectedTabIndex: number,
): Promise<BrowserViewState> => {
  const { selectedTabIndex: oldSelectedTabIndex, tabs: oldTabs } = state
  const previousTab = oldTabs[oldSelectedTabIndex]
  const currentState = await BrowserFind.closeFind({ ...state, tabs: initialTabs }, false)
  const { browserViewId: currentBrowserViewId, uid } = currentState
  BrowserSuggestionRequests.cancel(uid)
  const oldTabIndex = initialTabs.indexOf(previousTab)
  const oldTab = initialTabs[oldTabIndex] as BrowserTab | undefined
  const oldBrowserViewId = oldTab?.browserViewId || currentBrowserViewId
  const deactivationPromise = prepareTabDeactivation(currentState, oldTab)
  let tabs = initialTabs
  let selectedTab = tabs[selectedTabIndex]
  if (!selectedTab.browserViewId) {
    selectedTab = await materializeTab(currentState, selectedTab)
    tabs = tabs.with(selectedTabIndex, selectedTab)
  }
  const shouldShowSelectedTab = Boolean(selectedTab.browserViewId) && !selectedTab.pageSnapshot && !BrowserTabs.isHistoryTab(selectedTab)
  if (shouldShowSelectedTab) {
    await ElectronWebContentsViewFunctions.show(selectedTab.browserViewId)
  }
  const deactivation = await deactivationPromise
  if (oldBrowserViewId) {
    if (oldTab && deactivation.shouldUnload) {
      await ElectronWebContentsView.disposeWebContentsView(oldBrowserViewId)
      tabs = tabs.with(oldTabIndex, {
        ...oldTab,
        browserViewId: 0,
        isLoading: false,
        pageSnapshot: deactivation.pageSnapshot,
      })
    } else {
      await ElectronWebContentsViewFunctions.hide(oldBrowserViewId)
    }
  }
  if (shouldShowSelectedTab) {
    await ElectronWebContentsViewFunctions.focus(selectedTab.browserViewId)
  }
  return BrowserTabs.activateTab(currentState, tabs, selectedTabIndex)
}

export const createNewTab = async (
  state: BrowserViewState,
  focusAddress: boolean = true,
  requiresNativeView: boolean = false,
): Promise<BrowserViewState> => {
  const { tabsEnabled } = state
  if (!tabsEnabled) {
    return state
  }
  const currentState = await closeSuggestionsIfOpen(state)
  const tab = requiresNativeView ? await createUnloadedTab(currentState) : createEmptyTab()
  const newState = await switchToTab(currentState, [...currentState.tabs, tab], currentState.tabs.length)
  if (!focusAddress) {
    return newState
  }
  if (!BrowserTabs.useIframe(newState.platform)) {
    await BrowserHost.focusWindow()
  }
  return { ...newState, focusAddressVersion: newState.focusAddressVersion + 1 }
}

const createDuplicateBaseTab = async (state: BrowserViewState, sourceTab: BrowserTab): Promise<BrowserTab> => {
  const { platform } = state
  if (BrowserTabs.isPreviewTab(sourceTab, platform)) {
    return BrowserTabs.createPreviewTab(sourceTab.iframeSrc)
  }
  if (BrowserTabs.isHistoryTab(sourceTab)) {
    return BrowserTabs.createHistoryTab()
  }
  if (sourceTab.iframeSrc) {
    return createUnloadedTab(state)
  }
  return createEmptyTab()
}

export const duplicateTab = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { platform, tabs: oldTabs, tabsEnabled } = state
  if (!tabsEnabled || !BrowserTabs.isValidTabIndex(oldTabs, index)) {
    return state
  }
  const tabIndex = Number(index)
  const currentState = await closeSuggestionsIfOpen(state)
  const sourceTab = currentState.tabs[tabIndex]
  const emptyTab = await createDuplicateBaseTab(currentState, sourceTab)
  const isSpecial = BrowserTabs.isSpecialTab(sourceTab, platform)
  const tab: BrowserTab = {
    ...emptyTab,
    iframeSrc: sourceTab.iframeSrc,
    inputValue: sourceTab.inputValue,
    isLoading: Boolean(sourceTab.iframeSrc) && !isSpecial,
    title: sourceTab.title,
  }
  if (tab.iframeSrc && !BrowserTabs.isSpecialTab(tab, platform)) {
    navigateInBackground(tab.browserViewId, tab.iframeSrc)
  }
  const tabs = currentState.tabs.toSpliced(tabIndex + 1, 0, tab)
  const newState = await switchToTab(currentState, tabs, tabIndex + 1)
  return tab.iframeSrc ? newState : { ...newState, focusAddressVersion: newState.focusAddressVersion + 1 }
}

export const muteTab = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { platform, tabs } = state
  if (!BrowserTabs.isValidTabIndex(tabs, index)) {
    return state
  }
  const tab = tabs[Number(index)]
  if (BrowserTabs.isSpecialTab(tab, platform)) {
    return state
  }
  const muted = !tab.muted
  await ElectronWebContentsViewFunctions.setAudioMuted(tab.browserViewId, muted)
  return BrowserTabs.updateTab(state, tab.browserViewId, { muted })
}

export const reloadTab = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { platform, tabs } = state
  if (!BrowserTabs.isValidTabIndex(tabs, index)) {
    return state
  }
  const tab = tabs[Number(index)]
  if (BrowserTabs.isPreviewTab(tab, platform)) {
    if (!ExtensionViewUrl.isExtensionViewUrl(tab.iframeSrc)) {
      await BrowserPreview.reload(tab)
    }
    return state
  }
  if (BrowserTabs.isSpecialTab(tab, platform)) {
    return state
  }
  await ElectronWebContentsViewFunctions.reload(tab.browserViewId)
  return BrowserTabs.updateTab(state, tab.browserViewId, { isLoading: true })
}

const createSpecialTab = async (url: string): Promise<BrowserTab> => {
  if (HtmlPreviewUrl.isHtmlPreviewUrl(url)) {
    return BrowserTabs.createPreviewTab(url)
  }
  if (ExtensionViewUrl.isExtensionViewUrl(url)) {
    return createExtensionViewTab(url)
  }
  if (SimpleBrowserUrl.isHistoryUrl(url)) {
    return BrowserTabs.createHistoryTab()
  }
  return BrowserTabs.createTab({ iframeSrc: url, inputValue: url, title: new URL(url).host })
}

export const openTab = async (state: BrowserViewState, url: string, disposition: Disposition): Promise<BrowserViewState> => {
  const currentState = await closeSuggestionsIfOpen(state)
  const { platform, tabs: currentTabs, unloadTabs } = currentState
  if (BrowserTabs.isSpecialUri(url) || BrowserTabs.isPreviewUrl(url, platform)) {
    const tab = await createSpecialTab(url)
    const tabs = [...currentTabs, tab]
    if (disposition === 'background-tab') {
      return { ...currentState, tabs }
    }
    return switchToTab(currentState, tabs, currentTabs.length)
  }
  if (disposition === 'background-tab' && unloadTabs) {
    const tab = BrowserTabs.createTab({ browserViewId: 0, iframeSrc: url, inputValue: url })
    return { ...currentState, tabs: [...currentTabs, tab] }
  }
  const emptyTab = await createUnloadedTab(currentState)
  const tab: BrowserTab = {
    ...emptyTab,
    iframeSrc: url,
    inputValue: url,
    isLoading: true,
  }
  navigateInBackground(tab.browserViewId, url)
  const tabs = [...currentTabs, tab]
  if (disposition === 'background-tab') {
    return { ...currentState, tabs }
  }
  return switchToTab(currentState, tabs, currentTabs.length)
}

export const handleWindowOpen = async (
  state: BrowserViewState,
  browserViewId: unknown,
  childBrowserViewId: unknown,
  url: string,
  disposition: Disposition,
): Promise<BrowserViewState> => {
  const { tabs: oldTabs, tabsEnabled } = state
  const ownsWebContentsView = oldTabs.some((tab) => tab.browserViewId === Number(browserViewId))
  if (!ownsWebContentsView) {
    return state
  }
  await ElectronWebContentsView.adoptWebContentsView()
  const openExternalLinks = (await Preferences.get('simpleBrowser.openExternalLinks')) === 'externalBrowser'
  const childId = Number(childBrowserViewId)
  if (openExternalLinks || !tabsEnabled) {
    await ElectronWebContentsView.disposeWebContentsView(childId)
    await BrowserHost.execute('Open.openExternal', url)
    return state
  }
  const currentState = await closeSuggestionsIfOpen(state)
  const { browserViewId: currentBrowserViewId, fallThroughKeyBindings, headerHeight, height, tabs: currentTabs, width, x, y } = currentState
  await ElectronWebContentsViewFunctions.setFallthroughKeyBindings(childId, fallThroughKeyBindings)
  await ElectronWebContentsViewFunctions.resizeWebContentsView(childId, x, y + headerHeight, width, height - headerHeight)
  const tab = BrowserTabs.createTab({ browserViewId: childId, iframeSrc: url, inputValue: url, isLoading: true })
  const tabs = [...currentTabs, tab]
  if (disposition === 'background-tab') {
    await ElectronWebContentsViewFunctions.hide(childId)
    if (currentBrowserViewId === Number(browserViewId) && (await BrowserHost.getFocusKey()) === focusSimpleBrowser) {
      await ElectronWebContentsViewFunctions.focus(currentBrowserViewId)
    }
    return { ...currentState, tabs }
  }
  return switchToTab(currentState, tabs, currentTabs.length)
}

export const selectTab = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { selectedTabIndex: oldSelectedTabIndex, tabs } = state
  const selectedTabIndex = Number(index)
  if (selectedTabIndex === oldSelectedTabIndex || !BrowserTabs.isValidTabIndex(tabs, selectedTabIndex)) {
    return state
  }
  const newState = await closeSuggestionsIfOpen(state)
  return switchToTab(newState, newState.tabs, selectedTabIndex)
}

export const handleTabPointerDown = async (state: BrowserViewState, index: unknown, button: number): Promise<BrowserViewState> => {
  const newState = await BrowserOverlay.hideTabHover(BrowserTabDrag.resetTabDrag(state))
  if (button !== 0) {
    return newState
  }
  const selectedState = await selectTab(newState, index)
  return BrowserTabDrag.stageTabDrag(selectedState, index, button)
}

export const focusNextTab = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { selectedTabIndex, tabs } = state
  if (tabs.length === 0) {
    return state
  }
  return selectTab(state, (selectedTabIndex + 1) % tabs.length)
}

export const focusPreviousTab = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { selectedTabIndex, tabs } = state
  if (tabs.length === 0) {
    return state
  }
  return selectTab(state, (selectedTabIndex - 1 + tabs.length) % tabs.length)
}

const disposeTabResources = async (tab: BrowserTab, disposeWebContentsView: boolean): Promise<void> => {
  if (disposeWebContentsView && tab.browserViewId) {
    await ElectronWebContentsView.disposeWebContentsView(tab.browserViewId)
  }
  SimpleBrowserFavicon.dispose(tab.favicon)
}

const closeLastTab = async (closedState: BrowserViewState, tab: BrowserTab, disposeWebContentsView: boolean): Promise<BrowserViewState> => {
  const replacement = createEmptyTab()
  await disposeTabResources(tab, disposeWebContentsView)
  const newState = BrowserTabs.activateTab(closedState, [replacement], 0)
  return { ...newState, focusAddressVersion: newState.focusAddressVersion + 1 }
}

const activateRemainingTab = async (
  closedState: BrowserViewState,
  materializeState: BrowserViewState,
  remainingTabs: readonly BrowserTab[],
  selectedTabIndex: number,
): Promise<BrowserViewState> => {
  let tabs = remainingTabs
  let selectedTab = tabs[selectedTabIndex]
  if (!selectedTab.browserViewId) {
    selectedTab = await materializeTab(materializeState, selectedTab)
    tabs = tabs.with(selectedTabIndex, selectedTab)
  }
  await showAndFocusSelectedTab(selectedTab)
  return BrowserTabs.activateTab(closedState, tabs, selectedTabIndex)
}

const getSelectedIndexAfterClose = (selectedTabIndex: number, tabIndex: number, remainingCount: number): number => {
  if (tabIndex === selectedTabIndex) {
    return Math.min(tabIndex, remainingCount - 1)
  }
  return tabIndex < selectedTabIndex ? selectedTabIndex - 1 : selectedTabIndex
}

const closeTabInternal = async (state: BrowserViewState, index: unknown, disposeWebContentsView: boolean): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay, selectedTabIndex: oldSelectedTabIndex, tabs: oldTabs, tabsEnabled, uid } = state
  if (!tabsEnabled || !BrowserTabs.isValidTabIndex(oldTabs, index)) {
    return state
  }
  const tabIndex = Number(index)
  const wasSelected = tabIndex === oldSelectedTabIndex
  if (wasSelected) {
    BrowserSuggestionRequests.cancel(uid)
  }
  const suggestionState = wasSelected && hasSuggestionsOverlay ? await BrowserSuggestions.closeSuggestions(state) : state
  const tab = suggestionState.tabs[tabIndex]
  const currentState = await BrowserOverlay.removeLoginChallenges(
    suggestionState,
    (challenge) => Number(challenge.browserViewId) === tab.browserViewId,
  )
  await BrowserPreview.dispose(tab)
  const closedTab: ClosedTab = { iframeSrc: tab.iframeSrc, index: tabIndex, title: tab.title }
  const closedState: BrowserViewState = { ...currentState, closedTabs: [...currentState.closedTabs, closedTab] }
  if (currentState.tabs.length === 1) {
    return closeLastTab(closedState, tab, disposeWebContentsView)
  }
  const tabs = currentState.tabs.toSpliced(tabIndex, 1)
  const selectedTabIndex = getSelectedIndexAfterClose(currentState.selectedTabIndex, tabIndex, tabs.length)
  await disposeTabResources(tab, disposeWebContentsView)
  if (!wasSelected) {
    return { ...closedState, selectedTabIndex, tabs }
  }
  return activateRemainingTab(closedState, currentState, tabs, selectedTabIndex)
}

export const closeTab = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  return closeTabInternal(state, index, true)
}

export const closeCurrentTab = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { selectedTabIndex } = state
  return closeTab(state, selectedTabIndex)
}

export const handleBrowserViewDestroyed = async (state: BrowserViewState, browserViewId: unknown): Promise<BrowserViewState> => {
  const currentState = await BrowserOverlay.removeLoginChallenges(
    state,
    (challenge) => Number(challenge.browserViewId) === Number(browserViewId),
    false,
  )
  const tabIndex = currentState.tabs.findIndex((tab) => tab.browserViewId === Number(browserViewId))
  if (tabIndex === -1) {
    return currentState
  }
  const newState = await closeTabInternal(currentState, tabIndex, false)
  await ElectronWebContentsView.releaseWebContentsView()
  return newState
}

export const reopenClosedTab = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { closedTabs: oldClosedTabs, tabsEnabled } = state
  const closedTab = oldClosedTabs.at(-1)
  if (!tabsEnabled || !closedTab) {
    return state
  }
  const currentState = await closeSuggestionsIfOpen(state)
  const { closedTabs, tabs: currentTabs } = currentState
  const tab = BrowserTabs.createTab({ browserViewId: 0, iframeSrc: closedTab.iframeSrc, inputValue: closedTab.iframeSrc, title: closedTab.title })
  const index = Math.min(closedTab.index, currentTabs.length)
  const tabs = currentTabs.toSpliced(index, 0, tab)
  const newState = await switchToTab(currentState, tabs, index)
  return { ...newState, closedTabs: closedTabs.slice(0, -1) }
}

export const handleTabsPointerOver = (state: BrowserViewState, tabWidth: number): BrowserViewState => {
  const { tabs, tabWidth: oldTabWidth } = state
  if (oldTabWidth !== undefined || tabs.length === 0 || !Number.isFinite(tabWidth) || tabWidth <= 0) {
    return state
  }
  // Freeze the rendered width: flex layout can be narrower than the space available to the view.
  return {
    ...state,
    tabWidth,
  }
}

export const handleTabsPointerOut = (state: BrowserViewState, eventX: number, eventY: number): BrowserViewState => {
  const { tabWidth, width, x, y } = state
  if (!Number.isFinite(eventX) || !Number.isFinite(eventY) || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(width)) {
    return state
  }
  if (eventX >= x && eventX < x + width && eventY >= y && eventY < y + BrowserTabs.tabsHeaderHeight) {
    return state
  }
  if (tabWidth === undefined) {
    return state
  }
  return {
    ...state,
    tabWidth: undefined,
  }
}

const closeTabsByIndex = async (state: BrowserViewState, indexes: readonly number[], preferredTabIndex: number): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay, selectedTabIndex: oldSelectedTabIndex, tabsEnabled, uid } = state
  if (!tabsEnabled || indexes.length === 0) {
    return state
  }
  const indexesToClose = new Set(indexes)
  const selectedTabWillClose = indexesToClose.has(oldSelectedTabIndex)
  if (selectedTabWillClose) {
    BrowserSuggestionRequests.cancel(uid)
  }
  const suggestionState = selectedTabWillClose && hasSuggestionsOverlay ? await BrowserSuggestions.closeSuggestions(state) : state
  const closingBrowserViewIds = new Set(indexes.map((index) => suggestionState.tabs[index]?.browserViewId).filter(Boolean))
  const currentState = await BrowserOverlay.removeLoginChallenges(suggestionState, (challenge) =>
    closingBrowserViewIds.has(challenge.browserViewId ?? 0),
  )
  const { tabs: currentTabs } = currentState
  const preferredTab = currentTabs[preferredTabIndex]
  const tabsToClose = currentTabs.filter((_tab, index) => indexesToClose.has(index))
  const closedTabs: readonly ClosedTab[] = [
    ...currentState.closedTabs,
    // Store positions as if the tabs were closed one at a time from left to right.
    ...indexes.map((index, offset) => ({ iframeSrc: currentTabs[index].iframeSrc, index: index - offset, title: currentTabs[index].title })),
  ]
  const closedState: BrowserViewState = { ...currentState, closedTabs }
  const remainingTabs = currentTabs.filter((_tab, index) => !indexesToClose.has(index))
  await Promise.all(tabsToClose.filter((tab) => tab.browserViewId).map((tab) => ElectronWebContentsView.disposeWebContentsView(tab.browserViewId)))
  await Promise.all(tabsToClose.map(BrowserPreview.dispose))
  for (const tab of tabsToClose) {
    SimpleBrowserFavicon.dispose(tab.favicon)
  }
  const retainedSelectedTabIndex = remainingTabs.indexOf(currentTabs[oldSelectedTabIndex])
  if (retainedSelectedTabIndex !== -1) {
    return {
      ...closedState,
      selectedTabIndex: retainedSelectedTabIndex,
      tabs: remainingTabs,
    }
  }
  const selectedTabIndex = Math.max(0, remainingTabs.indexOf(preferredTab))
  return activateRemainingTab(closedState, currentState, remainingTabs, selectedTabIndex)
}

const range = (start: number, end: number): readonly number[] => Array.from({ length: Math.max(0, end - start) }, (_, index) => start + index)

export const closeTabsToTheLeft = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { tabs } = state
  const tabIndex = Number(index)
  if (tabIndex === 0 || !BrowserTabs.isValidTabIndex(tabs, tabIndex)) {
    return state
  }
  return closeTabsByIndex(state, range(0, tabIndex), tabIndex)
}

export const closeTabsToTheRight = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { tabs } = state
  const tabIndex = Number(index)
  if (tabIndex === tabs.length - 1 || !BrowserTabs.isValidTabIndex(tabs, tabIndex)) {
    return state
  }
  return closeTabsByIndex(state, range(tabIndex + 1, tabs.length), tabIndex)
}

export const closeOtherTabs = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { tabs } = state
  const tabIndex = Number(index)
  if (tabs.length === 1 || !BrowserTabs.isValidTabIndex(tabs, tabIndex)) {
    return state
  }
  const indexes = range(0, tabs.length).filter((otherIndex) => otherIndex !== tabIndex)
  return closeTabsByIndex(state, indexes, tabIndex)
}
