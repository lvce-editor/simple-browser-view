import type { KeyBinding } from '../KeyBinding/KeyBinding.ts'
import * as BrowserKeyBindings from '../BrowserKeyBindings/BrowserKeyBindings.ts'
import * as FocusKey from '../FocusKey/FocusKey.ts'

// Values match @lvce-editor/constants KeyCode and KeyModifier.
const Enter = 3
const UpArrow = 14
const DownArrow = 16
const Shift = 1024

const getBrowserTabKeyBindings = (when: number): readonly KeyBinding[] => [
  { command: 'SimpleBrowser.toggleFind', key: BrowserKeyBindings.find, when },
  { command: 'SimpleBrowser.reopenClosedTab', key: BrowserKeyBindings.reopenClosedTab, when },
  { command: 'SimpleBrowser.focusAddress', key: BrowserKeyBindings.focusAddress, when },
  { command: 'SimpleBrowser.toggleDevTools', key: BrowserKeyBindings.toggleDevTools, when },
  { command: 'SimpleBrowser.closeCurrentTab', key: BrowserKeyBindings.closeTab, when },
  { command: 'SimpleBrowser.createNewTab', key: BrowserKeyBindings.createNewTab, when },
  { command: 'SimpleBrowser.openHistory', key: BrowserKeyBindings.openHistory, when },
  { command: 'SimpleBrowser.focusNextTab', key: BrowserKeyBindings.focusNextTab, when },
  { command: 'SimpleBrowser.focusPreviousTab', key: BrowserKeyBindings.focusPreviousTab, when },
]

export const getKeyBindings = (): readonly KeyBinding[] => {
  return [
    ...getBrowserTabKeyBindings(FocusKey.FocusSimpleBrowserInput),
    ...getBrowserTabKeyBindings(FocusKey.FocusSimpleBrowser),
    ...getBrowserTabKeyBindings(FocusKey.FocusSimpleBrowserFind),
    ...getBrowserTabKeyBindings(FocusKey.FocusSimpleBrowserFindInput),
    { command: 'SimpleBrowser.closeFind', key: BrowserKeyBindings.Escape, when: FocusKey.FocusSimpleBrowserFindInput },
    { command: 'SimpleBrowser.closeFind', key: BrowserKeyBindings.Escape, when: FocusKey.FocusSimpleBrowserFind },
    { command: 'SimpleBrowser.findNext', key: Enter, when: FocusKey.FocusSimpleBrowserFindInput },
    { command: 'SimpleBrowser.findPrevious', key: Shift | Enter, when: FocusKey.FocusSimpleBrowserFindInput },
    { command: 'SimpleBrowser.selectNextSuggestion', key: DownArrow, when: FocusKey.FocusSimpleBrowserInput },
    { command: 'SimpleBrowser.go', key: Enter, when: FocusKey.FocusSimpleBrowserInput },
    { command: 'SimpleBrowser.selectPreviousSuggestion', key: UpArrow, when: FocusKey.FocusSimpleBrowserInput },
    { command: 'SimpleBrowser.escapeAddress', key: BrowserKeyBindings.Escape, when: FocusKey.FocusSimpleBrowserInput },
  ]
}
