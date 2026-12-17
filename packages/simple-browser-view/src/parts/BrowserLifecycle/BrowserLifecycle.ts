import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { AddressSelection } from '../GetAddressSelection/GetAddressSelection.ts'
import * as BrowserFind from '../BrowserFind/BrowserFind.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserOverlay from '../BrowserOverlay/BrowserOverlay.ts'
import * as BrowserPreferences from '../BrowserPreferences/BrowserPreferences.ts'
import * as BrowserPreview from '../BrowserPreview/BrowserPreview.ts'
import * as BrowserResize from '../BrowserResize/BrowserResize.ts'
import * as BrowserSuggestionRequests from '../BrowserSuggestionRequests/BrowserSuggestionRequests.ts'
import * as BrowserSuggestions from '../BrowserSuggestions/BrowserSuggestions.ts'
import * as BrowserTabCommands from '../BrowserTabCommands/BrowserTabCommands.ts'
import * as BrowserTabDrag from '../BrowserTabDrag/BrowserTabDrag.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as BrowserViewStates from '../BrowserViewStates/BrowserViewStates.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'
import * as ElectronWebContentsView from '../ElectronWebContentsView/ElectronWebContentsView.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as SharedProcess from '../SharedProcess/SharedProcess.ts'
import * as SimpleBrowserFavicon from '../SimpleBrowserFavicon/SimpleBrowserFavicon.ts'
import * as SimpleBrowserPageSnapshot from '../SimpleBrowserPageSnapshot/SimpleBrowserPageSnapshot.ts'
import * as SimpleBrowserSnapshot from '../SimpleBrowserSnapshot/SimpleBrowserSnapshot.ts'

const reportError = (message: string, error: unknown): void => {
  console.error(`[simple-browser-view] ${message}`, error)
}

const focusAfterFullWidth = async (newState: BrowserViewState): Promise<void> => {
  const { browserViewId, fullWidthAddressSelection, iframeSrc, platform, uid } = newState
  await BrowserVisibility.show(newState)
  // Showing the native page can finish after the command palette acquired focus.
  // Preserve an opening palette instead of stealing focus from it.
  if (!(await BrowserHost.shouldFocusAfterFullWidth(uid))) {
    return
  }
  if (fullWidthAddressSelection || !iframeSrc) {
    if (!BrowserTabs.useIframe(platform)) {
      await BrowserHost.focusWindow()
    }
    await BrowserHost.invokeRendererProcess('Window.focusBrowserAddress', uid, fullWidthAddressSelection)
    return
  }
  if (browserViewId) {
    await ElectronWebContentsViewFunctions.focus(browserViewId)
  }
}

const resetLoginFields = async (uid: number): Promise<void> => {
  await Promise.all([
    BrowserHost.invokeRendererProcess('Viewlet.setValueByName', uid, 'username', ''),
    BrowserHost.invokeRendererProcess('Viewlet.setValueByName', uid, 'password', ''),
    BrowserHost.invokeRendererProcess('Viewlet.focusElementByName', uid, 'username'),
  ])
}

const hideBehindFirstOverlay = async (oldState: BrowserViewState, newState: BrowserViewState): Promise<void> => {
  const { overlayIds: oldOverlayIds } = oldState
  const { browserViewId, overlayIds, selectedTabIndex, tabs } = newState
  const didShowFirstOverlay = oldOverlayIds.length === 0 && overlayIds.length > 0
  const selectedTab = tabs[selectedTabIndex] as BrowserTab | undefined
  if (!didShowFirstOverlay || !browserViewId || selectedTab?.pageSnapshot || BrowserTabs.isHistoryTab(selectedTab)) {
    return
  }
  try {
    await ElectronWebContentsViewFunctions.hide(browserViewId)
  } catch (error) {
    reportError('Failed to hide Simple Browser page', error)
  }
}

const applyLocalSuggestions = async (newState: BrowserViewState): Promise<void> => {
  const { inputValue, suggestionSessionId, uid } = newState
  try {
    // Queue the follow-up without waiting on the command that is currently rendering.
    await BrowserHost.executeViewletCommand(
      uid,
      'applySuggestions',
      uid,
      inputValue,
      [],
      BrowserSuggestions.getLocalSuggestions(newState, inputValue),
      suggestionSessionId,
    )
  } catch (error) {
    reportError('Failed to apply browser suggestions', error)
  }
}

