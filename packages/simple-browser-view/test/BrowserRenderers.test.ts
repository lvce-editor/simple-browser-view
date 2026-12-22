import { expect, test } from '@jest/globals'
import type { BrowserRenderer } from '../src/parts/BrowserRenderers/BrowserRenderers.ts'
import type { BrowserViewState } from '../src/parts/BrowserViewState/BrowserViewState.ts'
import type { RenderCommand } from '../src/parts/RenderCommand/RenderCommand.ts'
import * as BrowserRenderers from '../src/parts/BrowserRenderers/BrowserRenderers.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'
import * as DomEventListenerFunctions from '../src/parts/DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as RenderBrowserEventListeners from '../src/parts/RenderBrowserEventListeners/RenderBrowserEventListeners.ts'

// The renderer-worker tests use partial states; complete them with shared defaults so unchanged fields stay identical.
const defaultState = createDefaultBrowserViewState(42, 'simple-browser://', 0, 0, 800, 600)

const withDefaults = (state: object): BrowserViewState => ({ ...defaultState, ...state })

const apply = (renderer: BrowserRenderer, oldState: object, newState: object): readonly RenderCommand[] =>
  renderer.apply(withDefaults(oldState), withDefaults(newState))

const isEqual = (renderer: BrowserRenderer, oldState: object, newState: object): boolean =>
  renderer.isEqual(withDefaults(oldState), withDefaults(newState))

const state = {
  browserViewId: 12,
  canGoBack: false,
  canGoForward: false,
  iframeSrc: 'https://example.com',
  inputValue: 'w',
  isLoading: false,
  selectedSuggestionIndex: -1,
  snapshot: '',
  suggestions: [],
  uid: 42,
}

test('does not rerender the native address input while typing', () => {
  const newState = {
    ...state,
    inputValue: 'wh',
  }

  expect(isEqual(BrowserRenderers.renderDom, state, newState)).toBe(true)
})

test('renders the title through the parent title contract', () => {
  const oldState = { ...state, title: 'Simple Browser' }
  const newState = { ...state, title: 'Lvce Editor · GitHub' }

  expect(BrowserRenderers.renderTitle.isEqual(withDefaults(oldState), withDefaults(newState))).toBe(false)
  expect(BrowserRenderers.renderTitle.apply(withDefaults(oldState), withDefaults(newState))).toBe('Lvce Editor · GitHub')
  expect(BrowserRenderers.renderers).not.toContain(BrowserRenderers.renderTitle)
})

test('rerenders when suggestions change', () => {
  const newState = {
    ...state,
    suggestions: ['what is'],
  }

  expect(isEqual(BrowserRenderers.renderDom, state, newState)).toBe(false)
})

test('rerenders the snapshot when the activity bar settings menu opens', () => {
  const oldState = {
    ...state,
    overlayIds: ['menu'],
  }
  const newState = {
    ...oldState,
    overlayIds: ['settings-menu'],
  }

  expect(isEqual(BrowserRenderers.renderDom, oldState, newState)).toBe(false)
})

test('updates inline completion when the input changes but suggestions stay the same', () => {
  const oldState = { ...state, inputValue: 'what is', suggestions: ['what is'] }
  const newState = { ...oldState, inputValue: 'what' }

  expect(isEqual(BrowserRenderers.renderDom, oldState, newState)).toBe(false)
  const commands = apply(BrowserRenderers.renderDom, oldState, newState)
  expect(commands[0][2]).not.toContainEqual(expect.objectContaining({ key: 'value' }))
})

test('rerenders when the audio indicator setting changes', () => {
  const oldState = {
    ...state,
    audioIndicatorEnabled: true,
  }
  const newState = {
    ...state,
    audioIndicatorEnabled: false,
  }

  expect(isEqual(BrowserRenderers.renderDom, oldState, newState)).toBe(false)
})

test('rerenders when a tab is muted', () => {
  const oldState = {
    ...state,
    tabs: [{ browserViewId: 12, favicon: '', isAudioPlaying: true, muted: false, title: 'Example' }],
  }
  const newState = {
    ...state,
    tabs: [{ browserViewId: 12, favicon: '', isAudioPlaying: true, muted: true, title: 'Example' }],
  }

  expect(isEqual(BrowserRenderers.renderDom, oldState, newState)).toBe(false)
})

test('renders suggestions incrementally without taking keyboard focus', () => {
  const newState = {
    ...state,
    suggestions: ['what is'],
  }

  const commands = apply(BrowserRenderers.renderDom, state, newState)

  expect(commands[0].slice(0, 2)).toStrictEqual(['Viewlet.setTreePatches', 42])
  expect(commands[0][2]).not.toHaveLength(0)
  expect(commands.some((command) => command[0] === 'Viewlet.focusElementByName')).toBe(false)
})

test('renders the initial dom in full', () => {
  const oldState = {
    ...state,
    browserViewId: 0,
  }

  const commands = apply(BrowserRenderers.renderDom, oldState, state)

  expect(commands).toHaveLength(1)
  expect(commands[0].slice(0, 2)).toStrictEqual(['Viewlet.setDom2', 42])
})

