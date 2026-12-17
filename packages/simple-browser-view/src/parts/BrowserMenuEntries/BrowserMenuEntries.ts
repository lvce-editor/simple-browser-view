import type { MenuEntry } from '../MenuEntry/MenuEntry.ts'
import * as BrowserViewStates from '../BrowserViewStates/BrowserViewStates.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'
import * as MenuEntryId from '../MenuEntryId/MenuEntryId.ts'
import * as MenuItemFlags from '../MenuItemFlags/MenuItemFlags.ts'
import * as UiStrings from '../UiStrings/UiStrings.ts'

export interface ContextMenuParams {
  readonly canGoBack?: boolean
  readonly canGoForward?: boolean
  readonly editFlags?: Readonly<Record<string, boolean>>
  readonly isEditable?: boolean
  readonly linkURL?: string
  readonly mediaType?: string
  readonly selectionText?: string
  readonly srcURL?: string
}

const separator: MenuEntry = {
  command: '',
  flags: MenuItemFlags.Separator,
  id: 'separator',
  label: '',
}

const getBaseName = (url: string): string => url.slice(url.lastIndexOf('/') + 1)

const getMenuEntriesLink = (linkUrl: string): readonly MenuEntry[] => [
  {
    args: [linkUrl],
    command: 'SimpleBrowser.openBackgroundTab',
    flags: MenuItemFlags.None,
    id: 'open-link-in-new-tab',
    label: UiStrings.OpenLinkInNewTab,
  },
  {
    args: [linkUrl],
    command: 'ElectronClipBoard.writeText',
    flags: MenuItemFlags.None,
    id: 'copy-link-address',
    label: UiStrings.CopyLinkAddress,
  },
]

const getMenuEntriesDefault = (x: number, y: number, params: ContextMenuParams): readonly MenuEntry[] => [
  {
    command: 'SimpleBrowser.backward',
    flags: params.canGoBack ? MenuItemFlags.None : MenuItemFlags.Disabled,
    id: 'back',
    label: UiStrings.Back,
  },
  {
    command: 'SimpleBrowser.forward',
    flags: params.canGoForward ? MenuItemFlags.None : MenuItemFlags.Disabled,
    id: 'forward',
    label: UiStrings.Forward,
  },
  {
    command: 'SimpleBrowser.reload',
    flags: MenuItemFlags.None,
    id: 'reload',
    label: UiStrings.Reload,
  },
  separator,
  {
    command: 'SimpleBrowser.toggleDevTools',
    flags: MenuItemFlags.None,
    id: 'toggle-developer-tools',
    label: UiStrings.ToggleDeveloperTools,
  },
  {
    args: [x, y],
    command: 'SimpleBrowser.inspectElement',
    flags: MenuItemFlags.None,
    id: 'inspect-element',
    label: UiStrings.InspectElement,
  },
]

const getMenuEntriesImage = (x: number, y: number, srcUrl: string): readonly MenuEntry[] => [
  {
    args: [srcUrl],
    command: 'SimpleBrowser.openBackgroundTab',
    flags: MenuItemFlags.None,
    id: 'open-image-in-new-tab',
    label: UiStrings.OpenImageInNewTab,
  },
  {
    args: [srcUrl],
    command: 'ElectronClipBoard.writeText',
    flags: MenuItemFlags.None,
    id: 'copy-image-address',
    label: UiStrings.CopyImageAddress,
  },
  {
    args: [getBaseName(srcUrl), srcUrl],
    command: 'Download.downloadToDownloadsFolder',
    flags: MenuItemFlags.None,
    id: 'save-image',
    label: UiStrings.SaveImageAs,
  },
  {
    args: [x, y],
    command: 'SimpleBrowser.copyImage',
    flags: MenuItemFlags.None,
    id: 'copy-image',
    label: UiStrings.CopyImage,
  },
]

const editRoles: readonly (readonly [string, string, string])[] = [
  ['undo', UiStrings.Undo, 'canUndo'],
  ['redo', UiStrings.Redo, 'canRedo'],
  ['cut', UiStrings.Cut, 'canCut'],
  ['copy', UiStrings.Copy, 'canCopy'],
  ['paste', UiStrings.Paste, 'canPaste'],
  ['selectAll', UiStrings.SelectAll, 'canSelectAll'],
]

const getMenuEntriesEditable = (params: ContextMenuParams): readonly MenuEntry[] =>
  editRoles.map(([role, label, capability]) => ({
    flags: params.editFlags?.[capability] ? MenuItemFlags.None : MenuItemFlags.Disabled,
    id: role,
    label,
    role,
  }))

const getMenuEntriesSelectionText = (selectionText: string): readonly MenuEntry[] => [
  {
    args: [selectionText],
    command: 'ElectronClipBoard.writeText',
    flags: MenuItemFlags.None,
    id: 'copy',
    label: UiStrings.Copy,
  },
]

const getSelectionEntries = (params: ContextMenuParams): readonly MenuEntry[] => {
  if (params.isEditable) {
    return [...getMenuEntriesEditable(params), separator]
  }
  if (params.selectionText) {
    return [...getMenuEntriesSelectionText(params.selectionText), separator]
  }
  return []
}

