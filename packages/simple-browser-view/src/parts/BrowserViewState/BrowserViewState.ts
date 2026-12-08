import type { BrowserSuggestion } from '../BrowserSuggestion/BrowserSuggestion.ts'
import type { BrowserTab } from '../BrowserTab/BrowserTab.ts'
import type { HistoryEntry } from '../HistoryEntry/HistoryEntry.ts'
import type { SearchShortcut } from '../IframeSrc/IframeSrc.ts'
import type { LoginChallenge } from '../LoginChallenge/LoginChallenge.ts'
import type { TabHover } from '../TabHover/TabHover.ts'

export type ChromeTheme = 'inherit' | 'light'

export type DownloadStatus = 'cancelled' | 'completed' | 'downloading' | 'interrupted'

// State of the Simple Browser viewlet, ported from the renderer-worker ViewletSimpleBrowser.
export interface BrowserViewState {
  readonly addressValueVersion: number
  readonly audioIndicatorEnabled: boolean
  readonly browserViewId: number
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  readonly chromeTheme: ChromeTheme
  readonly closedTabs: readonly BrowserTab[]
  readonly downloadStates: Readonly<Record<string, DownloadStatus>>
  readonly draggedTab: BrowserTab | undefined
  readonly findActiveMatch: number
  readonly findFocusVersion: number
  readonly findMatchCase: boolean
  readonly findMatches: number
  readonly findValue: string
  readonly findVisible: boolean
  readonly focusAddressVersion: number
  readonly fullWidth: boolean
  readonly hasSuggestionsOverlay: boolean
  readonly headerHeight: number
  readonly height: number
  readonly history: readonly HistoryEntry[]
  readonly historyScrollTop: number
  readonly historySearchValue: string
  readonly historyViewportHeight: number
  readonly id: number
  readonly iframeSrc: string
  readonly inputValue: string
  readonly isAudioPlaying: boolean
  readonly isDraggingTab: boolean
  readonly isLoading: boolean
  readonly loginChallenges: readonly LoginChallenge[]
  readonly muted: boolean
  readonly overlayIds: readonly string[]
  readonly searchHistory: readonly string[]
  readonly selectedSuggestionIndex: number
  readonly selectedTabIndex: number
  readonly shortcuts: readonly SearchShortcut[]
  readonly snapshot: string
  readonly suggestions: readonly BrowserSuggestion[]
  readonly suggestionsEnabled: boolean
  readonly suggestionSessionId: number
  readonly tabDropIndex: number
  readonly tabHover: TabHover | undefined
  readonly tabHoverEnabled: boolean
  readonly tabs: readonly BrowserTab[]
  readonly tabsEnabled: boolean
  readonly tabWidth: number | undefined
  readonly title: string
  readonly uid: number
  readonly unloadTabs: boolean
  readonly uri: string
  readonly visitedSites: readonly unknown[]
  readonly width: number
  readonly x: number
  readonly y: number
  readonly zoomLevel: number
}