test('keeps the browser root when adding history suggestions without an inline completion', () => {
  const oldState = { ...state, iframeSrc: '', inputValue: 'example' }
  const newState = { ...oldState, suggestions: [{ favicon: '', type: 'url', value: 'https://example.com' }] }

  const commands = apply(BrowserRenderers.renderDom, oldState, newState)

  expect(commands[0].slice(0, 2)).toStrictEqual(['Viewlet.setTreePatches', 42])
  const suggestionsNode = expect.objectContaining({ className: 'SimpleBrowserSuggestions' })
  expect(commands[0][2]).toStrictEqual([expect.objectContaining({ nodes: expect.arrayContaining([suggestionsNode]), type: 6 })])
})

test('does not focus the address input after suggestions close', () => {
  const oldState = {
    ...state,
    suggestions: ['what is'],
  }

  const commands = apply(BrowserRenderers.renderDom, oldState, state)

  expect(commands).toHaveLength(1)
})

test('synchronizes the native address value when selecting another tab', () => {
  const oldState = { ...state, browserViewId: 12, inputValue: 'https://example.com' }
  const newState = { ...state, browserViewId: 13, inputValue: '' }

  expect(isEqual(BrowserRenderers.renderAddressValue, oldState, newState)).toBe(false)
  expect(apply(BrowserRenderers.renderAddressValue, oldState, newState)).toStrictEqual([['Viewlet.setValueByName', 42, 'simple-browser-address', '']])
})

test('synchronizes the address after navigation in the current tab', () => {
  const newState = { ...state, iframeSrc: 'https://other.example', inputValue: 'https://other.example' }

  expect(isEqual(BrowserRenderers.renderAddressValue, state, newState)).toBe(false)
  expect(apply(BrowserRenderers.renderAddressValue, state, newState)).toStrictEqual([
    ['Viewlet.setValueByName', 42, 'simple-browser-address', 'https://other.example'],
  ])
})

test('does not overwrite newer native typing when suggestions arrive', () => {
  const newState = { ...state, inputValue: 'wh', suggestions: ['what is'] }

  expect(isEqual(BrowserRenderers.renderAddressValue, state, newState)).toBe(true)
  const patches = apply(BrowserRenderers.renderDom, state, newState)[0][2]
  expect(patches).not.toContainEqual(expect.objectContaining({ key: 'value' }))
})

test('synchronizes the address when navigating to the same URL again', () => {
  const newState = { ...state, addressValueVersion: 1 }

  expect(isEqual(BrowserRenderers.renderAddressValue, state, newState)).toBe(false)
})

test('focuses the address input for a new empty tab', () => {
  const oldState = { ...state, focusAddressVersion: 0 }
  const newState = { ...state, focusAddressVersion: 1 }

  expect(isEqual(BrowserRenderers.renderFocusAddress, oldState, newState)).toBe(false)
  expect(apply(BrowserRenderers.renderFocusAddress, oldState, newState)).toStrictEqual([['Viewlet.focusElementByName', 42, 'simple-browser-address']])
})

test('adopts scoped css while a cached page preview is visible', () => {
  const pageSnapshot = {
    css: '.card { color: red; }',
    dom: [{ childCount: 0, className: 'card', type: 4 }],
  }
  const oldState = { ...state, selectedTabIndex: 0, tabs: [{ browserViewId: 12 }] }
  const newState = { ...oldState, tabs: [{ browserViewId: 18, pageSnapshot }] }

  expect(isEqual(BrowserRenderers.renderPageSnapshotCss, oldState, newState)).toBe(false)
  expect(apply(BrowserRenderers.renderPageSnapshotCss, oldState, newState)).toStrictEqual([
    ['Viewlet.setCss', 'simple-browser-preview-42', '.SimpleBrowserPreview {\n.card { color: red; }\n}'],
  ])
})

test('removes cached page css when the real page becomes visible', () => {
  const pageSnapshot = {
    css: '.card { color: red; }',
    dom: [{ childCount: 0, className: 'card', type: 4 }],
  }
  const oldState = { ...state, selectedTabIndex: 0, tabs: [{ browserViewId: 18, pageSnapshot }] }
  const newState = { ...oldState, tabs: [{ browserViewId: 18 }] }

  expect(apply(BrowserRenderers.renderPageSnapshotCss, oldState, newState)).toStrictEqual([['Viewlet.setCss', 'simple-browser-preview-42', '']])
})

test('routes the browser menu button click with its bottom-edge coordinates', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name: 'handleClickSimpleBrowserMenu',
    params: [
      // eslint-disable-next-line virtual-dom/no-shared-event-listener-handlers -- The listener invokes the existing showMenu command.
      'showMenu',
      'event.clientX',
      'event.currentTarget.parentElement.offsetTop',
      'event.currentTarget.offsetTop',
      'event.currentTarget.offsetHeight',
    ],
  })
})

