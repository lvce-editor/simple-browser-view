import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserHistory from '../BrowserHistory/BrowserHistory.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'

export const handleHistoryInput = (state: BrowserViewState, value: string): BrowserViewState => {
  return {
    ...state,
    historyScrollTop: 0,
    historySearchValue: value,
  }
}

export const handleHistoryScroll = (state: BrowserViewState, scrollTop: number, viewportHeight: number): BrowserViewState => {
  const { historyScrollTop, historyViewportHeight } = state
  if (historyScrollTop === scrollTop && historyViewportHeight === viewportHeight) {
    return state
  }
  return { ...state, historyScrollTop: scrollTop, historyViewportHeight: viewportHeight }
}

export const clearHistory = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const history = await BrowserHistory.clear()
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    history,
    historyScrollTop: 0,
  }
}

export const removeHistoryEntry = async (state: BrowserViewState, index: unknown): Promise<BrowserViewState> => {
  const { history: oldHistory } = state
  const entry = getItemAtIndex(oldHistory, Number(index))
  if (!entry) {
    return state
  }
  const history = await BrowserHistory.removeEntry(entry)
  if (!history) {
    return state
  }
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    history,
    historyScrollTop: 0,
  }
}
