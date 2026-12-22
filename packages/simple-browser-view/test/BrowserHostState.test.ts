import { expect, test } from '@jest/globals'
import * as BrowserHostState from '../src/parts/BrowserHostState/BrowserHostState.ts'
import * as BrowserTabs from '../src/parts/BrowserTabs/BrowserTabs.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'

test('returns the state the renderer worker mirrors', () => {
  const tabs = [
    BrowserTabs.createTab({ browserViewId: 4, iframeSrc: 'https://a.example' }),
    BrowserTabs.createTab({ browserViewId: 0, iframeSrc: 'https://b.example' }),
    BrowserTabs.createTab({ browserViewId: 6, iframeSrc: 'https://c.example', inputValue: 'https://c.example' }),
  ]
  const state = BrowserTabs.activateTab(createDefaultBrowserViewState(9201, '', 0, 0, 100, 100), tabs, 2)
  expect(BrowserHostState.getHostState(state)).toStrictEqual({
    browserViewId: 6,
    browserViewIds: [4, 6],
    chromeTheme: 'light',
    draggedTabBrowserViewId: 0,
    fullWidth: false,
    hasLoginChallenge: false,
    iframeSrc: 'https://c.example',
    inputValue: 'https://c.example',
    isDraggingTab: false,
    isVisible: false,
  })
})

test('mirrors the browser chrome theme', () => {
  const state = { ...createDefaultBrowserViewState(9202, '', 0, 0, 100, 100), chromeTheme: 'inherit' as const }
  expect(BrowserHostState.getHostState(state).chromeTheme).toBe('inherit')
})

test('mirrors a tab drag and pending sign-in', () => {
  const draggedTab = BrowserTabs.createTab({ browserViewId: 8, iframeSrc: 'https://d.example' })
  const state = {
    ...createDefaultBrowserViewState(9203, '', 0, 0, 100, 100),
    draggedTab,
    isDraggingTab: true,
    loginChallenges: [{ requestId: 'request-1' }],
  }
  const hostState = BrowserHostState.getHostState(state)
  expect(hostState.isDraggingTab).toBe(true)
  expect(hostState.draggedTabBrowserViewId).toBe(8)
  expect(hostState.hasLoginChallenge).toBe(true)
})
