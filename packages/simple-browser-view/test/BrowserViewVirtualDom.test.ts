import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { expect, test } from '@jest/globals'
import { VirtualDomElements } from '@lvce-editor/virtual-dom-worker'
import type { BrowserSuggestion } from '../src/parts/BrowserSuggestion/BrowserSuggestion.ts'
import type { BrowserTab } from '../src/parts/BrowserTab/BrowserTab.ts'
import type { BrowserViewState } from '../src/parts/BrowserViewState/BrowserViewState.ts'
import type { LoginChallenge } from '../src/parts/LoginChallenge/LoginChallenge.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'
import { getBrowserViewVirtualDom } from '../src/parts/GetBrowserViewVirtualDom/GetBrowserViewVirtualDom.ts'
import * as OverlayId from '../src/parts/OverlayId/OverlayId.ts'

interface RenderOptions extends Partial<Omit<BrowserViewState, 'downloadStates' | 'suggestions' | 'tabs'>> {
  readonly downloadStates?: Readonly<Record<string, string>>
  readonly findState?: Partial<BrowserViewState>
  readonly loginChallenge?: LoginChallenge
  readonly pageSnapshotDom?: readonly VirtualDomNode[]
  readonly suggestions?: readonly unknown[]
  readonly tabs?: readonly Partial<BrowserTab>[]
  readonly undimmedSnapshot?: boolean
}

const withPageSnapshot = (
  tabs: readonly BrowserTab[],
  selectedTabIndex: number,
  inputValue: string,
  dom: readonly VirtualDomNode[],
): readonly BrowserTab[] => {
  if (dom.length === 0) {
    return tabs
  }
  const browserTabs = tabs.length === 0 ? [{ browserViewId: 1, iframeSrc: inputValue } as BrowserTab] : tabs
  return browserTabs.with(selectedTabIndex, { ...browserTabs[selectedTabIndex], pageSnapshot: { css: '', dom } })
}

// Builds a full state from the arguments of the renderer-worker getSimpleBrowserVirtualDom tests.
// Fixtures only spell out the fields a test is about; muted defaults to false like createTab.
const withTabDefaults = (tab: Partial<BrowserTab>): BrowserTab => ({ muted: false, ...tab }) as BrowserTab

const getSimpleBrowserVirtualDom = (options: RenderOptions): readonly VirtualDomNode[] => {
  const {
    downloadStates = {},
    findState,
    loginChallenge,
    pageSnapshotDom = [],
    suggestions = [],
    tabs = [],
    undimmedSnapshot = false,
    ...rest
  } = options
  const defaultState = createDefaultBrowserViewState(1, 'simple-browser://', 0, 0, 800, 600)
  const merged = { ...defaultState, ...findState, ...rest }
  const state: BrowserViewState = {
    ...merged,
    downloadStates: downloadStates as BrowserViewState['downloadStates'],
    loginChallenges: loginChallenge ? [loginChallenge] : [],
    overlayIds: undimmedSnapshot ? [OverlayId.SettingsMenu] : [],
    suggestions: suggestions as readonly BrowserSuggestion[],
    tabs: withPageSnapshot(tabs.map(withTabDefaults), merged.selectedTabIndex, merged.inputValue, pageSnapshotDom),
  }
  return getBrowserViewVirtualDom(state)
}

test('renders a snapshot below the browser header', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: true,
    canGoForward: true,
    inputValue: 'https://example.com',
    isLoading: false,
    snapshot: 'blob:https://example.com/snapshot',
  })

  expect(dom[0].childCount).toBe(3)
  expect(dom.slice(-2)).toStrictEqual([
    {
      childCount: 1,
      className: 'SimpleBrowserSnapshotWrapper',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'SimpleBrowserSnapshot',
      draggable: false,
      src: 'blob:https://example.com/snapshot',
      type: VirtualDomElements.Img,
    },
  ])
})

