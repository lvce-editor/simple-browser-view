import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import * as BrowserFind from '../BrowserFind/BrowserFind.ts'
import * as BrowserHost from '../BrowserHost/BrowserHost.ts'
import * as BrowserKeyBindings from '../BrowserKeyBindings/BrowserKeyBindings.ts'
import * as BrowserSuggestionRequests from '../BrowserSuggestionRequests/BrowserSuggestionRequests.ts'
import * as BrowserSuggestions from '../BrowserSuggestions/BrowserSuggestions.ts'
import * as BrowserTabCommands from '../BrowserTabCommands/BrowserTabCommands.ts'
import * as BrowserTabs from '../BrowserTabs/BrowserTabs.ts'
import * as ElectronWebContentsViewFunctions from '../ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts'
import * as InputName from '../InputName/InputName.ts'
import * as SimpleBrowserUrl from '../SimpleBrowserUrl/SimpleBrowserUrl.ts'

// Values match the renderer worker WhenExpression focus keys.
const FocusSimpleBrowserInput = 23
const FocusSimpleBrowser = 37
const FocusSimpleBrowserFind = 53
const FocusSimpleBrowserFindInput = 54

export const closeFind = async (state: BrowserViewState, restoreFocus: boolean = true): Promise<BrowserViewState> => {
  return BrowserFind.closeFind(state, restoreFocus)
}

export const toggleFind = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { findVisible } = state
  if (findVisible) {
    return closeFind(state)
  }
  const current = await BrowserSuggestions.closeSuggestions(state)
  return BrowserFind.openFind(current)
}

export const escapeAddress = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { findVisible } = state
  return findVisible ? closeFind(state) : BrowserSuggestions.closeSuggestions(state)
}

const getFocusKey = (name: unknown): number => {
  if (name === InputName.SimpleBrowserFind) {
    return FocusSimpleBrowserFindInput
  }
  if (typeof name === 'string' && name.startsWith(InputName.SimpleBrowserFind)) {
    return FocusSimpleBrowserFind
  }
  if (name === InputName.SimpleBrowserAddress || name === InputName.SimpleBrowserNewTabSearch) {
    return FocusSimpleBrowserInput
  }
  return FocusSimpleBrowser
}

export const handleFocusIn = async (state: BrowserViewState, name: unknown): Promise<BrowserViewState> => {
  const { uid } = state
  await BrowserHost.setFocus(getFocusKey(name), uid)
  return state
}

export const focusAddress = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { platform, uid } = state
  BrowserSuggestionRequests.cancel(uid)
  if (!BrowserTabs.useIframe(platform)) {
    await BrowserHost.focusWindow()
  }
  await BrowserHost.invokeRendererProcess('Window.focusBrowserAddress', uid)
  await BrowserHost.setFocus(FocusSimpleBrowserInput, uid)
  return state
}

const toggleDevTools = async (state: BrowserViewState): Promise<BrowserViewState> => {
  const { browserViewId } = state
  if (browserViewId) {
    await ElectronWebContentsViewFunctions.toggleDevTools(browserViewId)
  }
  return state
}

const forwardKeyBinding = async (keyBinding: number): Promise<void> => {
  try {
    await BrowserHost.execute('KeyBindings.handleKeyBinding', keyBinding)
  } catch (error) {
    console.error('[simple-browser-view] Failed to handle browser key binding', error)
  }
}

type KeyBindingHandler = (state: BrowserViewState) => Promise<BrowserViewState>

const keyBindingHandlers: ReadonlyMap<number, KeyBindingHandler> = new Map<number, KeyBindingHandler>([
  [BrowserKeyBindings.find, toggleFind],
  [BrowserKeyBindings.toggleDevTools, toggleDevTools],
  [BrowserKeyBindings.focusAddress, focusAddress],
  [BrowserKeyBindings.closeTab, BrowserTabCommands.closeCurrentTab],
  [BrowserKeyBindings.reopenClosedTab, BrowserTabCommands.reopenClosedTab],
  [BrowserKeyBindings.createNewTab, async (state): Promise<BrowserViewState> => BrowserTabCommands.createNewTab(state)],
  [BrowserKeyBindings.focusNextTab, BrowserTabCommands.focusNextTab],
  [BrowserKeyBindings.focusPreviousTab, BrowserTabCommands.focusPreviousTab],
  [
    BrowserKeyBindings.openHistory,
    async (state): Promise<BrowserViewState> => BrowserTabCommands.openTab(state, SimpleBrowserUrl.simpleBrowserHistoryUrl, 'foreground-tab'),
  ],
])

export const handleKeyBinding = async (state: BrowserViewState, browserViewId: unknown, keyBinding: number): Promise<BrowserViewState> => {
  const { browserViewId: selectedBrowserViewId, findVisible } = state
  if (Number(browserViewId) !== selectedBrowserViewId) {
    return state
  }
  if (findVisible && keyBinding === BrowserKeyBindings.Escape) {
    return closeFind(state)
  }
  const handler = keyBindingHandlers.get(keyBinding)
  if (handler) {
    return handler(state)
  }
  // A fallback binding may dispatch another command to this viewlet.
  void forwardKeyBinding(keyBinding)
  return state
}
