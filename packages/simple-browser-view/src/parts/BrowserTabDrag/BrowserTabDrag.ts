import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'

const getDraggedIndex = (state: BrowserViewState): number => {
  const { draggedTab, tabs } = state
  if (!draggedTab) {
    return -1
  }
  // Unloaded tabs have no WebContentsView id; retain their object identity.
  return draggedTab.browserViewId ? tabs.findIndex((tab) => tab.browserViewId === draggedTab.browserViewId) : tabs.indexOf(draggedTab)
}

export const resetTabDrag = (state: BrowserViewState): BrowserViewState => {
  const { draggedTab, isDraggingTab, tabDropIndex } = state
  if (!draggedTab && !isDraggingTab && tabDropIndex === -1) {
    return state
  }
  return { ...state, draggedTab: undefined, isDraggingTab: false, tabDropIndex: -1 }
}

export const stageTabDrag = (state: BrowserViewState, index: unknown, button: number): BrowserViewState => {
  const newState = resetTabDrag(state)
  const tab = getItemAtIndex(newState.tabs, Number(index))
  if (button !== 0 || !tab) {
    return newState
  }
  return { ...newState, draggedTab: tab }
}

export const handleTabDragStart = (state: BrowserViewState): BrowserViewState => {
  if (getDraggedIndex(state) === -1) {
    return resetTabDrag(state)
  }
  return { ...state, isDraggingTab: true }
}

export const handleTabDragOver = (
  state: BrowserViewState,
  index: unknown,
  offsetLeft: number,
  tabWidth: number,
  scrollLeft: number,
  clientX: number,
): BrowserViewState => {
  const { isDraggingTab, tabDropIndex: oldTabDropIndex, tabs, x } = state
  const tabIndex = Number(index)
  if (!isDraggingTab || getDraggedIndex(state) === -1 || !Number.isSafeInteger(tabIndex) || !tabs[tabIndex]) {
    return state
  }
  const midpoint = x + offsetLeft - scrollLeft + tabWidth / 2
  const tabDropIndex = clientX < midpoint ? tabIndex : tabIndex + 1
  return tabDropIndex === oldTabDropIndex ? state : { ...state, tabDropIndex }
}

export const handleTabsDragOver = (state: BrowserViewState): BrowserViewState => {
  const { isDraggingTab, tabDropIndex, tabs } = state
  if (!isDraggingTab || getDraggedIndex(state) === -1) {
    return state
  }
  return tabDropIndex === tabs.length ? state : { ...state, tabDropIndex: tabs.length }
}

export const handleTabDragLeave = (state: BrowserViewState, clientX: number, clientY: number): BrowserViewState => {
  const { tabDropIndex, width, x, y } = state
  if (clientX >= x && clientX < x + width && clientY >= y && clientY < y + BrowserTabs.tabsHeaderHeight) {
    return state
  }
  return tabDropIndex === -1 ? state : { ...state, tabDropIndex: -1 }
}

export const handleTabDrop = (state: BrowserViewState): BrowserViewState => {
  const sourceIndex = getDraggedIndex(state)
  const { isDraggingTab, selectedTabIndex, tabDropIndex, tabs } = state
  const newState = resetTabDrag(state)
  if (!isDraggingTab || sourceIndex === -1 || !Number.isSafeInteger(tabDropIndex) || tabDropIndex < 0 || tabDropIndex > tabs.length) {
    return newState
  }
  const targetIndex = tabDropIndex > sourceIndex ? tabDropIndex - 1 : tabDropIndex
  if (sourceIndex === targetIndex) {
    return newState
  }
  const selectedTab = tabs[selectedTabIndex]
  const tab = tabs[sourceIndex]
  const reorderedTabs = tabs.toSpliced(sourceIndex, 1).toSpliced(targetIndex, 0, tab)
  return { ...newState, selectedTabIndex: reorderedTabs.indexOf(selectedTab), tabs: reorderedTabs }
}
