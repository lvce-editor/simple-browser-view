import type { BrowserSuggestionItem } from '../BrowserSuggestion/BrowserSuggestion.ts'
import * as BrowserStorage from '../BrowserStorage/BrowserStorage.ts'

export interface VisitedSite {
  readonly favicon: string
  readonly origin: string
}

const storageKey = 'simple-browser-visited-sites'
const maximumVisitedSites = 100
const maximumFaviconLength = 4096

const getOrigin = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return undefined
  }
  const url = new URL(value)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return undefined
  }
  return url.origin
}

const isValidFavicon = (favicon: unknown): favicon is string => {
  if (typeof favicon !== 'string' || favicon.length === 0 || favicon.length > maximumFaviconLength) {
    return false
  }
  if (favicon.startsWith('data:image/')) {
    return true
  }
  return Boolean(getOrigin(favicon))
}

const normalizeSite = (site: unknown): VisitedSite | undefined => {
  if (!site || typeof site !== 'object') {
    return undefined
  }
  const { favicon, origin: rawOrigin } = site as { readonly favicon?: unknown; readonly origin?: unknown }
  const origin = getOrigin(rawOrigin)
  if (!origin || !isValidFavicon(favicon)) {
    return undefined
  }
  return { favicon, origin }
}

export const normalize = (value: unknown): readonly VisitedSite[] => {
  if (!Array.isArray(value)) {
    return []
  }
  const sites: VisitedSite[] = []
  const origins = new Set<string>()
  for (const item of value) {
    const site = normalizeSite(item)
    if (!site || origins.has(site.origin)) {
      continue
    }
    origins.add(site.origin)
    sites.push(site)
    if (sites.length === maximumVisitedSites) {
      break
    }
  }
  return sites
}

export const load = async (): Promise<readonly VisitedSite[]> => {
  try {
    return normalize(await BrowserStorage.getLocalJson(storageKey))
  } catch {
    return []
  }
}

export const save = async (sites: readonly VisitedSite[]): Promise<void> => {
  try {
    await BrowserStorage.setLocalJson(storageKey, sites)
  } catch {
    // Browsing should continue when local storage is unavailable or full.
  }
}

export const add = (sites: readonly VisitedSite[], url: string, favicon: unknown): readonly VisitedSite[] => {
  const origin = getOrigin(url)
  if (!origin || !isValidFavicon(favicon)) {
    return sites
  }
  const newSite: VisitedSite = { favicon, origin }
  return [newSite, ...sites.filter((site) => site.origin !== origin)].slice(0, maximumVisitedSites)
}

export const getSuggestions = (sites: readonly VisitedSite[], query: string): readonly BrowserSuggestionItem[] => {
  const normalizedQuery = query.trim().toLowerCase()
  if (normalizedQuery.length < 2) {
    return []
  }
  return sites
    .filter((site) => site.origin.toLowerCase().includes(normalizedQuery))
    .slice(0, 4)
    .map((site) => ({ favicon: site.favicon, type: 'url', value: site.origin }))
}
