import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'

export interface BrowserHostState {
  readonly browserViewId: number
  readonly browserViewIds: readonly number[]
  readonly fullWidth: boolean
  readonly iframeSrc: string
  readonly isVisible: boolean
}

// Snapshot the renderer worker mirrors after each render, for native view event routing, overlays and full width.
export const getHostState = (state: BrowserViewState): BrowserHostState => {
  const { browserViewId, fullWidth, iframeSrc, tabs, uid } = state
  return {
    browserViewId,
    browserViewIds: tabs.map((tab) => tab.browserViewId).filter(Boolean),
    fullWidth,
    iframeSrc,
    isVisible: BrowserVisibility.isVisible(uid),
  }
}
