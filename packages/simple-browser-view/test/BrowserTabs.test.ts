import { expect, test } from '@jest/globals'
import * as BrowserTabs from '../src/parts/BrowserTabs/BrowserTabs.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'

const platformWeb = 1
const platformElectron = 2

const createState = (): ReturnType<typeof createDefaultBrowserViewState> => {
  const tabs = [
    BrowserTabs.createTab({ browserViewId: 11, iframeSrc: 'https://a.example', title: 'A' }),
    BrowserTabs.createTab({ browserViewId: 12, iframeSrc: 'https://b.example', previewUid: 99, title: 'B' }),
  ]
  return BrowserTabs.activateTab(createDefaultBrowserViewState(1, '', 0, 0, 800, 600, platformElectron), tabs, 0)
}

test('creates tabs with defaults and a fallback title', () => {
  const tab = BrowserTabs.createTab({ favicon: 'blob:icon' })
  expect(tab.title).toBe('New Tab')
  expect(tab.faviconUrl).toBe('blob:icon')
  expect(tab.browserViewId).toBe(0)
  expect(tab.muted).toBe(false)
})

test('uses iframes only on web and remote platforms', () => {
  expect(BrowserTabs.useIframe(platformWeb)).toBe(true)
  expect(BrowserTabs.useIframe(3)).toBe(true)
  expect(BrowserTabs.useIframe(platformElectron)).toBe(false)
  expect(BrowserTabs.isPreviewUrl('https://example.com', platformWeb)).toBe(true)
  expect(BrowserTabs.isPreviewUrl('https://example.com', platformElectron)).toBe(false)
})

test('computes the header height', () => {
  expect(BrowserTabs.getHeaderHeight(true)).toBe(65)
  expect(BrowserTabs.getHeaderHeight(false)).toBe(30)
})

test('validates tab indexes', () => {
  const { tabs } = createState()
  expect(BrowserTabs.isValidTabIndex(tabs, 0)).toBe(true)
  expect(BrowserTabs.isValidTabIndex(tabs, '1')).toBe(true)
  expect(BrowserTabs.isValidTabIndex(tabs, 2)).toBe(false)
  expect(BrowserTabs.isValidTabIndex(tabs, -1)).toBe(false)
  expect(BrowserTabs.isValidTabIndex(tabs, 0.5)).toBe(false)
})

test('mirrors updates of the selected tab onto the state', () => {
  const newState = BrowserTabs.updateTab(createState(), 11, { title: 'A2' })
  expect(newState.title).toBe('A2')
  expect(newState.tabs[0].title).toBe('A2')
})

test('updates background tabs without touching the state', () => {
  const state = createState()
  const newState = BrowserTabs.updateTab(state, 12, { title: 'B2' })
  expect(newState.title).toBe(state.title)
  expect(newState.tabs[1].title).toBe('B2')
})

test('ignores updates for unknown views', () => {
  const state = createState()
  expect(BrowserTabs.updateTab(state, 404, { title: 'x' })).toBe(state)
})

test('parses web contents events with and without a view id', () => {
  const state = createState()
  expect(BrowserTabs.parseWebContentsEvent(state, 12, 'title')).toStrictEqual([12, 'title'])
  expect(BrowserTabs.parseWebContentsEvent(state, '12', 'title')).toStrictEqual([12, 'title'])
  expect(BrowserTabs.parseWebContentsEvent(state, 'title')).toStrictEqual([11, 'title'])
})

test('sets the title of preview child tabs', () => {
  const state = createState()
  expect(BrowserTabs.setChildTitle(state, 99, '').tabs[1].title).toBe('HTML Preview')
  expect(BrowserTabs.setChildTitle(state, 99, 'Doc').tabs[1].title).toBe('Doc')
  expect(BrowserTabs.setChildTitle(state, 404, 'Doc')).toBe(state)
})

test('detects special tabs', () => {
  const historyTab = BrowserTabs.createHistoryTab()
  expect(BrowserTabs.isHistoryTab(historyTab)).toBe(true)
  expect(BrowserTabs.isSpecialTab(historyTab, platformElectron)).toBe(true)
  expect(BrowserTabs.isSpecialTab(BrowserTabs.createTab({ iframeSrc: 'https://example.com' }), platformElectron)).toBe(false)
  expect(BrowserTabs.isHttpUrl('HTTPS://example.com')).toBe(true)
  expect(BrowserTabs.isHttpUrl(1)).toBe(false)
})
