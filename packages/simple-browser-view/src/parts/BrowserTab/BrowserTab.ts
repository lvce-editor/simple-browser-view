import type { PageSnapshot } from '../PageSnapshot/PageSnapshot.ts'

export interface BrowserTab {
  readonly browserViewId: number
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  readonly favicon: string
  readonly faviconUrl: string
  readonly iframeSrc: string
  readonly inputValue: string
  readonly isAudioPlaying: boolean
  readonly isLoading: boolean
  readonly muted: boolean
  readonly pageSnapshot?: PageSnapshot | undefined
  readonly previewUid?: number | undefined
  readonly title: string
  readonly zoomLevel: number
}
