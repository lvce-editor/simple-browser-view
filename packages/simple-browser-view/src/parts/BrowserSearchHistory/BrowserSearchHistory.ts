import type { BrowserSuggestionItem } from '../BrowserSuggestion/BrowserSuggestion.ts'
import * as BrowserStorage from '../BrowserStorage/BrowserStorage.ts'

const storageKey = 'simple-browser-search-history'
const maximumSearches = 100
const maximumSearchLength = 2048

const normalizeSearch = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined
  }
  const search = value.trim()
  if (search.length === 0 || search.length > maximumSearchLength) {
    return undefined
  }
  return search
}

export const normalize = (value: unknown): readonly string[] => {
  if (!Array.isArray(value)) {
    return []
  }
  const searches: string[] = []
  const normalizedSearches = new Set<string>()
  for (const item of value) {
    const search = normalizeSearch(item)
    if (!search) {
      continue
    }
    const normalizedSearch = search.toLowerCase()
    if (normalizedSearches.has(normalizedSearch)) {
      continue
    }
    normalizedSearches.add(normalizedSearch)
    searches.push(search)
    if (searches.length === maximumSearches) {
      break
    }
  }
  return searches
}

export const load = async (): Promise<readonly string[]> => {
  try {
    return normalize(await BrowserStorage.getLocalJson(storageKey))
  } catch {
    return []
  }
}

export const save = async (searches: readonly string[]): Promise<void> => {
  try {
    await BrowserStorage.setLocalJson(storageKey, searches)
  } catch {
    // Searching should continue when local storage is unavailable or full.
  }
}

export const add = (searches: readonly string[], value: unknown): readonly string[] => {
  const search = normalizeSearch(value)
  if (!search) {
    return searches
  }
  const normalizedSearch = search.toLowerCase()
  if (searches[0]?.toLowerCase() === normalizedSearch) {
    return searches
  }
  return [search, ...searches.filter((item) => item.toLowerCase() !== normalizedSearch)].slice(0, maximumSearches)
}

export const getSuggestions = (searches: readonly string[], query: string): readonly BrowserSuggestionItem[] => {
  const normalizedQuery = query.trim().toLowerCase()
  if (normalizedQuery.length < 2) {
    return []
  }
  return searches
    .filter((search) => search.toLowerCase().startsWith(normalizedQuery) && search.toLowerCase() !== normalizedQuery)
    .slice(0, 4)
    .map((value) => ({ favicon: '', type: 'history', value }))
}
