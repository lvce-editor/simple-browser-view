import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserPreferences from '../BrowserPreferences/BrowserPreferences.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as SimpleBrowserFavicon from '../SimpleBrowserFavicon/SimpleBrowserFavicon.ts'

export interface SavedTab {
  readonly favicon: string
  readonly iframeSrc: string
  readonly inputValue: string
  readonly title: string
}

export interface SavedState {
  readonly iframeSrc: string
  readonly selectedTabIndex: number
  readonly tabs: readonly SavedTab[]
}

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> => Boolean(value) && typeof value === 'object'

export const saveState = (state: BrowserViewState): SavedState => {
  const { iframeSrc, selectedTabIndex, tabs } = state
  return {
    iframeSrc,
    selectedTabIndex,
    tabs: tabs.map((tab) => ({
      favicon: tab.faviconUrl || SimpleBrowserFavicon.getSource(tab.favicon),
      iframeSrc: tab.iframeSrc,
      inputValue: tab.inputValue,
      title: tab.title,
    })),
  }
}

const getString = (value: unknown, fallback: string): string => (typeof value === 'string' ? value : fallback)

const toTab = (tab: Readonly<Record<string, unknown>>): BrowserTab => {
  const iframeSrc = getString(tab.iframeSrc, '')
  const favicon = getString(tab.favicon, '')
  return BrowserTabs.createTab({
    browserViewId: 0,
    favicon,
    // Blob urls do not survive a reload; only durable favicon urls are kept.
    faviconUrl: favicon.startsWith('blob:') ? '' : favicon,
    iframeSrc,
    inputValue: getString(tab.inputValue, iframeSrc),
    title: getString(tab.title, 'New Tab'),
  })
}

export const getTabs = (savedState: unknown): readonly BrowserTab[] => {
  if (!isObject(savedState)) {
    return []
  }
  const { tabs } = savedState
  if (!Array.isArray(tabs)) {
    return []
  }
  return tabs.filter(isObject).map(toTab)
}

export const getSelectedTabIndex = (savedState: unknown, tabs: readonly BrowserTab[]): number => {
  if (
    tabs.length === 0 ||
    !isObject(savedState) ||
    typeof savedState.selectedTabIndex !== 'number' ||
    !Number.isSafeInteger(savedState.selectedTabIndex)
  ) {
    return 0
  }
  return Math.max(0, Math.min(savedState.selectedTabIndex, tabs.length - 1))
}

export const getUrl = (savedState: unknown): string => {
  if (isObject(savedState) && typeof savedState.iframeSrc === 'string' && savedState.iframeSrc) {
    return savedState.iframeSrc
  }
  return BrowserPreferences.defaultUrl
}
