import type { BrowserSuggestionItem } from '../BrowserSuggestion/BrowserSuggestion.ts'
import type { HistoryEntry } from '../HistoryEntry/HistoryEntry.ts'
import * as BrowserStorage from '../BrowserStorage/BrowserStorage.ts'

const maximumEntries = 100_000
const legacyStorageKey = 'simple-browser-history'
const storageKey = 'simple-browser-history-v2'

// Serializes read-modify-write cycles so concurrent navigations in different tabs do not drop entries.
const state: { pendingMutation: Promise<void> } = {
  pendingMutation: Promise.resolve(),
}

const isSupportedUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return false
  }
  const { protocol } = new URL(value)
  return protocol === 'http:' || protocol === 'https:'
}

const normalizeEntry = (entry: unknown): HistoryEntry | undefined => {
  if (!entry || typeof entry !== 'object') {
    return undefined
  }
  const { date, url } = entry as { readonly date?: unknown; readonly url?: unknown }
  if (typeof date !== 'number' || !Number.isFinite(new Date(date).getTime()) || !isSupportedUrl(url)) {
    return undefined
  }
  return { date, url }
}

export const normalize = (value: unknown): readonly HistoryEntry[] => {
  if (!Array.isArray(value)) {
    return []
  }
  const entries: HistoryEntry[] = []
  let isSorted = true
  for (const item of value) {
    const entry = normalizeEntry(item)
    if (!entry) {
      continue
    }
    const previousEntry = entries.at(-1)
    if (previousEntry && previousEntry.date < entry.date) {
      isSorted = false
    }
    entries.push(entry)
  }
  const sortedEntries = isSorted ? entries : entries.toSorted((a, b) => b.date - a.date)
  return sortedEntries.length > maximumEntries ? sortedEntries.slice(0, maximumEntries) : sortedEntries
}

const loadFromStorage = async (): Promise<readonly HistoryEntry[]> => {
  try {
    const storedEntries = await BrowserStorage.getKeyValue(storageKey)
    if (Array.isArray(storedEntries)) {
      return normalize(storedEntries)
    }
  } catch {
    // Read and migrate the previous local-storage value below.
  }
  try {
    const legacyEntries = normalize(await BrowserStorage.getLocalJson(legacyStorageKey))
    await BrowserStorage.setKeyValue(storageKey, legacyEntries)
    return legacyEntries
  } catch {
    return []
  }
}

const saveToStorage = async (entries: readonly HistoryEntry[]): Promise<void> => {
  try {
    await BrowserStorage.setKeyValue(storageKey, entries)
  } catch {
    // Browsing should continue when history storage is unavailable.
  }
}

type Mutation = (entries: readonly HistoryEntry[]) => readonly HistoryEntry[]

const runMutation = async (previous: Promise<void>, fn: Mutation): Promise<readonly HistoryEntry[]> => {
  await previous
  const entries = await loadFromStorage()
  const newEntries = fn(entries)
  if (newEntries !== entries) {
    await saveToStorage(newEntries)
  }
  return newEntries
}

const settle = async (operation: Promise<unknown>): Promise<void> => {
  try {
    await operation
  } catch {
    // A failed mutation must not block later mutations.
  }
}

const mutate = async (fn: Mutation): Promise<readonly HistoryEntry[]> => {
  const { pendingMutation } = state
  const operation = runMutation(pendingMutation, fn)
  state.pendingMutation = settle(operation)
  return operation
}

export const load = async (): Promise<readonly HistoryEntry[]> => {
  const { pendingMutation } = state
  await pendingMutation
  return loadFromStorage()
}

export const add = (entries: readonly HistoryEntry[], url: string, date: number = Date.now()): readonly HistoryEntry[] => {
  const entry = normalizeEntry({ date, url })
  if (!entry) {
    return entries
  }
  let start = 0
  let end = entries.length
  while (start < end) {
    const middle = Math.floor((start + end) / 2)
    if (entries[middle].date > entry.date) {
      start = middle + 1
    } else {
      end = middle
    }
  }
  const newEntries = entries.toSpliced(start, 0, entry)
  return newEntries.length > maximumEntries ? newEntries.slice(0, maximumEntries) : newEntries
}

export const remove = (entries: readonly HistoryEntry[], index: unknown): readonly HistoryEntry[] => {
  const parsedIndex = Number(index)
  if (!Number.isSafeInteger(parsedIndex) || parsedIndex < 0 || parsedIndex >= entries.length) {
    return entries
  }
  return entries.toSpliced(parsedIndex, 1)
}

export const record = async (url: string, date: number = Date.now()): Promise<readonly HistoryEntry[] | undefined> => {
  const entry = normalizeEntry({ date, url })
  if (!entry) {
    return undefined
  }
  return mutate((entries) => add(entries, entry.url, entry.date))
}

export const clear = async (): Promise<readonly HistoryEntry[]> => {
  return mutate(() => [])
}

export const removeEntry = async (entry: unknown): Promise<readonly HistoryEntry[] | undefined> => {
  const normalizedEntry = normalizeEntry(entry)
  if (!normalizedEntry) {
    return undefined
  }
  return mutate((entries) => {
    const index = entries.findIndex(({ date, url }) => date === normalizedEntry.date && url === normalizedEntry.url)
    return remove(entries, index)
  })
}

export const getSuggestions = (entries: readonly HistoryEntry[], query: string): readonly BrowserSuggestionItem[] => {
  const text = query.trim().toLowerCase()
  if (text.length < 2) {
    return []
  }
  const seen = new Set<string>()
  return entries
    .filter(({ url }) => {
      if (!url.toLowerCase().includes(text) || seen.has(url)) {
        return false
      }
      seen.add(url)
      return true
    })
    .slice(0, 4)
    .map(({ url }) => ({ favicon: '', type: 'url', value: url }))
}