const renderWithDownloads = (downloadStates: Readonly<Record<string, string>>): readonly VirtualDomNode[] =>
  getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    chromeTheme: 'light',
    downloadStates: downloadStates,
    fullWidth: false,
    history: [],
    historyScrollTop: 0,
    historySearchValue: '',
    historyViewportHeight: 1600,
    inputValue: 'https://example.com',
    isLoading: false,
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabDropIndex: -1,
    tabs: [{ browserViewId: 12 }],
    tabsEnabled: true,
    undimmedSnapshot: false,
  })

test('shows the downloads button while downloading and blue after successful completion', () => {
  expect(renderWithDownloads({})).not.toContainEqual(expect.objectContaining({ ariaLabel: 'Downloads' }))
  expect(renderWithDownloads({ 1: 'downloading' })).toContainEqual(
    expect.objectContaining({ ariaLabel: 'Downloads', className: 'IconButton SimpleBrowserDownloadButton SimpleBrowserDownloadButtonDownloading' }),
  )
  expect(renderWithDownloads({ completed: 'completed' })).toContainEqual(
    expect.objectContaining({ ariaLabel: 'Downloads', className: 'IconButton SimpleBrowserDownloadButton SimpleBrowserDownloadButtonComplete' }),
  )
  expect(renderWithDownloads({ 1: 'failed' })).not.toContainEqual(expect.objectContaining({ ariaLabel: 'Downloads' }))
})

test('renders a Simple Browser snapshot without dimming for the activity bar settings menu', () => {
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: true,
    canGoForward: true,
    chromeTheme: 'light',
    fullWidth: false,
    history: [],
    historyScrollTop: 0,
    historySearchValue: '',
    historyViewportHeight: 1600,
    inputValue: 'https://example.com',
    isLoading: false,
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: 'blob:https://example.com/snapshot',
    suggestions: [],
    tabDropIndex: -1,
    tabs: [],
    tabsEnabled: true,
    undimmedSnapshot: true,
  })

  expect(dom.at(-1)).toMatchObject({
    className: 'SimpleBrowserSnapshot SimpleBrowserSnapshotUndimmed',
  })
})

test('renders history as an interactive browser tab page', () => {
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    chromeTheme: 'light',
    fullWidth: false,
    history: [{ date: Date.UTC(2026, 8, 3, 12, 30), url: 'https://newer.example/docs' }],
    historySearchValue: '',
    inputValue: 'simple-browser-history://',
    isLoading: false,
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabDropIndex: -1,
    tabs: [{ iframeSrc: 'simple-browser-history://', title: 'History' }],
    tabsEnabled: true,
  })

  expect(dom).toContainEqual(expect.objectContaining({ className: expect.stringContaining('SimpleBrowserHistory') }))
  expect(dom).toContainEqual(expect.objectContaining({ className: expect.stringContaining('SimpleBrowserHistorySearchInput') }))
  expect(dom).toContainEqual(expect.objectContaining({ onClick: 'handleClickSimpleBrowserHistoryClear' }))
  expect(dom).toContainEqual(expect.objectContaining({ onClick: 'handleClickSimpleBrowserHistoryRemove' }))
})

test('renders a cached page snapshot through the virtual dom', () => {
  const pageSnapshotDom = [
    {
      childCount: 1,
      className: 'article',
      type: VirtualDomElements.Article,
    },
    {
      childCount: 0,
      text: 'Cached page',
      type: VirtualDomElements.Text,
    },
  ]
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    inputValue: 'https://example.com',
    isLoading: true,
    pageSnapshotDom: pageSnapshotDom,
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabs: [],
    tabsEnabled: true,
  })

  expect(dom).toContainEqual({
    ariaHidden: true,
    childCount: 1,
    className: 'SimpleBrowserPreview',
    inert: true,
    type: VirtualDomElements.Div,
  })
  expect(dom.slice(-2)).toStrictEqual(pageSnapshotDom)
})

test('names the address input so focus can be restored after rendering', () => {
  const dom = getSimpleBrowserVirtualDom({ canGoBack: false, canGoForward: false, inputValue: 'what is', isLoading: false })

  expect(dom).toContainEqual(
    expect.objectContaining({
      name: 'simple-browser-address',
      type: VirtualDomElements.Input,
    }),
  )
})

