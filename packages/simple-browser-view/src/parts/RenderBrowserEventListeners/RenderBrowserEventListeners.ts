import type { DomEventListener } from '../DomEventListener/DomEventListener.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as RenderAddressEventListeners from '../RenderAddressEventListeners/RenderAddressEventListeners.ts'

// Listener params name SimpleBrowser commands followed by the event values they receive.
export const renderBrowserEventListeners = (): readonly DomEventListener[] => [
  ...RenderAddressEventListeners.renderAddressEventListeners(),
  { name: DomEventListenerFunctions.HandleClickOpenExternal, params: ['openExternal'] },
  { name: DomEventListenerFunctions.HandleSimpleBrowserFindInput, params: ['handleFindInput', 'event.target.value'] },
  { name: DomEventListenerFunctions.HandleSimpleBrowserFindCase, params: ['toggleFindMatchCase'] },
  { name: DomEventListenerFunctions.HandleSimpleBrowserFindNext, params: ['findNext'] },
  { name: DomEventListenerFunctions.HandleSimpleBrowserFindPrevious, params: ['findPrevious'] },
  { name: DomEventListenerFunctions.HandleSimpleBrowserFindClose, params: ['closeFind'] },
  { name: DomEventListenerFunctions.HandleSubmitSimpleBrowserAddress, params: ['go'], preventDefault: true },
  {
    name: DomEventListenerFunctions.HandleSimpleBrowserLoginSubmit,
    params: [
      'submitLogin',
      'event.currentTarget.dataset.requestId',
      'event.currentTarget.elements.username.value',
      'event.currentTarget.elements.password.value',
    ],
    preventDefault: true,
  },
  {
    name: DomEventListenerFunctions.HandleSimpleBrowserLoginKeyDown,
    params: ['cancelLoginOnEscape', 'event.currentTarget.dataset.requestId', 'event.key'],
  },
  { name: DomEventListenerFunctions.HandleSimpleBrowserLoginCancel, params: ['cancelLogin', 'event.currentTarget.dataset.requestId'] },
  { name: DomEventListenerFunctions.HandlePointerDownSimpleBrowserSuggestion, params: ['handleSuggestionPointerDown'], preventDefault: true },
  { name: DomEventListenerFunctions.HandleClickSuggestion, params: ['acceptSuggestion', 'event.currentTarget.dataset.value'] },
  {
    name: DomEventListenerFunctions.HandleErrorSimpleBrowserFavicon,
    params: ['handleFaviconError', 'event.target.dataset.index', 'event.target.src'],
  },
  { name: DomEventListenerFunctions.HandleClickSimpleBrowserFullWidth, params: ['toggleFullWidth'] },
  {
    name: DomEventListenerFunctions.HandleClickBackward,
    params: ['backward'],
  },
  {
    name: DomEventListenerFunctions.HandleClickForward,
    params: ['forward'],
  },
  {
    name: DomEventListenerFunctions.HandleClickReload,
    params: ['reload'],
  },
  {
    name: DomEventListenerFunctions.HandleInput,
    params: ['handleInput', 'event.target.value'],
  },
  {
    name: DomEventListenerFunctions.HandleInputSimpleBrowserHistory,
    params: ['handleHistoryInput', 'event.target.value'],
  },
  {
    name: DomEventListenerFunctions.HandleScrollSimpleBrowserHistory,
    params: ['handleHistoryScroll', 'event.target.scrollTop', 'event.target.clientHeight'],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryClear,
    params: ['clearHistory'],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryRemove,
    params: ['removeHistoryEntry', 'event.currentTarget.dataset.index'],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryUrl,
    params: ['setUrl', 'event.currentTarget.dataset.url'],
    preventDefault: true,
  },
  {
    name: DomEventListenerFunctions.HandleFocusInSimpleBrowser,
    params: ['handleFocusIn', 'event.target.name'],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserTabClose,
    params: ['closeTab', 'event.currentTarget.dataset.index'],
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserTabAudio,
    params: ['muteTab', 'event.currentTarget.dataset.index'],
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandleContextMenuSimpleBrowserTab,
    params: ['handleTabContextMenu', 'event.currentTarget.dataset.index', 'event.clientX', 'event.clientY'],
  },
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
  {
    name: DomEventListenerFunctions.HandleDragStartSimpleBrowserTab,
    params: ['handleTabDragStart'],
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandleDragEndSimpleBrowserTab,
    params: ['resetTabDrag'],
  },
  {
    name: DomEventListenerFunctions.HandlePointerUpSimpleBrowserTab,
    params: ['resetTabDrag'],
  },
  {
    name: DomEventListenerFunctions.HandleDragOverSimpleBrowserTab,
    params: [
      'handleTabDragOver',
      'event.currentTarget.dataset.index',
      'event.currentTarget.offsetLeft',
      'event.currentTarget.offsetWidth',
      'event.currentTarget.parentElement.scrollLeft',
      'event.clientX',
    ],
    preventDefault: true,
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandleDragOverSimpleBrowserTabs,
    params: ['handleTabsDragOver'],
    preventDefault: true,
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandleDragLeaveSimpleBrowserTab,
    params: ['handleTabDragLeave', 'event.clientX', 'event.clientY'],
  },
  {
    name: DomEventListenerFunctions.HandleDropSimpleBrowserTab,
    params: ['handleTabDrop'],
    preventDefault: true,
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandlePointerDownSimpleBrowserTabAction,
    params: ['hideTabHover'],
    stopPropagation: true,
  },
  {
    name: DomEventListenerFunctions.HandlePointerOutSimpleBrowserTabs,
    params: ['handleTabsPointerOut', 'event.clientX', 'event.clientY'],
  },
  {
    name: DomEventListenerFunctions.HandlePointerOverSimpleBrowserTabs,
    params: ['handleTabsPointerOver', 'event.currentTarget.firstElementChild.firstElementChild.offsetWidth'],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserNewTab,
    params: ['createNewTab'],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserMenu,
    params: [
      'showMenu',
      'event.clientX',
      'event.currentTarget.parentElement.offsetTop',
      'event.currentTarget.offsetTop',
      'event.currentTarget.offsetHeight',
    ],
  },
  {
    name: DomEventListenerFunctions.HandleClickSimpleBrowserDownloads,
    params: [
      'showDownloadsMenu',
      'event.clientX',
      'event.currentTarget.parentElement.offsetTop',
      'event.currentTarget.offsetTop',
      'event.currentTarget.offsetHeight',
    ],
  },
]
