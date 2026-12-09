import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'

export interface PageSnapshot {
  readonly css: string
  readonly dom: readonly VirtualDomNode[]
}