test.each([
  [DomEventListenerFunctions.HandleClickBackward, 'backward'],
  [DomEventListenerFunctions.HandleClickForward, 'forward'],
  [DomEventListenerFunctions.HandleClickReload, 'reload'],
])('routes %s to the %s command', async (name, command) => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name,
    params: [command],
  })
})

test('routes address input changes to the simple browser state', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name: DomEventListenerFunctions.HandleInput,
    params: ['handleInput', 'event.target.value'],
  })
})

test('routes history link clicks to navigation without following the anchor', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryUrl,
    params: ['setUrl', 'event.currentTarget.dataset.url'],
    preventDefault: true,
  })
})

test('routes browser chrome focus with the focused element name', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name: DomEventListenerFunctions.HandleFocusInSimpleBrowser,
    params: ['handleFocusIn', 'event.target.name'],
  })
})

test('routes tab context-menu events with the tab index and pointer coordinates', async () => {
  const listener = RenderBrowserEventListeners.renderBrowserEventListeners().find(
    (candidate) => candidate.name === DomEventListenerFunctions.HandleContextMenuSimpleBrowserTab,
  )

  expect(listener).toStrictEqual({
    name: DomEventListenerFunctions.HandleContextMenuSimpleBrowserTab,
    params: ['handleTabContextMenu', 'event.currentTarget.dataset.index', 'event.clientX', 'event.clientY'],
  })
})

test('routes tab pointer events to show and hide the rich hover', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toStrictEqual(
    expect.arrayContaining([
      {
        name: DomEventListenerFunctions.HandlePointerOverSimpleBrowserTab,
        params: [
          'showTabHover',
          'event.currentTarget.dataset.index',
          'event.currentTarget.offsetLeft',
          'event.currentTarget.offsetWidth',
          'event.currentTarget.parentElement.scrollLeft',
        ],
      },
      {
        name: DomEventListenerFunctions.HandlePointerOutSimpleBrowserTab,
        params: ['hideTabHover', 'event.currentTarget.dataset.index', 'event.clientX', 'event.clientY'],
      },
      {
        name: DomEventListenerFunctions.HandlePointerDownSimpleBrowserTab,
        params: ['handleTabPointerDown', 'event.currentTarget.dataset.index', 'event.button'],
      },
    ]),
  )
})

test('routes tab list pointer events for freezing and restoring tab sizing', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toStrictEqual(
    expect.arrayContaining([
      {
        name: DomEventListenerFunctions.HandlePointerOverSimpleBrowserTabs,
        params: ['handleTabsPointerOver', 'event.currentTarget.firstElementChild.firstElementChild.offsetWidth'],
      },
      {
        name: DomEventListenerFunctions.HandlePointerOutSimpleBrowserTabs,
        params: ['handleTabsPointerOut', 'event.clientX', 'event.clientY'],
      },
    ]),
  )
})

test('rerenders when the frozen tab width changes', () => {
  const oldState = { ...state, tabWidth: 180 }
  const newState = { ...state, tabWidth: 120 }

  expect(isEqual(BrowserRenderers.renderDom, oldState, newState)).toBe(false)
})

test('routes audio button clicks to mute the tab without selecting it', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name: DomEventListenerFunctions.HandleClickSimpleBrowserTabAudio,
    params: ['muteTab', 'event.currentTarget.dataset.index'],
    stopPropagation: true,
  })
})

test('tab action pointer presses dismiss the hover without selecting the tab', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toContainEqual({
    name: DomEventListenerFunctions.HandlePointerDownSimpleBrowserTabAction,
    params: ['hideTabHover'],
    stopPropagation: true,
  })
})

test('registers the worker-owned address focus and blur listeners', async () => {
  expect(RenderBrowserEventListeners.renderBrowserEventListeners()).toStrictEqual(
    expect.arrayContaining([
      { name: 'handleAddressFocus', params: ['handleAddressFocus', 'event.target.value'] },
      { name: 'handleAddressBlur', params: ['handleAddressBlur'] },
      // eslint-disable-next-line virtual-dom/no-shared-event-listener-handlers -- The listener invokes the existing openExternal command.
      { name: 'handleClickOpenExternal', params: ['openExternal'] },
    ]),
  )
})

test('patches web preview tab hover without replacing the live preview or close button', () => {
  const oldState = {
    ...state,
    browserViewId: 0,
    overlayIds: [],
    selectedTabIndex: 0,
    tabs: [{ browserViewId: 0, previewUid: 100, title: 'HTML Preview' }],
    tabsEnabled: true,
  }
  const newState = { ...oldState, tabWidth: 158 }
  const commands = apply(BrowserRenderers.renderDom, oldState, newState)
  expect(commands[0].slice(0, 2)).toStrictEqual(['Viewlet.setTreePatches', 42])
  expect(commands[0][2]).toStrictEqual([
    { index: 0, type: 7 },
    expect.objectContaining({ key: 'className', value: 'SimpleBrowserTabs SimpleBrowserTabsFrozen' }),
    expect.objectContaining({ key: 'style', value: '--SimpleBrowserTabWidth: 158px;' }),
  ])
})