test('renders an HTTP authentication prompt with a masked password field', () => {
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    chromeTheme: 'light',
    fullWidth: false,
    history: [],
    historySearchValue: '',
    inputValue: 'https://example.com',
    isLoading: false,
    loginChallenge: { host: 'example.com', realm: 'Members', requestId: '12:1' },
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabDropIndex: -1,
    tabs: [],
    tabsEnabled: true,
  })

  expect(dom[0].childCount).toBe(3)
  expect(dom).toContainEqual(expect.objectContaining({ ariaModal: true, className: 'SimpleBrowserLoginDialog', role: 'dialog' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'InputBox SimpleBrowserLoginInput', inputType: 'password', name: 'password' }))
  expect(dom).toContainEqual(expect.objectContaining({ 'data-requestId': '12:1', onSubmit: 'handle-simple-browser-login-submit' }))
})

test('renders the empty tab landing page in the view dom', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabs: [{ browserViewId: 0, iframeSrc: '', title: 'New Tab' }],
  })

  expect(dom).toContainEqual(expect.objectContaining({ className: 'SimpleBrowserNewTabPage', type: VirtualDomElements.Main }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'SimpleBrowserNewTabBrand' }))
  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaLabel: 'Search with Google',
      className: 'SimpleBrowserNewTabSearchInput',
      name: 'simple-browser-new-tab-search',
      type: VirtualDomElements.Input,
    }),
  )
})

test('disables unavailable navigation buttons', () => {
  const dom = getSimpleBrowserVirtualDom({ canGoBack: false, canGoForward: true, inputValue: 'https://example.com', isLoading: false })

  expect(dom.find((node) => node.title === 'Back')).toMatchObject({ disabled: true })
  expect(dom.find((node) => node.title === 'Forward')).toMatchObject({ disabled: false })
})

test('tracks focus anywhere in the simple browser chrome', () => {
  const dom = getSimpleBrowserVirtualDom({ canGoBack: false, canGoForward: false, inputValue: '', isLoading: false })

  expect(dom[0]).toMatchObject({ onFocusIn: 'handleFocusInSimpleBrowser' })
})

test('does not attach an unregistered focus listener to the new tab search input', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    snapshot: '',
    suggestions: [],
    tabs: [{ browserViewId: 0 }],
  })
  const searchInput = dom.find((node) => node.className === 'SimpleBrowserNewTabSearchInput')

  expect(searchInput).toBeDefined()
  expect(searchInput).not.toHaveProperty('onFocus')
  expect(dom[0]).toHaveProperty('onFocusIn', 'handleFocusInSimpleBrowser')
})

test('renders accessible search suggestions above an undimmed snapshot', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: true,
    canGoForward: true,
    inputValue: 'what is',
    isLoading: false,
    selectedSuggestionIndex: 1,
    snapshot: 'blob:https://example.com/snapshot',
    suggestions: ['what is', 'what is my ip'],
  })

  expect(dom[0].childCount).toBe(4)
  expect(dom).toContainEqual({
    childCount: 0,
    className: 'SimpleBrowserSnapshot SimpleBrowserSnapshotSearchSuggestions',
    draggable: false,
    src: 'blob:https://example.com/snapshot',
    type: VirtualDomElements.Img,
  })
  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaSelected: true,
      className: 'SimpleBrowserSuggestion SimpleBrowserSuggestionSelected',
      'data-value': 'what is my ip',
      onClick: 'handleClickSuggestion',
      role: 'option',
    }),
  )
})

test('renders the first matching suggestion inline without changing the input value', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: 'cheese',
    isLoading: false,
    snapshot: '',
    suggestions: [{ favicon: '', type: 'history', value: 'cheeseburger' }],
  })

  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaHidden: true,
      className: 'SimpleBrowserInlineSuggestion',
      'data-value': 'cheeseburger',
    }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ className: 'SimpleBrowserInlineSuggestionSuffix' }))
  const input = dom.find((node) => node.name === 'simple-browser-address')
  expect(input).toBeDefined()
  expect(input).not.toHaveProperty('value')
  expect(dom).toContainEqual(expect.objectContaining({ text: 'burger' }))
})

