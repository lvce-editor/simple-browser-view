import type { AddressSelection } from '../GetAddressSelection/GetAddressSelection.ts'
import type { SimpleBrowserTab } from '../SimpleBrowserTab/SimpleBrowserTab.ts'

export interface SimpleBrowserState {
  readonly addressSelection?: AddressSelection
  readonly browserViewId: number
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  readonly draggedBrowserViewId: number
  readonly focus: number
  readonly focused: boolean
  readonly hasSuggestionsOverlay: boolean
  readonly headerHeight: number
  readonly height: number
  readonly iframeSrc: string
  readonly inputValue: string
  readonly isLoading: boolean
  readonly overlayIds: readonly string[]
  readonly shortcuts: readonly unknown[]
  readonly suggestionsEnabled: boolean
  readonly tabDropIndex: number
  readonly tabs: readonly SimpleBrowserTab[]
  readonly title: string
  readonly uid: number
  readonly uri: string
  readonly width: number
  readonly x: number
  readonly y: number
}
