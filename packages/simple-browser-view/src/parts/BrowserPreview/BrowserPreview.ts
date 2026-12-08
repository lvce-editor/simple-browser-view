import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'

export const getBounds = (state: Pick<BrowserViewState, 'headerHeight' | 'height' | 'width' | 'x' | 'y'>): BrowserHost.PreviewBounds => {
  const { headerHeight, height, width, x, y } = state
  return { height: Math.max(0, height - headerHeight), width, x, y: y + headerHeight }
}

export const materialize = async (state: BrowserViewState, tab: BrowserTab): Promise<BrowserTab> => {
  if (tab.previewUid) {
    return tab
  }
  const { selectedTabIndex, tabs, uid } = state
  const isSelectedTab = tabs.some((candidate, index) => index === selectedTabIndex && candidate.iframeSrc === tab.iframeSrc)
  const { previewUid, title } = await BrowserHost.materializePreview(uid, tab.iframeSrc, getBounds(state), isSelectedTab)
  return { ...tab, previewUid, title: title || tab.title }
}

export const dispose = async (tab: BrowserTab | undefined): Promise<void> => {
  if (tab?.previewUid) {
    await BrowserHost.disposePreview(tab.previewUid)
  }
}

export const resize = async (state: BrowserViewState): Promise<void> => {
  const { tabs } = state
  const previewUids = tabs.map((tab) => tab.previewUid ?? 0).filter(Boolean)
  if (previewUids.length > 0) {
    await BrowserHost.resizePreviews(previewUids, getBounds(state))
  }
}

export const reload = async (tab: BrowserTab): Promise<void> => {
  if (tab.previewUid) {
    await BrowserHost.reloadPreview(tab.previewUid, tab.iframeSrc)
  }
}
