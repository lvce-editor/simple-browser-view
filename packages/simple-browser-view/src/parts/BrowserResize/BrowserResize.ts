import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserPreview from '../BrowserPreview/BrowserPreview.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'

export interface Dimensions {
  readonly height: number
  readonly width: number
  readonly x: number
  readonly y: number
}

export const resize = (state: BrowserViewState, dimensions: Dimensions): BrowserViewState => {
  return {
    ...state,
    ...dimensions,
  }
}

export const resizeEffect = async (state: BrowserViewState): Promise<void> => {
  await BrowserPreview.resize(state)
  const { headerHeight, height, tabs, width, x, y } = state
  await Promise.all(
    tabs
      .filter((tab) => tab.browserViewId)
      .map((tab) => ElectronWebContentsViewFunctions.resizeWebContentsView(tab.browserViewId, x, y + headerHeight, width, height - headerHeight)),
  )
}
