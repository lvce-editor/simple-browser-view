import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames } from '@lvce-editor/virtual-dom-worker'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as GetBrowserFindVirtualDom from '../GetBrowserFindVirtualDom/GetBrowserFindVirtualDom.ts'
import * as GetBrowserHeaderVirtualDom from '../GetBrowserHeaderVirtualDom/GetBrowserHeaderVirtualDom.ts'
import * as GetBrowserLoginVirtualDom from '../GetBrowserLoginVirtualDom/GetBrowserLoginVirtualDom.ts'
import * as GetBrowserNewTabVirtualDom from '../GetBrowserNewTabVirtualDom/GetBrowserNewTabVirtualDom.ts'
import * as GetBrowserSuggestionsVirtualDom from '../GetBrowserSuggestionsVirtualDom/GetBrowserSuggestionsVirtualDom.ts'
import * as GetBrowserTabHoverVirtualDom from '../GetBrowserTabHoverVirtualDom/GetBrowserTabHoverVirtualDom.ts'
import * as GetBrowserTabsVirtualDom from '../GetBrowserTabsVirtualDom/GetBrowserTabsVirtualDom.ts'
import * as GetInlineSuggestion from '../GetInlineSuggestion/GetInlineSuggestion.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'
import * as GetSimpleBrowserHistoryVirtualDom from '../GetSimpleBrowserHistoryVirtualDom/GetSimpleBrowserHistoryVirtualDom.ts'
import * as OverlayId from '../OverlayId/OverlayId.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const htmlPreviewNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserHtmlPreview,
  type: VirtualDomElements.Div,
}

const snapshotWrapperNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserSnapshotWrapper,
  type: VirtualDomElements.Div,
}

const pageSnapshotNode: VirtualDomNode = {
  ariaHidden: true,
  childCount: 1,
  className: ClassNames.SimpleBrowserPreview,
  inert: true,
  type: VirtualDomElements.Div,
}

const hasUndimmedSnapshot = (overlayIds: readonly string[]): boolean => {
  return overlayIds.some((id) => id === OverlayId.SettingsMenu || id === OverlayId.TitleBarMenu)
}

const getRootClassName = (tabsEnabled: boolean, chromeTheme: string): string => {
  return mergeClassNames(
    ClassNames.Viewlet,
    ClassNames.SimpleBrowser,
    tabsEnabled ? ClassNames.SimpleBrowserTabsEnabled : '',
    chromeTheme === 'inherit' ? '' : ClassNames.SimpleBrowserLight,
  )
}

const getSnapshotVirtualDom = (snapshot: string, hasSuggestions: boolean, undimmed: boolean): readonly VirtualDomNode[] => {
  if (!snapshot) {
    return []
  }
  return [
    snapshotWrapperNode,
    {
      childCount: 0,
      className: mergeClassNames(
        ClassNames.SimpleBrowserSnapshot,
        hasSuggestions ? ClassNames.SimpleBrowserSnapshotSearchSuggestions : '',
        undimmed ? ClassNames.SimpleBrowserSnapshotUndimmed : '',
      ),
      draggable: false,
      src: snapshot,
      type: VirtualDomElements.Img,
    },
  ]
}

const getHtmlPreviewVirtualDom = (previewUid: number | undefined): readonly VirtualDomNode[] => {
  if (!previewUid) {
    return []
  }
  return [htmlPreviewNode, { type: VirtualDomElements.Reference, uid: previewUid }]
}

const getPageSnapshotVirtualDom = (snapshot: string, pageSnapshotDom: readonly VirtualDomNode[]): readonly VirtualDomNode[] => {
  if (snapshot || pageSnapshotDom.length === 0) {
    return []
  }
  return [pageSnapshotNode, ...pageSnapshotDom]
}

const getFindVirtualDom = (state: BrowserViewState): readonly VirtualDomNode[] => {
  const { findVisible } = state
  if (!findVisible) {
    return []
  }
  return GetBrowserFindVirtualDom.getBrowserFindVirtualDom(state)
}

const getTabsVirtualDom = (state: BrowserViewState): readonly VirtualDomNode[] => {
  const { audioIndicatorEnabled, selectedTabIndex, tabDropIndex, tabHover, tabs, tabsEnabled, tabWidth } = state
  if (!tabsEnabled) {
    return []
  }
  return GetBrowserTabsVirtualDom.getBrowserTabsVirtualDom({ audioIndicatorEnabled, selectedTabIndex, tabDropIndex, tabHover, tabs, tabWidth })
}