test('does not render an inline suggestion for an exact match', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: 'cheese',
    isLoading: false,
    snapshot: '',
    suggestions: [{ favicon: '', type: 'search', value: 'cheese' }],
  })

  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'SimpleBrowserInlineSuggestion' }))
})

test('renders the stored favicon for a URL suggestion', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: 'soundcloud',
    isLoading: false,
    snapshot: '',
    suggestions: [
      {
        favicon: 'https://soundcloud.com/favicon.ico',
        type: 'url',
        value: 'https://soundcloud.com',
      },
    ],
  })

  expect(dom).toContainEqual(
    expect.objectContaining({
      className: 'SimpleBrowserSuggestionFavicon',
      crossOrigin: 'anonymous',
      src: 'https://soundcloud.com/favicon.ico',
      type: VirtualDomElements.Img,
    }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ 'data-value': 'https://soundcloud.com' }))
})

test('renders selectable tabs with favicon, title, close, and new tab controls', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    snapshot: '',
    suggestions: [],
    tabs: [{ favicon: 'https://example.com/favicon.png', isAudioPlaying: true, title: 'Example' }],
  })

  expect(dom).toContainEqual(
    expect.objectContaining({
      className: 'SimpleBrowserTab SimpleBrowserTabSelected',
      onContextMenu: 'handleContextMenuSimpleBrowserTab',
      onPointerDown: 'handlePointerDownSimpleBrowserTab',
      role: 'tab',
    }),
  )
  const tabIndex = dom.findIndex((node) => node.className === 'SimpleBrowserTab SimpleBrowserTabSelected')
  expect(dom.slice(tabIndex, tabIndex + 6)).toStrictEqual([
    expect.objectContaining({ childCount: 4, className: 'SimpleBrowserTab SimpleBrowserTabSelected' }),
    { childCount: 1, className: 'SimpleBrowserTabFaviconWrapper', type: VirtualDomElements.Div },
    {
      alt: '',
      childCount: 0,
      className: 'SimpleBrowserTabFavicon',
      crossOrigin: 'anonymous',
      'data-index': 0,
      draggable: false,
      onError: 'HandleErrorSimpleBrowserFavicon',
      src: 'https://example.com/favicon.png',
      type: VirtualDomElements.Img,
    },
    { childCount: 1, className: 'SimpleBrowserTabTitle', type: VirtualDomElements.Span },
    { childCount: 0, text: 'Example', type: VirtualDomElements.Text },
    expect.objectContaining({ className: 'SimpleBrowserTabAudio' }),
  ])
  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaLabel: 'Mute tab',
      ariaPressed: false,
      className: 'SimpleBrowserTabAudio',
      'data-index': 0,
      onClick: 'handleClickSimpleBrowserTabAudio',
      onPointerDown: 'handlePointerDownSimpleBrowserTabAction',
      title: 'Mute tab',
      type: VirtualDomElements.Button,
    }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ className: 'MaskIcon MaskIconUnmute' }))
  expect(dom).toContainEqual(
    expect.objectContaining({
      className: 'SimpleBrowserTabClose',
      onClick: 'handleClickSimpleBrowserTabClose',
      onPointerDown: 'handlePointerDownSimpleBrowserTabAction',
    }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ className: 'SimpleBrowserNewTab', onClick: 'handleClickSimpleBrowserNewTab' }))
})

