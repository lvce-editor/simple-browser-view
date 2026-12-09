import type { BrowserViewState, ChromeTheme } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'

export interface BrowserHostState {
  readonly browserViewId: number
  readonly browserViewIds: readonly number[]
  readonly chromeTheme: ChromeTheme
  readonly draggedTabBrowserViewId: number
  readonly fullWidth: boolean
  readonly hasLoginChallenge: boolean
  readonly iframeSrc: string
  readonly inputValue: string
  readonly isDraggingTab: boolean
  readonly isVisible: boolean
}

// Snapshot the renderer worker mirrors after each render, for native view event routing, overlays, full width,
// the palette of workbench-rendered browser menus, address restoration and tab drags between browser panes.
export const getHostState = (state: BrowserViewState): BrowserHostState => {
  const { browserViewId, chromeTheme, draggedTab, fullWidth, iframeSrc, inputValue, isDraggingTab, loginChallenges, tabs, uid } = state
  return {
    browserViewId,
    browserViewIds: tabs.map((tab) => tab.browserViewId).filter(Boolean),
    chromeTheme,
    draggedTabBrowserViewId: draggedTab?.browserViewId || 0,
    fullWidth,
    hasLoginChallenge: loginChallenges.length > 0,
    iframeSrc,
    inputValue,
    isDraggingTab,
    isVisible: BrowserVisibility.isVisible(uid),
  }
}
