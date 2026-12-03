import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import type { SimpleBrowserState } from '../SimpleBrowserState/SimpleBrowserState.ts'
import * as GetSimpleBrowserVirtualDom from '../GetSimpleBrowserVirtualDom/GetSimpleBrowserVirtualDom.ts'

export const renderItems = (oldState: SimpleBrowserState, newState: SimpleBrowserState): RenderCommand => {
  const { browserViewId, canGoBack, canGoForward, focused, iframeSrc, inputValue, isLoading, tabDropIndex, tabs } = newState
  const dom: readonly VirtualDomNode[] = GetSimpleBrowserVirtualDom.getSimpleBrowserVirtualDom(
    canGoBack,
    canGoForward,
    isLoading,
    focused ? inputValue : iframeSrc,
    tabs,
    browserViewId,
    tabDropIndex,
  )
  return ['Viewlet.setDom2', dom]
}