test('renders a history icon for history tabs without changing website favicons', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    selectedTabIndex: 1,
    snapshot: '',
    suggestions: [],
    tabs: [
      { favicon: 'https://example.com/favicon.png', iframeSrc: 'https://example.com', title: 'Example' },
      { favicon: '', iframeSrc: 'simple-browser-history://', title: 'History' },
    ],
  })

  const historyTabIndex = dom.findIndex((node) => node.className === 'SimpleBrowserTab SimpleBrowserTabSelected')
  expect(dom.slice(historyTabIndex, historyTabIndex + 5)).toStrictEqual([
    expect.objectContaining({ childCount: 3, className: 'SimpleBrowserTab SimpleBrowserTabSelected' }),
    { childCount: 1, className: 'SimpleBrowserTabFaviconWrapper', type: VirtualDomElements.Div },
    {
      ariaHidden: true,
      childCount: 0,
      className: 'SimpleBrowserTabFavicon SimpleBrowserTabHistoryFavicon',
      type: VirtualDomElements.Span,
    },
    { childCount: 1, className: 'SimpleBrowserTabTitle', type: VirtualDomElements.Span },
    { childCount: 0, text: 'History', type: VirtualDomElements.Text },
  ])
  expect(dom).toContainEqual(expect.objectContaining({ src: 'https://example.com/favicon.png' }))
  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'SimpleBrowserTabFavicon SimpleBrowserTabFaviconFallback' }))
})

test('renders a bounded embedded history window at the requested scroll position', () => {
  const entries = Array.from({ length: 10_000 }, (_, index) => ({ date: 10_000 - index, url: `https://example.test/${index}` }))
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    chromeTheme: 'light',
    fullWidth: false,
    history: entries,
    historyScrollTop: 5000 * 56,
    historySearchValue: '',
    historyViewportHeight: 300,
    inputValue: '',
    isLoading: false,
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabDropIndex: -1,
    tabs: [{ iframeSrc: 'simple-browser-history://', title: 'History' }],
    tabsEnabled: true,
  })
  const renderedUrls = dom.filter((node) => node.className === 'SimpleBrowserHistoryUrl').map((node) => node['data-url'])

  expect(renderedUrls.length).toBeLessThan(40)
  expect(renderedUrls).toContain('https://example.test/5000')
})

test('freezes tab sizing through the tab list style', () => {
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    chromeTheme: 'light',
    findState: { tabWidth: 150 },
    fullWidth: false,
    inputValue: '',
    isLoading: false,
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabDropIndex: -1,
    tabs: [{ favicon: '', title: 'Example' }],
    tabsEnabled: true,
  })

  expect(dom.find((node) => node.role === 'tablist')).toMatchObject({
    className: 'SimpleBrowserTabs SimpleBrowserTabsFrozen',
    onPointerOut: 'handlePointerOutSimpleBrowserTabs',
    onPointerOver: 'handlePointerOverSimpleBrowserTabs',
    style: '--SimpleBrowserTabWidth: 150px;',
  })
})

test('omits the audio icon for a silent tab', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    snapshot: '',
    suggestions: [],
    tabs: [{ favicon: '', isAudioPlaying: false, title: 'Example' }],
  })

  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'SimpleBrowserTabAudio' }))
})

test('wraps the fallback favicon in the same fixed-size container', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    snapshot: '',
    suggestions: [],
    tabs: [{ favicon: '', title: 'Example' }],
  })

  const tabIndex = dom.findIndex((node) => node.className === 'SimpleBrowserTab SimpleBrowserTabSelected')
  expect(dom.slice(tabIndex, tabIndex + 5)).toStrictEqual([
    expect.objectContaining({ childCount: 3, className: 'SimpleBrowserTab SimpleBrowserTabSelected' }),
    { childCount: 1, className: 'SimpleBrowserTabFaviconWrapper', type: VirtualDomElements.Div },
    { ariaHidden: true, childCount: 1, className: 'SimpleBrowserTabFavicon SimpleBrowserTabFaviconFallback', type: VirtualDomElements.Span },
    { childCount: 0, text: '◉', type: VirtualDomElements.Text },
    { childCount: 1, className: 'SimpleBrowserTabTitle', type: VirtualDomElements.Span },
  ])
})

test('renders a muted audio button for a muted tab', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    snapshot: '',
    suggestions: [],
    tabs: [{ favicon: '', isAudioPlaying: false, muted: true, title: 'Example' }],
  })

  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaLabel: 'Unmute tab',
      ariaPressed: true,
      className: 'SimpleBrowserTabAudio',
      'data-index': 0,
      onClick: 'handleClickSimpleBrowserTabAudio',
      onPointerDown: 'handlePointerDownSimpleBrowserTabAction',
      title: 'Unmute tab',
      type: VirtualDomElements.Button,
    }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ className: 'MaskIcon MaskIconMute' }))
})

