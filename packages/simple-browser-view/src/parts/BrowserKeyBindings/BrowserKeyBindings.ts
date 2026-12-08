import * as GetFallThroughKeyBindings from '../GetFallThroughKeyBindings/GetFallThroughKeyBindings.ts'
import * as KeyBindingsInitial from '../KeyBindingsInitial/KeyBindingsInitial.ts'

// Values match @lvce-editor/constants KeyModifier and KeyCode.
const CtrlCmd = 2048
const Shift = 1024
const KeyF = 34
const KeyH = 36
const KeyI = 37
const KeyL = 40
const KeyT = 48
const KeyW = 51
const Tab = 2

export const Escape = 8
export const closeTab = CtrlCmd | KeyW
export const reopenClosedTab = CtrlCmd | Shift | KeyT
export const createNewTab = CtrlCmd | KeyT
export const focusNextTab = CtrlCmd | Tab
export const focusPreviousTab = CtrlCmd | Shift | Tab
export const openHistory = CtrlCmd | KeyH
export const toggleDevTools = CtrlCmd | Shift | KeyI
export const focusAddress = CtrlCmd | KeyL
export const find = CtrlCmd | KeyF

// Shortcuts the native page must forward so browser tab commands keep working while the page has focus.
const browserTabKeyBindings: readonly number[] = [
  find,
  toggleDevTools,
  focusAddress,
  closeTab,
  createNewTab,
  reopenClosedTab,
  focusNextTab,
  focusPreviousTab,
  openHistory,
]

export const getFallThroughKeyBindings = async (): Promise<readonly (number | string)[]> => {
  const keyBindings = await KeyBindingsInitial.getKeyBindings()
  return [...new Set([...GetFallThroughKeyBindings.getFallThroughKeyBindings(keyBindings), ...browserTabKeyBindings])]
}
