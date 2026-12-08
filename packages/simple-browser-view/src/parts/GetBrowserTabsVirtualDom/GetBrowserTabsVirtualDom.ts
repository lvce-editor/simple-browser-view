import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { mergeClassNames, text } from '@lvce-editor/virtual-dom-worker'
import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { TabHover } from '../TabHover/TabHover.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'
import * as TabIndex from '../TabIndex/TabIndex.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

export interface BrowserTabsOptions {
  readonly audioIndicatorEnabled: boolean
  readonly selectedTabIndex: number
  readonly tabDropIndex: number
  readonly tabHover: TabHover | undefined
  readonly tabs: readonly BrowserTab[]
  readonly tabWidth: number | undefined
}

const faviconWrapperNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserTabFaviconWrapper,
  type: VirtualDomElements.Div,
}

const historyFaviconNode: VirtualDomNode = {
  ariaHidden: true,
  childCount: 0,
  className: mergeClassNames(ClassNames.SimpleBrowserTabFavicon, ClassNames.SimpleBrowserTabHistoryFavicon),
  type: VirtualDomElements.Span,
}

const fallbackFaviconNode: VirtualDomNode = {
  ariaHidden: true,
  childCount: 1,
  className: mergeClassNames(ClassNames.SimpleBrowserTabFavicon, ClassNames.SimpleBrowserTabFaviconFallback),
  type: VirtualDomElements.Span,
}

const tabTitleNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserTabTitle,
  type: VirtualDomElements.Span,
}

const muteIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconMute),
  type: VirtualDomElements.Div,
}

const unmuteIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconUnmute),
  type: VirtualDomElements.Div,
}

const closeIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconClose),
  type: VirtualDomElements.Div,
}

const newTabButtonNode: VirtualDomNode = {
  ariaLabel: UiStrings.NewTab,
  childCount: 1,
  className: ClassNames.SimpleBrowserNewTab,
  onClick: DomEventListenerFunctions.HandleClickSimpleBrowserNewTab,
  title: UiStrings.NewTab,
  type: VirtualDomElements.Button,
}

const addIconNode: VirtualDomNode = {
  childCount: 0,
  className: mergeClassNames(ClassNames.MaskIcon, ClassNames.MaskIconAdd),
  type: VirtualDomElements.Div,
}

const selectedTabClassName = mergeClassNames(ClassNames.SimpleBrowserTab, ClassNames.SimpleBrowserTabSelected)
const frozenTabsClassName = mergeClassNames(ClassNames.SimpleBrowserTabs, ClassNames.SimpleBrowserTabsFrozen)

const getTabTitle = (tab: BrowserTab): string => tab.title || UiStrings.NewTab

const getDropClassName = (index: number, tabCount: number, tabDropIndex: number): string => {
  if (tabDropIndex === index) {
    return ClassNames.SimpleBrowserTabDropBefore
  }
  if (tabDropIndex === tabCount && index === tabCount - 1) {
    return ClassNames.SimpleBrowserTabDropAfter
  }
  return ''
}

const getFaviconVirtualDom = (tab: BrowserTab, index: number): readonly VirtualDomNode[] => {
  if (SimpleBrowserUrl.isHistoryUrl(tab.iframeSrc)) {
    return [faviconWrapperNode, historyFaviconNode]
  }
  if (tab.favicon) {
    return [
      faviconWrapperNode,
      {
        alt: '',
        childCount: 0,
        className: ClassNames.SimpleBrowserTabFavicon,
        crossOrigin: 'anonymous',
        'data-index': index,
        draggable: false,
        onError: DomEventListenerFunctions.HandleErrorSimpleBrowserFavicon,
        src: tab.favicon,
        type: VirtualDomElements.Img,
      },
    ]
  }
  return [faviconWrapperNode, fallbackFaviconNode, text('◉')]
}

const getAudioVirtualDom = (isMuted: boolean, index: number): readonly VirtualDomNode[] => {
  const audioLabel = isMuted ? UiStrings.UnmuteTabLowerCase : UiStrings.MuteTabLowerCase
  return [
    {
      ariaLabel: audioLabel,
      ariaPressed: isMuted,
      childCount: 1,
      className: ClassNames.SimpleBrowserTabAudio,
      'data-index': index,
      onClick: DomEventListenerFunctions.HandleClickSimpleBrowserTabAudio,
      onPointerDown: DomEventListenerFunctions.HandlePointerDownSimpleBrowserTabAction,
      title: audioLabel,
      type: VirtualDomElements.Button,
    },
    isMuted ? muteIconNode : unmuteIconNode,
  ]
}

