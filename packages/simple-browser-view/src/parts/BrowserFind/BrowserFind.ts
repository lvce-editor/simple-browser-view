import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserKeyBindings from '../BrowserKeyBindings/BrowserKeyBindings.ts'
import * as BrowserResize from '../BrowserResize/BrowserResize.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as SharedProcess from '../SharedProcess/SharedProcess.ts'

export interface FindResult {
  readonly activeMatchOrdinal: number
  readonly matches: number
}

const findHeight = 36
const requestIds = { value: 0 }

export const closeFind = async (state: BrowserViewState, restoreFocus: boolean = true): Promise<BrowserViewState> => {
  const { browserViewId, fallThroughKeyBindings, findVisible, headerHeight } = state
  if (!findVisible) {
    return state
  }
  await SharedProcess.invoke('BrowserFind.stop', browserViewId)
  // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
  const next = { ...state, findActiveMatch: 0, findMatches: 0, findVisible: false, headerHeight: headerHeight - findHeight }
  await BrowserResize.resizeEffect(next)
  await ElectronWebContentsViewFunctions.setFallthroughKeyBindings(browserViewId, fallThroughKeyBindings)
  if (restoreFocus) {
    await ElectronWebContentsViewFunctions.focus(browserViewId)
  }
  return next
}

const reportFindError = (error: unknown): void => {
  console.error('[Simple Browser] Find in page failed', error)
}

const requestFind = async (uid: number, browserViewId: number, findRequestId: number, findOptions: readonly unknown[]): Promise<void> => {
  try {
    const result = await SharedProcess.invoke<FindResult | undefined>('BrowserFind.find', browserViewId, ...findOptions)
    await BrowserHost.executeViewletCommand(uid, 'applyFindResult', browserViewId, findRequestId, result)
  } catch (error) {
    reportFindError(error)
  }
}

const search = (state: BrowserViewState, forward: boolean = true, newSession: boolean = true): BrowserViewState => {
  const { browserViewId, findActiveMatch, findMatchCase, findMatches, findValue, findVisible, uid } = state
  if (!findVisible) {
    return state
  }
  requestIds.value++
  const findRequestId = requestIds.value
  void requestFind(uid, browserViewId, findRequestId, [findValue, forward, findMatchCase, newSession])
  return {
    ...state,
    findActiveMatch: newSession ? 0 : findActiveMatch,
    findMatches: newSession ? 0 : findMatches,
    findRequestId,
  }
}

export const openFind = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId, fallThroughKeyBindings, findFocusVersion, headerHeight } = state
  const next = { ...state, findFocusVersion: findFocusVersion + 1, findVisible: true, headerHeight: headerHeight + findHeight }
  await BrowserResize.resizeEffect(next)
  await ElectronWebContentsViewFunctions.setFallthroughKeyBindings(browserViewId, [...fallThroughKeyBindings, BrowserKeyBindings.Escape])
  await BrowserHost.focusWindow()
  return search(next)
}

export const applyFindResult = (
  state: BrowserViewState,
  browserViewId: number,
  requestId: number,
  result: FindResult | undefined,
): BrowserViewState => {
  const { browserViewId: currentBrowserViewId, findRequestId, findVisible } = state
  if (!findVisible || currentBrowserViewId !== browserViewId || findRequestId !== requestId || !result) {
    return state
  }
  return { ...state, findActiveMatch: result.activeMatchOrdinal, findMatches: result.matches }
}

export const handleFindInput = (state: BrowserViewState, value: string): BrowserViewState => search({ ...state, findValue: value })

export const findNext = (state: BrowserViewState): BrowserViewState => search(state, true, false)

export const findPrevious = (state: BrowserViewState): BrowserViewState => search(state, false, false)

export const toggleFindMatchCase = (state: BrowserViewState): BrowserViewState => {
  const { findMatchCase } = state
  return search({ ...state, findMatchCase: !findMatchCase })
}

export const refreshFind = (state: BrowserViewState): BrowserViewState => search(state)
