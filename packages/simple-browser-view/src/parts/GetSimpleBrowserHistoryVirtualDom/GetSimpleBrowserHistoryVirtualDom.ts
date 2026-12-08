import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import type { HistoryEntry } from '../HistoryEntry/HistoryEntry.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as HtmlInputType from '../HtmlInputType/HtmlInputType.ts'
import * as TabIndex from '../TabIndex/TabIndex.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

interface FilteredEntry {
  readonly entry: HistoryEntry
  readonly index: number
}

interface FilteredEntriesCacheItem {
  readonly filteredEntries: readonly FilteredEntry[]
  readonly query: string
}

export const rowHeight = 56
const overscan = 8
const defaultViewportHeight = 1600
const filteredEntriesCache = new WeakMap<readonly HistoryEntry[], FilteredEntriesCacheItem>()

const secondaryButtonClassName = mergeClassNames(ClassNames.Button, ClassNames.ButtonSecondary)
const searchInputClassName = mergeClassNames(ClassNames.InputBox, 'SimpleBrowserHistorySearchInput')
const removeButtonClassName = mergeClassNames(ClassNames.Button, ClassNames.ButtonSecondary, 'SimpleBrowserHistoryRemove')

// The history can render inside the Simple Browser viewlet, whose stylesheet does not make these containers flex
// layouts. Keep the same inline layout as the renderer-worker implementation.
const rootNode: VirtualDomNode = {
  childCount: 1,
  className: mergeClassNames(ClassNames.Viewlet, 'SimpleBrowserHistory'),
  // eslint-disable-next-line virtual-dom/no-inline-style
  style: 'display: flex; min-height: 0; overflow: hidden;',
  type: VirtualDomElements.Div,
}

const contentNode: VirtualDomNode = {
  childCount: 3,
  className: 'SimpleBrowserHistoryContent',
  // eslint-disable-next-line virtual-dom/no-inline-style
  style: 'display: flex; flex-direction: column; height: 100%; min-height: 0;',
  type: VirtualDomElements.Div,
}

const headingNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserHistoryHeading',
  type: VirtualDomElements.H1,
}

const controlsNode: VirtualDomNode = {
  childCount: 2,
  className: 'SimpleBrowserHistoryControls',
  type: VirtualDomElements.Div,
}

const clearButtonNode: VirtualDomNode = {
  childCount: 1,
  className: secondaryButtonClassName,
  onClick: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryClear,
  type: VirtualDomElements.Button,
}

const viewportNode: VirtualDomNode = {
  ariaLabel: UiStrings.HistoryEntries,
  childCount: 1,
  className: 'SimpleBrowserHistoryListViewport',
  onScroll: DomEventListenerFunctions.HandleScrollSimpleBrowserHistory,
  tabIndex: TabIndex.Focusable,
  type: VirtualDomElements.Div,
}

const emptyNode: VirtualDomNode = {
  childCount: 1,
  className: 'SimpleBrowserHistoryEmpty',
  type: VirtualDomElements.P,
}

const entryNode: VirtualDomNode = {
  childCount: 3,
  className: 'SimpleBrowserHistoryEntry',
  type: VirtualDomElements.Li,
}

const formatDate = (date: number): string => {
  return new Date(date).toLocaleString()
}

const getFilteredEntries = (entries: readonly HistoryEntry[], searchValue: string): readonly FilteredEntry[] => {
  const query = searchValue.trim().toLowerCase()
  const cached = filteredEntriesCache.get(entries)
  if (cached?.query === query) {
    return cached.filteredEntries
  }
  const filteredEntries: FilteredEntry[] = []
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]
    if (!query || entry.url.toLowerCase().includes(query)) {
      filteredEntries.push({ entry, index })
    }
  }
  filteredEntriesCache.set(entries, { filteredEntries, query })
  return filteredEntries
}

const getEntryVirtualDom = ({ entry, index }: FilteredEntry): readonly VirtualDomNode[] => [
  entryNode,
  { childCount: 1, className: 'SimpleBrowserHistoryDate', dateTime: new Date(entry.date).toISOString(), type: VirtualDomElements.Time },
  text(formatDate(entry.date)),
  {
    childCount: 1,
    className: 'SimpleBrowserHistoryUrl',
    'data-url': entry.url,
    href: entry.url,
    onClick: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryUrl,
    rel: 'noopener noreferrer',
    target: '_blank',
    title: entry.url,
    type: VirtualDomElements.A,
  },
  text(entry.url),
  {
    ariaLabel: UiStrings.removeFromHistory(entry.url),
    childCount: 1,
    className: removeButtonClassName,
    'data-index': index,
    onClick: DomEventListenerFunctions.HandleClickSimpleBrowserHistoryRemove,
    type: VirtualDomElements.Button,
  },
  text(UiStrings.Remove),
]

const getListNode = (entryCount: number, visibleCount: number, topPadding: number, bottomPadding: number): VirtualDomNode => ({
  childCount: visibleCount,
  className: 'SimpleBrowserHistoryList',
  // Virtualized list geometry depends on the scroll position of this instance.
  // eslint-disable-next-line virtual-dom/no-inline-style
  style: `box-sizing: border-box; height: ${entryCount * rowHeight}px; padding-top: ${topPadding}px; padding-bottom: ${bottomPadding}px;`,
  type: VirtualDomElements.Ul,
})

export const getSimpleBrowserHistoryVirtualDom = (
  entries: readonly HistoryEntry[],
  searchValue: string,
  inputValue: string = searchValue,
  scrollTop: number = 0,
  viewportHeight: number = defaultViewportHeight,
): readonly VirtualDomNode[] => {
  const filteredEntries = getFilteredEntries(entries, searchValue)
  const firstVisibleIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan)
  const lastVisibleIndex = Math.min(filteredEntries.length, Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan)
  const visibleEntries = filteredEntries.slice(firstVisibleIndex, lastVisibleIndex)
  const dom: VirtualDomNode[] = [
    rootNode,
    contentNode,
    headingNode,
    text(UiStrings.History),
    controlsNode,
    {
      ariaLabel: UiStrings.SearchHistory,
      childCount: 0,
      className: searchInputClassName,
      inputType: HtmlInputType.Search,
      onInput: DomEventListenerFunctions.HandleInputSimpleBrowserHistory,
      placeholder: UiStrings.SearchHistory,
      type: VirtualDomElements.Input,
      value: inputValue,
    },
    clearButtonNode,
    text(UiStrings.ClearHistory),
    viewportNode,
  ]
  if (filteredEntries.length === 0) {
    dom.push(emptyNode, text(searchValue ? UiStrings.NoMatchingHistoryEntries : UiStrings.NoHistoryEntries))
    return dom
  }
  const topPadding = firstVisibleIndex * rowHeight
  const bottomPadding = Math.max(0, (filteredEntries.length - lastVisibleIndex) * rowHeight)
  dom.push(getListNode(filteredEntries.length, visibleEntries.length, topPadding, bottomPadding))
  for (const visibleEntry of visibleEntries) {
    dom.push(...getEntryVirtualDom(visibleEntry))
  }
  return dom
}