// Side effects that must run after the renderer committed `newState`.
export const afterRender = async (oldState: BrowserViewState, newState: BrowserViewState): Promise<void> => {
  const { fullWidth, isDraggingTab, loginChallenges, selectedTabIndex, suggestionSessionId, tabs, uid } = newState
  if (oldState.isDraggingTab !== isDraggingTab) {
    await BrowserHost.setTabDragging(uid, isDraggingTab)
  }
  const oldLoginRequestId = oldState.loginChallenges[0]?.requestId
  const newLoginRequestId = loginChallenges[0]?.requestId
  if (newLoginRequestId && oldLoginRequestId !== newLoginRequestId) {
    await resetLoginFields(uid)
  }
  if (fullWidth && oldState.fullWidth !== fullWidth) {
    await focusAfterFullWidth(newState)
  }
  if (oldState.tabs !== tabs || oldState.selectedTabIndex !== selectedTabIndex || oldState.fullWidth !== fullWidth) {
    await BrowserHost.invokeRendererProcess('Window.revealBrowserTab', uid)
  }
  await hideBehindFirstOverlay(oldState, newState)
  if (suggestionSessionId && oldState.suggestionSessionId !== suggestionSessionId) {
    void applyLocalSuggestions(newState)
  }
}

export const dispose = async (state: BrowserViewState): Promise<void> => {
  const { browserViewId, findVisible, snapshot, tabs, uid } = state
  if (findVisible) {
    await SharedProcess.invoke('BrowserFind.stop', browserViewId)
  }
  BrowserSuggestionRequests.dispose(uid)
  await BrowserHost.disposeFullWidth(uid)
  BrowserVisibility.forget(uid)
  for (const tab of tabs) {
    SimpleBrowserFavicon.dispose(tab.favicon)
  }
  SimpleBrowserSnapshot.dispose(snapshot)
  await Promise.all([
    ...tabs.filter((tab) => tab.browserViewId).map((tab) => ElectronWebContentsView.disposeWebContentsView(tab.browserViewId)),
    ...tabs.map(BrowserPreview.dispose),
    BrowserHost.invokeRendererProcess('Viewlet.sendMultiple', [['Css.removeCssStyleSheet', SimpleBrowserPageSnapshot.getStyleSheetId(uid)]]),
  ])
}

export const prepareFullWidth = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay, overlayIds, selectedSuggestionIndex, suggestions, tabHover, uid } = state
  BrowserSuggestionRequests.cancel(uid)
  if (!hasSuggestionsOverlay && !tabHover && selectedSuggestionIndex === -1 && overlayIds.length === 0 && suggestions.length === 0) {
    return state
  }
  let next = state
  for (const overlayId of overlayIds) {
    next = await BrowserOverlay.hideOverlay(next, overlayId)
  }
  return { ...next, hasSuggestionsOverlay: false, selectedSuggestionIndex: -1, suggestions: [], tabHover: undefined }
}

export const setFullWidth = (state: BrowserViewState, fullWidth: boolean, addressSelection?: AddressSelection): BrowserViewState => {
  return { ...state, fullWidth, fullWidthAddressSelection: addressSelection }
}

export const toggleFullWidth = (state: BrowserViewState): BrowserViewState => {
  const { uid } = state
  void BrowserHost.execute('Layout.toggleSimpleBrowserFullWidth', uid)
  return state
}

const hasPreferenceChanges = (state: BrowserViewState, preferences: BrowserPreferences.BrowserPreferences): boolean => {
  const { audioIndicatorEnabled, chromeTheme, shortcuts, suggestionsEnabled, tabHoverEnabled, tabsEnabled, unloadTabs } = state
  return (
    preferences.chromeTheme !== chromeTheme ||
    preferences.suggestionsEnabled !== suggestionsEnabled ||
    JSON.stringify(preferences.shortcuts) !== JSON.stringify(shortcuts) ||
    preferences.audioIndicatorEnabled !== audioIndicatorEnabled ||
    preferences.tabsEnabled !== tabsEnabled ||
    preferences.tabHoverEnabled !== tabHoverEnabled ||
    preferences.unloadTabs !== unloadTabs
  )
}

