import type { ChromeTheme } from '../BrowserViewState/BrowserViewState.ts'
import type { SearchShortcut } from '../IframeSrc/IframeSrc.ts'
import * as Preferences from '../Preferences/Preferences.ts'

export interface BrowserPreferences {
  readonly audioIndicatorEnabled: boolean
  readonly chromeTheme: ChromeTheme
  readonly openExternalLinks: boolean
  readonly shortcuts: readonly SearchShortcut[]
  readonly suggestionsEnabled: boolean
  readonly tabHoverEnabled: boolean
  readonly tabsEnabled: boolean
  readonly unloadTabs: boolean
}

export const defaultUrl = 'https://example.com/'

const isSearchShortcut = (value: unknown): value is SearchShortcut => {
  if (!value || typeof value !== 'object') {
    return false
  }
  const { prefix, url } = value as { readonly prefix?: unknown; readonly url?: unknown }
  return typeof prefix === 'string' && typeof url === 'string'
}

const normalizeShortcuts = (value: unknown): readonly SearchShortcut[] => {
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter(isSearchShortcut)
}

// The renderer worker read these synchronously; the worker loads them once per load/settings change.
export const load = async (): Promise<BrowserPreferences> => {
  const [chromeTheme, shortcuts, audioIndicatorEnabled, suggestionsEnabled, tabsEnabled, tabHoverEnabled, unloadTabs, openExternalLinks] =
    await Preferences.getMany([
      'simpleBrowser.chromeTheme',
      'simpleBrowser.shortcuts',
      'simpleBrowser.audioIndicator.enabled',
      'simpleBrowser.suggestions',
      'simpleBrowser.tabs.enabled',
      'simpleBrowser.tabHover.enabled',
      'simpleBrowser.unloadTabs',
      'simpleBrowser.openExternalLinks',
    ])
  return {
    audioIndicatorEnabled: audioIndicatorEnabled !== false,
    chromeTheme: chromeTheme === 'inherit' ? 'inherit' : 'light',
    openExternalLinks: openExternalLinks === 'externalBrowser',
    shortcuts: normalizeShortcuts(shortcuts),
    suggestionsEnabled: suggestionsEnabled === true,
    tabHoverEnabled: tabHoverEnabled === true,
    tabsEnabled: tabsEnabled !== false,
    unloadTabs: unloadTabs === true,
  }
}
