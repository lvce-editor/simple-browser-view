import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { text } from '@lvce-editor/virtual-dom-worker'
import type { TabHover } from '../TabHover/TabHover.ts'
import * as AriaRoles from '../AriaRoles/AriaRoles.ts'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as VirtualDomElements from '../VirtualDomElements/VirtualDomElements.ts'

const titleNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserTabHoverTitle,
  type: VirtualDomElements.Div,
}

const statusNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.SimpleBrowserTabHoverStatus,
  type: VirtualDomElements.Div,
}

export const getBrowserTabHoverVirtualDom = (tabHover: TabHover | undefined): readonly VirtualDomNode[] => {
  if (!tabHover) {
    return []
  }
  return [
    {
      childCount: 2,
      className: ClassNames.SimpleBrowserTabHover,
      id: ClassNames.SimpleBrowserTabHover,
      left: tabHover.left,
      role: AriaRoles.Tooltip,
      type: VirtualDomElements.Div,
    },
    titleNode,
    text(tabHover.title),
    statusNode,
    text(tabHover.statusLabel),
  ]
}
