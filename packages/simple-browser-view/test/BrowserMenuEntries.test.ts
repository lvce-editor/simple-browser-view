import { expect, test } from '@jest/globals'
import * as BrowserMenuEntries from '../src/parts/BrowserMenuEntries/BrowserMenuEntries.ts'
import * as BrowserTabs from '../src/parts/BrowserTabs/BrowserTabs.ts'
import * as BrowserViewStates from '../src/parts/BrowserViewStates/BrowserViewStates.ts'
import { createDefaultBrowserViewState } from '../src/parts/CreateDefaultBrowserViewState/CreateDefaultBrowserViewState.ts'
import * as MenuEntryId from '../src/parts/MenuEntryId/MenuEntryId.ts'
import * as MenuItemFlags from '../src/parts/MenuItemFlags/MenuItemFlags.ts'

const getIds = (entries: readonly { readonly id: string }[]): readonly string[] => entries.map((entry) => entry.id)

test('lists the viewlet menus', () => {
  expect(BrowserMenuEntries.getMenuIds()).toStrictEqual([
    MenuEntryId.SimpleBrowserTab,
    MenuEntryId.SimpleBrowserToolbar,
    MenuEntryId.SimpleBrowserDownloads,
  ])
})

test('returns page entries for links, selections and images', () => {
  const entries = BrowserMenuEntries.getPageMenuEntries(1, 2, {
    canGoBack: true,
    linkURL: 'https://example.com/page',
    mediaType: 'image',
    selectionText: 'hello',
    srcURL: 'https://example.com/a.png',
  })
  expect(getIds(entries)).toStrictEqual([
    'open-link-in-new-tab',
    'copy-link-address',
    'separator',
    'copy',
    'separator',
    'open-image-in-new-tab',
    'copy-image-address',
    'save-image',
    'copy-image',
    'separator',
    'back',
    'forward',
    'reload',
    'separator',
    'toggle-developer-tools',
    'inspect-element',
  ])
  expect(entries.find((entry) => entry.id === 'save-image')?.args).toStrictEqual(['a.png', 'https://example.com/a.png'])
  expect(entries.find((entry) => entry.id === 'forward')?.flags).toBe(MenuItemFlags.Disabled)
})

test('returns edit entries for editable targets', () => {
  const entries = BrowserMenuEntries.getPageMenuEntries(0, 0, { editFlags: { canPaste: true }, isEditable: true })
  expect(entries.find((entry) => entry.id === 'paste')?.flags).toBe(MenuItemFlags.None)
  expect(entries.find((entry) => entry.id === 'cut')?.flags).toBe(MenuItemFlags.Disabled)
})

test('returns tab entries from the stored state', () => {
  const uid = 7001
  const tabs = [BrowserTabs.createTab({ muted: true }), BrowserTabs.createTab({})]
  const state = BrowserTabs.activateTab(createDefaultBrowserViewState(uid, '', 0, 0, 100, 100), tabs, 0)
  BrowserViewStates.set(uid, state, state)
  const entries = BrowserMenuEntries.getMenuEntries(MenuEntryId.SimpleBrowserTab, uid, 0)
  expect(entries[0]).toMatchObject({ args: [uid, 'muteTab', 0], command: 'Viewlet.executeViewletCommand', label: 'Unmute Tab' })
  expect(entries.find((entry) => entry.id === 'simpleBrowserTabcloseTabsToTheLeft')?.flags).toBe(MenuItemFlags.Disabled)
  expect(entries.find((entry) => entry.id === 'simpleBrowserTabcloseTabsToTheRight')?.flags).toBe(MenuItemFlags.None)
  expect(BrowserMenuEntries.getMenuEntries(MenuEntryId.SimpleBrowserTab, uid, 5)).toStrictEqual([])
  BrowserViewStates.dispose(uid)
  expect(BrowserMenuEntries.getMenuEntries(MenuEntryId.SimpleBrowserTab, uid, 0)).toStrictEqual([])
})

test('returns toolbar and downloads entries', () => {
  const toolbar = BrowserMenuEntries.getMenuEntries(MenuEntryId.SimpleBrowserToolbar, 1, 42)
  expect(toolbar.find((entry) => entry.id === 'passwords-save')?.args).toStrictEqual([1, 'handleContextMenuAction', 42, 'passwords', ['save']])
  expect(getIds(BrowserMenuEntries.getMenuEntries(MenuEntryId.SimpleBrowserDownloads, 1))).toStrictEqual(['show-downloads'])
  expect(BrowserMenuEntries.getMenuEntries(-1, 1)).toStrictEqual([])
})
