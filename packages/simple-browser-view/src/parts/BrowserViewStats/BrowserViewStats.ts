export interface BrowserViewStats {
  readonly canGoBack: boolean
  readonly canGoForward: boolean
  readonly isAudioMuted?: boolean
  readonly isFocused?: boolean
  // Only present when requested with `includeMemory`.
  readonly memory?: number
  readonly title: string
  readonly url: string
}
