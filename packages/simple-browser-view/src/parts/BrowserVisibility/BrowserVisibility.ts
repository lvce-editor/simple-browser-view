import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'

const visibleBrowserUids = new Set<number>()

export const isVisible = (uid: number): boolean => visibleBrowserUids.has(uid)

export const forget = (uid: number): void => {
  visibleBrowserUids.delete(uid)
}

export const show = async (state: BrowserViewState): Promise<void> => {
  const { browserViewId, selectedTabIndex, tabs, uid } = state
  visibleBrowserUids.add(uid)
  const selectedTab = getItemAtIndex(tabs, selectedTabIndex)
  if (browserViewId && !selectedTab?.pageSnapshot && !BrowserTabs.isHistoryTab(selectedTab)) {
    await ElectronWebContentsViewFunctions.show(browserViewId)
  }
}

export const hide = async (state: BrowserViewState): Promise<void> => {
  const { tabs, uid } = state
  visibleBrowserUids.delete(uid)
  await Promise.all(tabs.filter((tab) => tab.browserViewId).map((tab) => ElectronWebContentsViewFunctions.hide(tab.browserViewId)))
}

export const hideForTabDrag = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { selectedTabIndex, tabs } = state
  const selectedTab = getItemAtIndex(tabs, selectedTabIndex)
  if (selectedTab?.browserViewId) {
    await ElectronWebContentsViewFunctions.hide(selectedTab.browserViewId)
  }
  return state
}

export const showAfterTabDrag = async (state: BrowserViewState): Promise<BrowserViewState> => {
  await show(state)
  return state
}