export const handleSettingsChanged = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const preferences = await BrowserPreferences.load()
  const { chromeTheme, hasSuggestionsOverlay, headerHeight, suggestions, suggestionsEnabled, tabsEnabled } = state
  const suggestionsNeedClosing = !preferences.suggestionsEnabled && (hasSuggestionsOverlay || suggestions.length > 0)
  if (!suggestionsNeedClosing && !hasPreferenceChanges(state, preferences)) {
    return state
  }
  const { openExternalLinks: _openExternalLinks, ...statePreferences } = preferences
  // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
  let nextState: BrowserViewState = { ...state, ...statePreferences }
  if (suggestionsNeedClosing) {
    nextState = await BrowserSuggestions.closeSuggestions(nextState)
  }
  if (preferences.chromeTheme !== chromeTheme || preferences.suggestionsEnabled !== suggestionsEnabled) {
    await BrowserTabCommands.updateNewTabPages(nextState)
  }
  if (preferences.tabsEnabled !== tabsEnabled) {
    nextState = {
      ...nextState,
      headerHeight: headerHeight + BrowserTabs.getHeaderHeight(preferences.tabsEnabled) - BrowserTabs.getHeaderHeight(tabsEnabled),
    }
    await BrowserResize.resizeEffect(nextState)
  }
  return nextState
}

const requestRender = async (uid: number): Promise<void> => {
  try {
    await BrowserHost.executeViewletCommand(uid, 'handleTabAdopted')
  } catch (error) {
    reportError('Failed to render the destination browser', error)
  }
}

// The destination only needs to be rendered; its state was already updated by `moveTabToBrowser`.
export const handleTabAdopted = (state: BrowserViewState): BrowserViewState => state

// Runs in the source browser's command queue. No native view is recreated or disposed, and both
// owners change synchronously in the worker before any further IPC.
export const moveTabToBrowser = async (state: BrowserViewState, browserViewId: number, destinationUid: number): Promise<BrowserViewState> => {
  const { tabs: sourceTabs, uid } = state
  const destination = BrowserViewStates.get(destinationUid) as ReturnType<typeof BrowserViewStates.get> | undefined
  const index = sourceTabs.findIndex((tab) => tab.browserViewId === browserViewId)
  if (!browserViewId || !destination || destinationUid === uid || index === -1) {
    return state
  }
  const current = await prepareFullWidth(await BrowserFind.closeFind(state, false))
  const tab = current.tabs[index]
  const latestDestination = BrowserViewStates.get(destinationUid) as ReturnType<typeof BrowserViewStates.get> | undefined
  if (!latestDestination || latestDestination.newState.tabs.some((destinationTab) => destinationTab.browserViewId === browserViewId)) {
    return state
  }
  const remaining = current.tabs.toSpliced(index, 1)
  const remainingTabs = remaining.length > 0 ? remaining : [BrowserTabs.createTab({})]
  const selectedIndex = Math.min(index, remainingTabs.length - 1)
  const selectedTab = remainingTabs[selectedIndex]
  const materializedTabs = selectedTab.browserViewId
    ? remainingTabs
    : remainingTabs.with(selectedIndex, await BrowserTabCommands.materializeTab(current, selectedTab))
  const sourceState = BrowserTabs.activateTab(BrowserTabDrag.resetTabDrag(current), materializedTabs, selectedIndex)
  const finalDestination = BrowserViewStates.get(destinationUid)
  const destinationTabs = [...finalDestination.newState.tabs, tab]
  const destinationState = BrowserTabs.activateTab(finalDestination.newState, destinationTabs, destinationTabs.length - 1)
  BrowserViewStates.set(destinationUid, finalDestination.oldState, destinationState)
  void requestRender(destinationUid)
  const { headerHeight, height, width, x, y } = destinationState
  await ElectronWebContentsViewFunctions.resizeWebContentsView(browserViewId, x, y + headerHeight, width, Math.max(0, height - headerHeight))
  await BrowserVisibility.show(sourceState)
  await BrowserVisibility.show(destinationState)
  await ElectronWebContentsViewFunctions.focus(browserViewId)
  return sourceState
}
