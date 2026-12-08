import type { BrowserSuggestion, BrowserSuggestionItem } from '../BrowserSuggestion/BrowserSuggestion.ts'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserHistory from '../BrowserHistory/BrowserHistory.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserOverlay from '../BrowserOverlay/BrowserOverlay.ts'
import * as BrowserSearchHistory from '../BrowserSearchHistory/BrowserSearchHistory.ts'
import * as BrowserSearchSuggestions from '../BrowserSearchSuggestions/BrowserSearchSuggestions.ts'
import * as BrowserSuggestionRequests from '../BrowserSuggestionRequests/BrowserSuggestionRequests.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as BrowserVisitedSites from '../BrowserVisitedSites/BrowserVisitedSites.ts'
import * as GetAddressSelection from '../GetAddressSelection/GetAddressSelection.ts'
import * as InputName from '../InputName/InputName.ts'
import * as OverlayId from '../OverlayId/OverlayId.ts'
import * as SimpleBrowserSnapshot from '../SimpleBrowserSnapshot/SimpleBrowserSnapshot.ts'

const maximumSuggestions = 8
// Urls, localhost, ip addresses and domains are navigated to directly instead of being sent to the search provider.
const directNavigationRegexes: readonly RegExp[] = [
  /^[a-z][a-z\d+.-]*:\/\//i,
  /^localhost(?::\d+)?(?:\/|$)/i,
  /^\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/|$)/,
  /^(?:[\w-]+\.)+[a-z]{2,}(?::\d+)?(?:\/|$)/i,
]

export const shouldRequestSuggestions = (value: string): boolean => {
  const query = value.trim()
  if (query.length < 2) {
    return false
  }
  return directNavigationRegexes.every((regex) => !regex.test(query))
}

const createSearchSuggestion = (value: string): BrowserSuggestionItem => {
  return { favicon: '', type: 'search', value }
}

export const getSuggestionValue = (suggestion: BrowserSuggestion | undefined): string | undefined => {
  return typeof suggestion === 'string' ? suggestion : suggestion?.value
}

export const getLocalSuggestions = (state: BrowserViewState, query: string): readonly BrowserSuggestionItem[] => {
  const { history, searchHistory, visitedSites } = state
  return [
    ...BrowserSearchHistory.getSuggestions(searchHistory, query),
    ...BrowserHistory.getSuggestions(history, query),
    ...BrowserVisitedSites.getSuggestions(visitedSites, query),
  ]
}

const dismissSuggestions = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay } = state
  const overlayState = hasSuggestionsOverlay ? await BrowserOverlay.hideOverlay(state, OverlayId.SearchSuggestions) : state
  return {
    ...overlayState,
    hasSuggestionsOverlay: false,
    selectedSuggestionIndex: -1,
    suggestions: [],
  }
}

export const closeSuggestions = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { uid } = state
  BrowserSuggestionRequests.cancel(uid)
  return dismissSuggestions(state)
}

const applyProviderSuggestions = async (uid: number, value: string, id: number, suggestions: readonly string[]): Promise<void> => {
  await BrowserHost.executeViewletCommand(uid, 'applySuggestions', uid, value, suggestions, undefined, id)
}

export const handleInput = (state: BrowserViewState, value: string): BrowserViewState => {
  const { browserViewId, hasSuggestionsOverlay, suggestions, suggestionsEnabled, uid } = state
  const request = suggestionsEnabled && shouldRequestSuggestions(value) ? BrowserSearchSuggestions.get : undefined
  const suggestionSessionId = BrowserSuggestionRequests.begin(uid, browserViewId, value, request, async (id, results) =>
    applyProviderSuggestions(uid, value, id, results),
  )
  // Commit typing before capturing the native page for the popup. Popup work runs after rendering.
  return {
    ...BrowserTabs.updateTab(state, browserViewId, { inputValue: value }),
    selectedSuggestionIndex: -1,
    suggestions: hasSuggestionsOverlay ? suggestions : [],
    suggestionSessionId,
  }
}

const getUniqueSuggestions = (
  state: BrowserViewState,
  query: string,
  providerSuggestions: readonly string[],
  localSuggestions: readonly BrowserSuggestionItem[],
): readonly BrowserSuggestionItem[] => {
  const { hasSuggestionsOverlay } = state
  const includeQuery = (hasSuggestionsOverlay && shouldRequestSuggestions(query)) || providerSuggestions.length > 0
  const querySuggestions = includeQuery ? [createSearchSuggestion(query)] : []
  const allSuggestions = [...localSuggestions, ...querySuggestions, ...providerSuggestions.map(createSearchSuggestion)]
  return allSuggestions
    .filter((suggestion, index) => allSuggestions.findIndex((other) => other.value === suggestion.value) === index)
    .slice(0, maximumSuggestions)
}

type UpdateCheck = () => boolean

// Returns a check that tells whether this update is still the latest one for the session, or undefined when it is already stale.
const beginSuggestionUpdate = (
  state: BrowserViewState,
  uid: number,
  query: string,
  isProviderUpdate: boolean,
  sessionId: number | undefined,
): UpdateCheck | undefined => {
  const { browserViewId, inputValue, uid: stateUid } = state
  const isCurrent = (): boolean => sessionId === undefined || BrowserSuggestionRequests.isCurrent(uid, sessionId, browserViewId)
  if (stateUid !== uid || inputValue !== query || !isCurrent()) {
    return undefined
  }
  if (sessionId === undefined) {
    return isCurrent
  }
  const updateId = BrowserSuggestionRequests.beginUpdate(uid, sessionId, isProviderUpdate)
  if (updateId === undefined) {
    return undefined
  }
  return (): boolean => isCurrent() && BrowserSuggestionRequests.isCurrentUpdate(uid, sessionId, updateId)
}