// Entries of the native page context menu, based on Electron's context-menu params.
export const getPageMenuEntries = (x: number, y: number, params: ContextMenuParams): readonly MenuEntry[] => {
  const linkEntries = params.linkURL ? [...getMenuEntriesLink(params.linkURL), separator] : []
  const imageEntries = params.mediaType === 'image' && params.srcURL ? [...getMenuEntriesImage(x, y, params.srcURL), separator] : []
  return [...linkEntries, ...getSelectionEntries(params), ...imageEntries, ...getMenuEntriesDefault(x, y, params)]
}

const getTabCommand = (uid: number, command: string, label: string, index: number, flags: number = MenuItemFlags.None): MenuEntry => ({
  args: [uid, command, index],
  command: 'Viewlet.executeViewletCommand',
  flags,
  id: `simpleBrowserTab${command}`,
  label,
})

const getFlags = (disabled: boolean): number => (disabled ? MenuItemFlags.Disabled : MenuItemFlags.None)

const getTabMenuEntries = (uid: number, index: unknown): readonly MenuEntry[] => {
  const stateTuple = BrowserViewStates.get(uid) as ReturnType<typeof BrowserViewStates.get> | undefined
  if (!stateTuple) {
    return []
  }
  const { tabs } = stateTuple.newState
  const tabIndex = Number(index)
  const tab = getItemAtIndex(tabs, tabIndex)
  if (!tab) {
    return []
  }
  return [
    getTabCommand(uid, 'muteTab', tab.muted ? UiStrings.UnmuteTab : UiStrings.MuteTab, tabIndex),
    getTabCommand(uid, 'duplicateTab', UiStrings.DuplicateTab, tabIndex),
    getTabCommand(uid, 'reloadTab', UiStrings.ReloadTab, tabIndex),
    separator,
    getTabCommand(uid, 'closeTab', UiStrings.CloseTab, tabIndex),
    getTabCommand(uid, 'closeTabsToTheLeft', UiStrings.CloseTabsToTheLeft, tabIndex, getFlags(tabIndex === 0)),
    getTabCommand(uid, 'closeTabsToTheRight', UiStrings.CloseTabsToTheRight, tabIndex, getFlags(tabIndex === tabs.length - 1)),
    getTabCommand(uid, 'closeOtherTabs', UiStrings.CloseOtherTabs, tabIndex, getFlags(tabs.length === 1)),
  ]
}

const toolbarEntry = (id: string, label: string, command: string): MenuEntry => ({
  command,
  flags: MenuItemFlags.None,
  id,
  label,
})

const passwordActions: readonly (readonly [string, string])[] = [
  ['save', UiStrings.SavePassword],
  ['fill', UiStrings.FillPassword],
  ['manage', UiStrings.ManagePasswords],
]

const getToolbarMenuEntries = (uid: number, browserViewId: number): readonly MenuEntry[] => [
  toolbarEntry('new-tab', UiStrings.NewTab, 'SimpleBrowser.createNewTab'),
  toolbarEntry('reload', UiStrings.Reload, 'SimpleBrowser.reload'),
  toolbarEntry('open-external', UiStrings.OpenInDefaultBrowser, 'SimpleBrowser.openExternal'),
  separator,
  toolbarEntry('history', UiStrings.History, 'SimpleBrowser.openHistory'),
  toolbarEntry('downloads', UiStrings.Downloads, 'SimpleBrowser.openDownloads'),
  ...passwordActions.map(([action, label]) => ({
    ...toolbarEntry(`passwords-${action}`, label, 'Viewlet.executeViewletCommand'),
    args: [uid, 'handleContextMenuAction', browserViewId, 'passwords', [action]],
  })),
  separator,
  toolbarEntry('zoom-in', UiStrings.ZoomIn, 'SimpleBrowser.zoomIn'),
  toolbarEntry('zoom-out', UiStrings.ZoomOut, 'SimpleBrowser.zoomOut'),
  toolbarEntry('reset-zoom', UiStrings.ResetZoom, 'SimpleBrowser.resetZoom'),
  separator,
  {
    ...toolbarEntry('toggle-developer-tools', UiStrings.ToggleDeveloperTools, 'Viewlet.executeViewletCommand'),
    args: [uid, 'handleContextMenuAction', browserViewId, 'toggleDevTools', []],
  },
  separator,
  toolbarEntry('close-tab', UiStrings.CloseTab, 'SimpleBrowser.closeCurrentTab'),
]

const getDownloadsMenuEntries = (): readonly MenuEntry[] => [
  {
    command: 'SimpleBrowser.openDownloads',
    flags: MenuItemFlags.None,
    id: 'show-downloads',
    label: UiStrings.ShowDownloads,
  },
]

export const getMenuIds = (): readonly number[] => [
  MenuEntryId.SimpleBrowserTab,
  MenuEntryId.SimpleBrowserToolbar,
  MenuEntryId.SimpleBrowserDownloads,
]

// Menus shown by the renderer worker for this viewlet (`ContextMenu.show2`), called with the menu id and the show arguments.
export const getMenuEntries = (menuId: number, uid: number, ...args: readonly unknown[]): readonly MenuEntry[] => {
  switch (menuId) {
    case MenuEntryId.SimpleBrowserDownloads:
      return getDownloadsMenuEntries()
    case MenuEntryId.SimpleBrowserTab:
      return getTabMenuEntries(uid, args[0])
    case MenuEntryId.SimpleBrowserToolbar:
      return getToolbarMenuEntries(uid, Number(args[0]))
    default:
      return []
  }
}
