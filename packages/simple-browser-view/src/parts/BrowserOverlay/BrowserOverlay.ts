import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { LoginChallenge } from '../LoginChallenge/LoginChallenge.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as BrowserVisibility from '../BrowserVisibility/BrowserVisibility.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'
import * as OverlayId from '../OverlayId/OverlayId.ts'
import * as PrettyBytes from '../PrettyBytes/PrettyBytes.ts'
import * as SimpleBrowserSnapshot from '../SimpleBrowserSnapshot/SimpleBrowserSnapshot.ts'

const tabHoverWidth = 320

// Native views always paint above the workbench, so overlays show a captured image of the page instead.
export const showOverlay = async (state: BrowserViewState, overlayId: string): Promise<BrowserViewState> => {
  const { browserViewId, overlayIds: oldOverlayIds, selectedTabIndex, snapshot: oldSnapshot, tabs } = state
  if (oldOverlayIds.includes(overlayId)) {
    return state
  }
  const overlayIds = [...oldOverlayIds, overlayId]
  const selectedTab = getItemAtIndex(tabs, selectedTabIndex)
  if (oldSnapshot || selectedTab?.pageSnapshot) {
    return {
      ...state,
      overlayIds,
    }
  }
  let snapshot = ''
  try {
    if (browserViewId) {
      const bytes = (await ElectronWebContentsViewFunctions.capturePage(browserViewId)) as Uint8Array<ArrayBuffer>
      snapshot = SimpleBrowserSnapshot.create(bytes)
    }
    return {
      // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
      ...state,
      overlayIds,
      snapshot,
    }
  } catch (error) {
    SimpleBrowserSnapshot.dispose(snapshot)
    console.error('[simple-browser-view] Failed to capture Simple Browser page', error)
    return state
  }
}

export const hideOverlay = async (state: BrowserViewState, overlayId: string): Promise<BrowserViewState> => {
  const { overlayIds: oldOverlayIds, snapshot } = state
  if (!oldOverlayIds.includes(overlayId)) {
    return state
  }
  const overlayIds = oldOverlayIds.filter((id) => id !== overlayId)
  if (overlayIds.length > 0) {
    return {
      ...state,
      overlayIds,
    }
  }
  try {
    await BrowserVisibility.show(state)
  } catch (error) {
    console.error('[simple-browser-view] Failed to restore Simple Browser page', error)
  } finally {
    SimpleBrowserSnapshot.dispose(snapshot)
  }
  return {
    // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
    ...state,
    overlayIds,
    snapshot: '',
  }
}

const getTabHoverDetails = async (
  browserViewId: number,
  fallbackTitle: string,
): Promise<{ readonly statusLabel: string; readonly title: string }> => {
  if (!browserViewId) {
    return { statusLabel: 'Tab is unloaded', title: fallbackTitle }
  }
  try {
    const stats = await ElectronWebContentsViewFunctions.getStats(browserViewId, true)
    const title = stats.title || fallbackTitle
    const { memory } = stats
    if (typeof memory === 'number' && Number.isFinite(memory)) {
      return { statusLabel: `Memory usage: ${PrettyBytes.formatBytes(memory)}`, title }
    }
    return { statusLabel: 'Memory usage unavailable', title }
  } catch (error) {
    console.error('[simple-browser-view] Failed to get Simple Browser tab memory usage', error)
    return { statusLabel: 'Memory usage unavailable', title: fallbackTitle }
  }
}

export const showTabHover = async (
  state: BrowserViewState,
  index: unknown,
  tabOffsetLeft: number,
  tabWidth: number,
  tabsScrollLeft: number,
): Promise<BrowserViewState> => {
  const { draggedTab, tabHover, tabHoverEnabled, tabs, width } = state
  if (!tabHoverEnabled || draggedTab) {
    return state
  }
  const tabIndex = Number(index)
  const tab = getItemAtIndex(tabs, tabIndex)
  if (!tab || tabHover?.index === tabIndex) {
    return state
  }
  const overlayState = await showOverlay(state, OverlayId.TabHover)
  if (!overlayState.overlayIds.includes(OverlayId.TabHover)) {
    return state
  }
  const { statusLabel, title } = await getTabHoverDetails(tab.browserViewId, tab.title || 'New Tab')
  const tabLeft = tabOffsetLeft - tabsScrollLeft
  const maximumLeft = Math.max(8, width - tabHoverWidth - 8)
  const left = Math.max(8, Math.min(tabLeft, maximumLeft))
  return {
    ...overlayState,
    tabHover: {
      index: tabIndex,
      left,
      statusLabel,
      tabLeft,
      tabWidth,
      title,
    },
  }
}

const isPointerInsideTab = (state: BrowserViewState, clientX: unknown, clientY: unknown): boolean => {
  const { tabHover, x, y } = state
  if (!tabHover || typeof clientX !== 'number' || typeof clientY !== 'number' || !Number.isFinite(clientX) || !Number.isFinite(clientY)) {
    return false
  }
  return (
    clientX >= x + tabHover.tabLeft &&
    clientX < x + tabHover.tabLeft + tabHover.tabWidth &&
    clientY >= y &&
    clientY < y + BrowserTabs.tabsHeaderHeight
  )
}

export const hideTabHover = async (state: BrowserViewState, index?: unknown, clientX?: unknown, clientY?: unknown): Promise<BrowserViewState> => {
  const { tabHover } = state
  if (!tabHover) {
    return state
  }
  const tabIndex = Number(index)
  if (Number.isFinite(tabIndex) && tabIndex !== tabHover.index) {
    return state
  }
  if (isPointerInsideTab(state, clientX, clientY)) {
    return state
  }
  return hideOverlay({ ...state, tabHover: undefined }, OverlayId.TabHover)
}

export const removeLoginChallenges = async (
  state: BrowserViewState,
  predicate: (challenge: LoginChallenge) => boolean,
  cancel: boolean = true,
): Promise<BrowserViewState> => {
  const { loginChallenges: challenges } = state
  const removed = challenges.filter(predicate)
  if (removed.length === 0) {
    return state
  }
  if (cancel) {
    await Promise.all(removed.map((challenge) => ElectronWebContentsViewFunctions.cancelLogin(challenge.requestId)))
  }
  const loginChallenges = challenges.filter((challenge) => !predicate(challenge))
  // eslint-disable-next-line virtual-dom/no-stale-state-after-await -- commands run through ViewletRegistry.wrapSerialCommand, which queues commands per uid; moving to a latest-state API is a separate refactor
  const nextState = { ...state, loginChallenges }
  return loginChallenges.length === 0 ? hideOverlay(nextState, OverlayId.Login) : nextState
}