const getNewTabVirtualDom = (isNewTab: boolean, value: string): readonly VirtualDomNode[] => {
  if (!isNewTab) {
    return []
  }
  return GetBrowserNewTabVirtualDom.getBrowserNewTabVirtualDom(value)
}

const getHistoryVirtualDom = (state: BrowserViewState, isHistoryTab: boolean): readonly VirtualDomNode[] => {
  const { history, historyScrollTop, historySearchValue, historyViewportHeight } = state
  if (!isHistoryTab) {
    return []
  }
  return GetSimpleBrowserHistoryVirtualDom.getSimpleBrowserHistoryVirtualDom(
    history,
    historySearchValue,
    historySearchValue,
    historyScrollTop,
    historyViewportHeight,
  )
}

export const getBrowserViewVirtualDom = (state: BrowserViewState): readonly VirtualDomNode[] => {
  const {
    canGoBack,
    canGoForward,
    chromeTheme,
    downloadStates,
    findVisible,
    fullWidth,
    inputValue,
    isLoading,
    loginChallenges,
    overlayIds,
    selectedSuggestionIndex,
    selectedTabIndex,
    snapshot,
    suggestions,
    tabHover,
    tabs,
    tabsEnabled,
  } = state
  const selectedTab = getItemAtIndex(tabs, selectedTabIndex)
  const isHistoryTab = SimpleBrowserUrl.isHistoryUrl(selectedTab?.iframeSrc)
  const historyDom = getHistoryVirtualDom(state, isHistoryTab)
  const pageSnapshotDom = selectedTab?.pageSnapshot?.dom ?? []
  const downloadStatuses = Object.values(downloadStates)
  const isDownloading = downloadStatuses.includes('downloading')
  const showDownloadsButton = isDownloading || downloadStatuses.includes('completed')
  const isNewTab = Boolean(!isHistoryTab && selectedTab && !selectedTab.browserViewId && !selectedTab.iframeSrc)
  const loginChallenge = loginChallenges.at(0)
  // The page snapshot and history are hidden behind a captured snapshot, so only count rendered children.
  const visibleHistoryDom = snapshot ? [] : historyDom
  const childCount =
    1 +
    (findVisible ? 1 : 0) +
    (tabsEnabled ? 1 : 0) +
    (snapshot ? 1 : 0) +
    (!snapshot && pageSnapshotDom.length > 0 ? 1 : 0) +
    (visibleHistoryDom.length > 0 ? 1 : 0) +
    (isNewTab ? 1 : 0) +
    (selectedTab?.previewUid ? 1 : 0) +
    (suggestions.length > 0 ? 1 : 0) +
    (tabHover ? 1 : 0) +
    (loginChallenge ? 1 : 0)
  return [
    {
      childCount,
      className: getRootClassName(tabsEnabled, chromeTheme),
      onFocusIn: DomEventListenerFunctions.HandleFocusInSimpleBrowser,
      type: VirtualDomElements.Div,
    },
    ...getTabsVirtualDom(state),
    ...GetBrowserHeaderVirtualDom.getBrowserHeaderVirtualDom({
      canGoBack,
      canGoForward,
      fullWidth,
      inlineSuggestion: GetInlineSuggestion.getInlineSuggestion(inputValue, suggestions),
      isDownloading,
      isLoading,
      showDownloadsButton,
      value: inputValue,
    }),
    ...getHtmlPreviewVirtualDom(selectedTab?.previewUid),
    ...getNewTabVirtualDom(isNewTab, inputValue),
    ...getFindVirtualDom(state),
    ...getSnapshotVirtualDom(snapshot, suggestions.length > 0, hasUndimmedSnapshot(overlayIds)),
    ...getPageSnapshotVirtualDom(snapshot, pageSnapshotDom),
    ...visibleHistoryDom,
    ...GetBrowserSuggestionsVirtualDom.getBrowserSuggestionsVirtualDom(suggestions, selectedSuggestionIndex),
    ...GetBrowserTabHoverVirtualDom.getBrowserTabHoverVirtualDom(tabHover),
    ...GetBrowserLoginVirtualDom.getBrowserLoginVirtualDom(loginChallenge),
  ]
}