const getOptionalAudioVirtualDom = (showAudioIndicator: boolean, isMuted: boolean, index: number): readonly VirtualDomNode[] => {
  if (!showAudioIndicator) {
    return []
  }
  return getAudioVirtualDom(isMuted, index)
}

const getTabVirtualDom = (tab: BrowserTab, index: number, options: BrowserTabsOptions): readonly VirtualDomNode[] => {
  const { audioIndicatorEnabled, selectedTabIndex, tabDropIndex, tabHover, tabs } = options
  const isSelected = index === selectedTabIndex
  const isMuted = tab.muted === true
  const showAudioIndicator = audioIndicatorEnabled && (tab.isAudioPlaying || isMuted)
  const title = getTabTitle(tab)
  return [
    {
      ariaDescribedBy: tabHover?.index === index ? ClassNames.SimpleBrowserTabHover : undefined,
      ariaLabel: title,
      ariaSelected: isSelected,
      childCount: 3 + (showAudioIndicator ? 1 : 0),
      className: mergeClassNames(isSelected ? selectedTabClassName : ClassNames.SimpleBrowserTab, getDropClassName(index, tabs.length, tabDropIndex)),
      'data-index': index,
      draggable: true,
      onContextMenu: DomEventListenerFunctions.HandleContextMenuSimpleBrowserTab,
      onDragEnd: DomEventListenerFunctions.HandleDragEndSimpleBrowserTab,
      onDragOver: DomEventListenerFunctions.HandleDragOverSimpleBrowserTab,
      onDragStart: DomEventListenerFunctions.HandleDragStartSimpleBrowserTab,
      onPointerDown: DomEventListenerFunctions.HandlePointerDownSimpleBrowserTab,
      onPointerOut: DomEventListenerFunctions.HandlePointerOutSimpleBrowserTab,
      onPointerOver: DomEventListenerFunctions.HandlePointerOverSimpleBrowserTab,
      role: AriaRoles.Tab,
      tabIndex: isSelected ? TabIndex.Focusable : TabIndex.NotFocusable,
      type: VirtualDomElements.Div,
    },
    ...getFaviconVirtualDom(tab, index),
    tabTitleNode,
    text(title),
    ...getOptionalAudioVirtualDom(showAudioIndicator, isMuted, index),
    {
      ariaLabel: UiStrings.close(title),
      childCount: 1,
      className: ClassNames.SimpleBrowserTabClose,
      'data-index': index,
      onClick: DomEventListenerFunctions.HandleClickSimpleBrowserTabClose,
      onPointerDown: DomEventListenerFunctions.HandlePointerDownSimpleBrowserTabAction,
      title: UiStrings.CloseTab,
      type: VirtualDomElements.Button,
    },
    closeIconNode,
  ]
}

const getTabsNode = (tabWidth: number | undefined): VirtualDomNode => {
  const node: VirtualDomNode = {
    ariaLabel: UiStrings.BrowserTabs,
    childCount: 2,
    className: tabWidth === undefined ? ClassNames.SimpleBrowserTabs : frozenTabsClassName,
    onDragLeave: DomEventListenerFunctions.HandleDragLeaveSimpleBrowserTab,
    onDragOver: DomEventListenerFunctions.HandleDragOverSimpleBrowserTabs,
    onDrop: DomEventListenerFunctions.HandleDropSimpleBrowserTab,
    onPointerOut: DomEventListenerFunctions.HandlePointerOutSimpleBrowserTabs,
    onPointerOver: DomEventListenerFunctions.HandlePointerOverSimpleBrowserTabs,
    onPointerUp: DomEventListenerFunctions.HandlePointerUpSimpleBrowserTab,
    role: AriaRoles.TabList,
    type: VirtualDomElements.Div,
  }
  if (tabWidth === undefined) {
    return node
  }
  // The frozen tab width is an instance-specific CSS variable; Viewlet.setCss stylesheets are global.
  return { ...node, style: `--SimpleBrowserTabWidth: ${tabWidth}px;` }
}

export const getBrowserTabsVirtualDom = (options: BrowserTabsOptions): readonly VirtualDomNode[] => {
  const { tabs, tabWidth } = options
  const dom: VirtualDomNode[] = [
    getTabsNode(tabWidth),
    {
      childCount: tabs.length,
      className: ClassNames.SimpleBrowserTabItems,
      type: VirtualDomElements.Div,
    },
  ]
  for (let index = 0; index < tabs.length; index++) {
    dom.push(...getTabVirtualDom(tabs[index], index, options))
  }
  dom.push(newTabButtonNode, addIconNode)
  return dom
}