test('omits the audio icon when the audio indicator is disabled', () => {
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: false,
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabs: [{ favicon: '', isAudioPlaying: true, title: 'Example' }],
    tabsEnabled: true,
  })

  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'SimpleBrowserTabAudio' }))
})

test('omits the muted audio icon when the audio indicator is disabled', () => {
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: false,
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabs: [{ favicon: '', isAudioPlaying: false, muted: true, title: 'Example' }],
    tabsEnabled: true,
  })

  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'SimpleBrowserTabAudio' }))
})

test('omits the tab strip when tabs are disabled', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: '',
    suggestions: [],
    tabs: [],
    tabsEnabled: false,
  })

  expect(dom[0].childCount).toBe(1)
  expect(dom).not.toContainEqual(expect.objectContaining({ className: 'SimpleBrowserTabs' }))
})

test('renders the rich tab hover with the full title and memory usage', () => {
  const tabHover = {
    index: 0,
    left: 24,
    statusLabel: 'Memory usage: 42 MB',
    tabLeft: 24,
    tabWidth: 160,
    title: 'A complete page title',
  }
  const dom = getSimpleBrowserVirtualDom({
    audioIndicatorEnabled: true,
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    pageSnapshotDom: [],
    selectedSuggestionIndex: -1,
    selectedTabIndex: 0,
    snapshot: 'blob:https://example.com/snapshot',
    suggestions: [],
    tabHover: tabHover,
    tabs: [{ favicon: '', title: 'Example' }],
    tabsEnabled: true,
  })

  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaDescribedBy: 'SimpleBrowserTabHover',
      ariaLabel: 'Example',
      className: 'SimpleBrowserTab SimpleBrowserTabSelected',
      onPointerOut: 'handlePointerOutSimpleBrowserTab',
      onPointerOver: 'handlePointerOverSimpleBrowserTab',
    }),
  )
  expect(dom).toContainEqual(
    expect.objectContaining({
      className: 'SimpleBrowserTabHover',
      id: 'SimpleBrowserTabHover',
      left: 24,
      role: 'tooltip',
    }),
  )
  expect(dom).toContainEqual(expect.objectContaining({ text: 'A complete page title' }))
  expect(dom).toContainEqual(expect.objectContaining({ className: 'SimpleBrowserTabHoverStatus' }))
  expect(dom).toContainEqual(expect.objectContaining({ text: 'Memory usage: 42 MB' }))
})

test('renders an accessible browser menu button', () => {
  const dom = getSimpleBrowserVirtualDom({ canGoBack: false, canGoForward: false, inputValue: 'https://example.com', isLoading: false })

  expect(dom).toContainEqual(
    expect.objectContaining({
      ariaLabel: 'Customize and control Simple Browser',
      className: 'IconButton SimpleBrowserMenuButton',
      onClick: 'handleClickSimpleBrowserMenu',
      title: 'Customize and control Simple Browser',
    }),
  )
})

test('browser tabs expose native drag events and drop targets', () => {
  const dom = getSimpleBrowserVirtualDom({
    canGoBack: false,
    canGoForward: false,
    inputValue: '',
    isLoading: false,
    selectedSuggestionIndex: -1,
    snapshot: '',
    suggestions: [],
    tabs: [
      { browserViewId: 1, title: 'One' },
      { browserViewId: 2, title: 'Two' },
    ],
  })
  const tabs = dom.filter((node) => node.role === 'tab')
  expect(tabs).toHaveLength(2)
  expect(tabs[0]).toMatchObject({ draggable: true, onDragOver: 'handleDragOverSimpleBrowserTab', onDragStart: 'handleDragStartSimpleBrowserTab' })
  expect(dom.find((node) => node.role === 'tablist')).toMatchObject({ onDrop: 'handleDropSimpleBrowserTab' })
})