const dismissIfCurrent = async (state: BrowserViewState, isCurrentUpdate: UpdateCheck): Promise<BrowserViewState> => {
  const result = await dismissSuggestions(state)
  return isCurrentUpdate() ? result : state
}

const getProviderSuggestions = (suggestions: unknown): readonly string[] => {
  if (!Array.isArray(suggestions)) {
    return []
  }
  return suggestions.filter((item): item is string => typeof item === 'string')
}

const showSuggestions = async (
  state: BrowserViewState,
  uniqueSuggestions: readonly BrowserSuggestionItem[],
  isCurrentUpdate: UpdateCheck,
): Promise<BrowserViewState> => {
  const { selectedSuggestionIndex, snapshot, suggestions: oldSuggestions } = state
  const selectedValue = selectedSuggestionIndex < 0 ? undefined : getSuggestionValue(oldSuggestions[selectedSuggestionIndex])
  const overlayState = await BrowserOverlay.showOverlay(state, OverlayId.SearchSuggestions)
  if (!isCurrentUpdate()) {
    if (overlayState.snapshot !== snapshot) {
      SimpleBrowserSnapshot.dispose(overlayState.snapshot)
    }
    return state
  }
  if (!overlayState.overlayIds.includes(OverlayId.SearchSuggestions)) {
    return state
  }
  return {
    ...overlayState,
    hasSuggestionsOverlay: true,
    selectedSuggestionIndex: selectedValue === undefined ? -1 : uniqueSuggestions.findIndex((item) => item.value === selectedValue),
    suggestions: uniqueSuggestions,
  }
}

export const applySuggestions = async (
  state: BrowserViewState,
  uid: number,
  query: string,
  suggestions: unknown,
  precomputedLocalSuggestions: readonly BrowserSuggestionItem[] | undefined,
  sessionId: number | undefined,
): Promise<BrowserViewState> => {
  const { hasSuggestionsOverlay, suggestionsEnabled } = state
  const isCurrentUpdate = beginSuggestionUpdate(state, uid, query, precomputedLocalSuggestions === undefined, sessionId)
  if (!isCurrentUpdate) {
    return state
  }
  if (!suggestionsEnabled || query.trim().length < 2) {
    return dismissIfCurrent(state, isCurrentUpdate)
  }
  // Keep the visible list stable until the provider completes this query.
  if (precomputedLocalSuggestions !== undefined && hasSuggestionsOverlay && shouldRequestSuggestions(query)) {
    return state
  }
  const localSuggestions = precomputedLocalSuggestions || getLocalSuggestions(state, query)
  const uniqueSuggestions = getUniqueSuggestions(state, query, getProviderSuggestions(suggestions), localSuggestions)
  if (uniqueSuggestions.length === 0) {
    return dismissIfCurrent(state, isCurrentUpdate)
  }
  return showSuggestions(state, uniqueSuggestions, isCurrentUpdate)
}

export const selectNextSuggestion = (state: BrowserViewState): BrowserViewState => {
  const { hasSuggestionsOverlay, selectedSuggestionIndex, suggestions } = state
  if (!hasSuggestionsOverlay || suggestions.length === 0) {
    return state
  }
  return {
    ...state,
    selectedSuggestionIndex: Math.min(selectedSuggestionIndex + 1, suggestions.length - 1),
  }
}

export const selectPreviousSuggestion = (state: BrowserViewState): BrowserViewState => {
  const { hasSuggestionsOverlay, selectedSuggestionIndex, suggestions } = state
  if (!hasSuggestionsOverlay || suggestions.length <= 1) {
    return state
  }
  return {
    ...state,
    selectedSuggestionIndex: selectedSuggestionIndex === 0 ? suggestions.length - 1 : Math.max(selectedSuggestionIndex - 1, -1),
  }
}

export const handleSuggestionPointerDown = (state: BrowserViewState): BrowserViewState => state

// The address selection is applied outside of rendering so that focus changes do not wait for the next frame.
const renderAddressSelection = async (state: BrowserViewState, focused: boolean, value: string): Promise<void> => {
  const { fullWidthAddressSelection, suggestions, uid } = state
  const selection = GetAddressSelection.getAddressSelection(focused, value, suggestions.length > 0, focused ? fullWidthAddressSelection : undefined)
  await BrowserHost.invokeRendererProcess('Viewlet.sendMultiple', [
    ['Viewlet.setSelectionByName', uid, InputName.SimpleBrowserAddress, selection.start, selection.end, value],
  ])
}

const renderAddressSelectionSafe = async (state: BrowserViewState, focused: boolean, value: string): Promise<void> => {
  try {
    await renderAddressSelection(state, focused, value)
  } catch (error) {
    console.error('[simple-browser-view] Failed to render address selection', error)
  }
}

export const handleAddressFocus = (state: BrowserViewState, value: string): BrowserViewState => {
  void renderAddressSelectionSafe(state, true, value)
  return { ...state, fullWidthAddressSelection: undefined }
}

export const handleAddressBlur = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { inputValue } = state
  void renderAddressSelectionSafe(state, false, inputValue)
  return closeSuggestions(state)
}
