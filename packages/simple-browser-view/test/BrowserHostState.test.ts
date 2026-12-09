import { expect, test } from '@jest/globals'
import * as BrowserHostState from '../src/parts/BrowserHostState/BrowserHostState.ts'
import * as BrowserTabs from '../src/parts/BrowserTabs/BrowserTabs.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'

test('returns the state the renderer worker mirrors', () => {
  const tabs = [
    BrowserTabs.createTab({ browserViewId: 4, iframeSrc: 'https://a.example' }),
    BrowserTabs.createTab({ browserViewId: 0, iframeSrc: 'https://b.example' }),
    BrowserTabs.createTab({ browserViewId: 6, iframeSrc: 'https://c.example' }),
  ]
  const state = BrowserTabs.activateTab(createDefaultBrowserViewState(9201, '', 0, 0, 100, 100), tabs, 2)
  expect(BrowserHostState.getHostState(state)).toEqual({
    browserViewId: 6,
    browserViewIds: [4, 6],
    fullWidth: false,
    iframeSrc: 'https://c.example',
    isVisible: false,
  })
})
