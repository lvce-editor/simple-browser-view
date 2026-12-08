import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { diffTree } from '@lvce-editor/virtual-dom-worker'
import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import * as GetBrowserViewVirtualDom from '../GetBrowserViewVirtualDom/GetBrowserViewVirtualDom.ts'
import * as InputName from '../InputName/InputName.ts'
import * as SimpleBrowserPageSnapshot from '../SimpleBrowserPageSnapshot/SimpleBrowserPageSnapshot.ts'

export interface BrowserRenderer {
  readonly apply: (oldState: BrowserViewState, newState: BrowserViewState) => readonly RenderCommand[]
  readonly isEqual: (oldState: BrowserViewState, newState: BrowserViewState) => boolean
}

export const SimpleBrowserTabMimeType = 'application/x-lvce-simple-browser-tab'

const areTabsEqual = (oldTabs: readonly BrowserTab[], newTabs: readonly BrowserTab[]): boolean => {
  if (oldTabs === newTabs) {
    return true
  }
  if (oldTabs.length !== newTabs.length) {
    return false
  }
  return oldTabs.every((oldTab, index) => {
    const newTab = newTabs[index]
    return (
      oldTab.browserViewId === newTab.browserViewId &&
      oldTab.previewUid === newTab.previewUid &&
      oldTab.favicon === newTab.favicon &&
      oldTab.isAudioPlaying === newTab.isAudioPlaying &&
      oldTab.muted === newTab.muted &&
      oldTab.pageSnapshot === newTab.pageSnapshot &&
      oldTab.title === newTab.title
    )
  })
}

export const getComponentDom = (state: BrowserViewState): readonly VirtualDomNode[] => {
  const { inputValue } = state
  const dom = GetBrowserViewVirtualDom.getBrowserViewVirtualDom(state)
  return dom.map((node) => (node.name === InputName.SimpleBrowserAddress ? { ...node, value: inputValue } : node))
}

export const renderDom: BrowserRenderer = {
  apply(oldState, newState) {
    const { uid } = newState
    const newDom = GetBrowserViewVirtualDom.getBrowserViewVirtualDom(newState)
    if (oldState.tabs.length === 0 && oldState.browserViewId === 0) {
      return [['Viewlet.setDom2', uid, newDom]]
    }
    const patches = diffTree(GetBrowserViewVirtualDom.getBrowserViewVirtualDom(oldState), newDom)
    return [['Viewlet.setTreePatches', uid, patches]]
  },
  isEqual(oldState, newState) {
    return (
      oldState.findVisible === newState.findVisible &&
      oldState.findValue === newState.findValue &&
      oldState.findMatchCase === newState.findMatchCase &&
      oldState.findMatches === newState.findMatches &&
      oldState.findActiveMatch === newState.findActiveMatch &&
      oldState.fullWidth === newState.fullWidth &&
      oldState.chromeTheme === newState.chromeTheme &&
      oldState.downloadStates === newState.downloadStates &&
      oldState.iframeSrc === newState.iframeSrc &&
      oldState.canGoBack === newState.canGoBack &&
      oldState.canGoForward === newState.canGoForward &&
      oldState.isLoading === newState.isLoading &&
      oldState.snapshot === newState.snapshot &&
      oldState.overlayIds === newState.overlayIds &&
      oldState.suggestions === newState.suggestions &&
      (oldState.inputValue === newState.inputValue || newState.suggestions.length === 0) &&
      oldState.selectedSuggestionIndex === newState.selectedSuggestionIndex &&
      oldState.selectedTabIndex === newState.selectedTabIndex &&
      oldState.tabsEnabled === newState.tabsEnabled &&
      oldState.audioIndicatorEnabled === newState.audioIndicatorEnabled &&
      oldState.tabHover === newState.tabHover &&
      oldState.loginChallenges === newState.loginChallenges &&
      oldState.tabWidth === newState.tabWidth &&
      oldState.history === newState.history &&
      oldState.historySearchValue === newState.historySearchValue &&
      oldState.historyScrollTop === newState.historyScrollTop &&
      oldState.historyViewportHeight === newState.historyViewportHeight &&
      oldState.tabDropIndex === newState.tabDropIndex &&
      areTabsEqual(oldState.tabs, newState.tabs)
    )
  },
}

export const renderAddressValue: BrowserRenderer = {
  apply(oldState, newState) {
    const { inputValue, uid } = newState
    return [['Viewlet.setValueByName', uid, InputName.SimpleBrowserAddress, inputValue]]
  },
  isEqual(oldState, newState) {
    return (
      oldState.browserViewId === newState.browserViewId &&
      oldState.iframeSrc === newState.iframeSrc &&
      oldState.addressValueVersion === newState.addressValueVersion
    )
  },
}

export const renderFocusAddress: BrowserRenderer = {
  apply(oldState, newState) {
    const { uid } = newState
    return [['Viewlet.focusElementByName', uid, InputName.SimpleBrowserAddress]]
  },
  isEqual(oldState, newState) {
    return oldState.focusAddressVersion === newState.focusAddressVersion
  },
}

const getSelectedPageSnapshotCss = (state: BrowserViewState): string | undefined => {
  const { selectedTabIndex, tabs } = state
  return tabs[selectedTabIndex]?.pageSnapshot?.css
}

export const renderPageSnapshotCss: BrowserRenderer = {
  apply(oldState, newState) {
    const { selectedTabIndex, tabs, uid } = newState
    const styleSheetId = SimpleBrowserPageSnapshot.getStyleSheetId(uid)
    const pageSnapshot = tabs[selectedTabIndex]?.pageSnapshot
    // Viewlet.setCss replaces the stylesheet with this id; an empty sheet removes the previous snapshot styles.
    const css = pageSnapshot ? SimpleBrowserPageSnapshot.getScopedCss(pageSnapshot.css) : ''
    return [['Viewlet.setCss', styleSheetId, css]]
  },
  isEqual(oldState, newState) {
    return getSelectedPageSnapshotCss(oldState) === getSelectedPageSnapshotCss(newState)
  },
}

export const renderDragData: BrowserRenderer = {
  apply(oldState, newState) {
    const { draggedTab, uid } = newState
    return [
      [
        'Viewlet.setDragData',
        uid,
        {
          items: draggedTab ? [{ data: String(uid), type: SimpleBrowserTabMimeType }] : [],
          label: draggedTab?.title || 'New Tab',
        },
      ],
    ]
  },
  isEqual(oldState, newState) {
    return oldState.draggedTab === newState.draggedTab
  },
}

export const renderFindFocus: BrowserRenderer = {
  apply(oldState, newState) {
    const { findValue, uid } = newState
    return [
      ['Viewlet.focusElementByName', uid, InputName.SimpleBrowserFind],
      ['Viewlet.setSelectionByName', uid, InputName.SimpleBrowserFind, 0, findValue.length],
    ]
  },
  isEqual(oldState, newState) {
    return oldState.findFocusVersion === newState.findFocusVersion
  },
}

export const renderers: readonly BrowserRenderer[] = [
  renderDom,
  renderAddressValue,
  renderFocusAddress,
  renderPageSnapshotCss,
  renderDragData,
  renderFindFocus,
]

export interface BrowserTitleRenderer {
  readonly apply: (oldState: BrowserViewState, newState: BrowserViewState) => string
  readonly isEqual: (oldState: BrowserViewState, newState: BrowserViewState) => boolean
}

export const renderTitle: BrowserTitleRenderer = {
  apply(oldState, newState) {
    const { title } = newState
    return title
  },
  isEqual(oldState, newState) {
    return oldState.title === newState.title
  },
}
