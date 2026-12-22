import { expect, test } from '@jest/globals'
import * as BrowserSavedState from '../src/parts/BrowserSavedState/BrowserSavedState.ts'
import * as BrowserTabs from '../src/parts/BrowserTabs/BrowserTabs.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'

test('saves the url, selected tab and tabs', () => {
  const tabs = [
    BrowserTabs.createTab({ browserViewId: 3, faviconUrl: 'https://example.com/favicon.ico', iframeSrc: 'https://example.com', title: 'Example' }),
  ]
  const state = BrowserTabs.activateTab(createDefaultBrowserViewState(1, '', 0, 0, 100, 100), tabs, 0)
  expect(BrowserSavedState.saveState(state)).toStrictEqual({
    iframeSrc: 'https://example.com',
    selectedTabIndex: 0,
    tabs: [{ favicon: 'https://example.com/favicon.ico', iframeSrc: 'https://example.com', inputValue: '', title: 'Example' }],
  })
})

test('restores tabs without native views and drops blob favicons', () => {
  const tabs = BrowserSavedState.getTabs({
    tabs: [
      { favicon: 'blob:x', iframeSrc: 'https://a.example' },
      null,
      { favicon: 'https://b.example/icon.png', iframeSrc: 'https://b.example', title: 'B' },
    ],
  })
  expect(tabs).toHaveLength(2)
  expect(tabs[0]).toMatchObject({ browserViewId: 0, faviconUrl: '', inputValue: 'https://a.example', title: 'New Tab' })
  expect(tabs[1]).toMatchObject({ faviconUrl: 'https://b.example/icon.png', title: 'B' })
})

test('ignores malformed saved state', () => {
  expect(BrowserSavedState.getTabs(undefined)).toStrictEqual([])
  expect(BrowserSavedState.getTabs({ tabs: 'x' })).toStrictEqual([])
})

test('clamps the selected tab index', () => {
  const tabs = BrowserSavedState.getTabs({ tabs: [{}, {}] })
  expect(BrowserSavedState.getSelectedTabIndex({ selectedTabIndex: 5 }, tabs)).toBe(1)
  expect(BrowserSavedState.getSelectedTabIndex({ selectedTabIndex: -2 }, tabs)).toBe(0)
  expect(BrowserSavedState.getSelectedTabIndex({ selectedTabIndex: 1.5 }, tabs)).toBe(0)
  expect(BrowserSavedState.getSelectedTabIndex({ selectedTabIndex: 1 }, [])).toBe(0)
})

test('falls back to the default url', () => {
  expect(BrowserSavedState.getUrl({ iframeSrc: 'https://saved.example' })).toBe('https://saved.example')
  expect(BrowserSavedState.getUrl({ iframeSrc: '' })).toBe('https://example.com/')
  expect(BrowserSavedState.getUrl(undefined)).toBe('https://example.com/')
})
