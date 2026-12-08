export type BrowserSuggestionType = 'history' | 'search' | 'url'

export interface BrowserSuggestionItem {
  readonly favicon?: string
  readonly type?: BrowserSuggestionType
  readonly value: string
}

export type BrowserSuggestion = string | BrowserSuggestionItem
