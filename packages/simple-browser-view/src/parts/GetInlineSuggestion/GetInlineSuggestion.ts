import type { BrowserSuggestion } from '../BrowserSuggestion/BrowserSuggestion.ts'

export const getSuggestionValue = (suggestion: BrowserSuggestion | undefined): string | undefined => {
  return typeof suggestion === 'string' ? suggestion : suggestion?.value
}

export const getInlineSuggestion = (value: string, suggestions: readonly BrowserSuggestion[]): string => {
  const normalizedValue = value.toLowerCase()
  for (const suggestion of suggestions) {
    const suggestionValue = getSuggestionValue(suggestion)
    if (typeof suggestionValue === 'string' && suggestionValue.length > value.length && suggestionValue.toLowerCase().startsWith(normalizedValue)) {
      return suggestionValue
    }
  }
  return ''
}
