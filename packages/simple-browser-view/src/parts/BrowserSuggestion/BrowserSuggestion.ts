export interface BrowserSuggestionItem {
  readonly favicon?: string
  readonly value: string
}

export type BrowserSuggestion = string | BrowserSuggestionItem
