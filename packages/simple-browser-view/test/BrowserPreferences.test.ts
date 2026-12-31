import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ParentRpc/ParentRpc.ts', () => ({
  invoke: jest.fn(),
}))

const ParentRpc = await import('../src/parts/ParentRpc/ParentRpc.ts')
const BrowserPreferences = await import('../src/parts/BrowserPreferences/BrowserPreferences.ts')

beforeEach(() => {
  jest.resetAllMocks()
})

test('uses renderer-worker defaults when preferences are unset', async () => {
  jest.mocked(ParentRpc.invoke).mockImplementation(async (_method: string, keys: unknown) => (keys as readonly string[]).map(() => undefined))

  await expect(BrowserPreferences.load()).resolves.toStrictEqual({
    audioIndicatorEnabled: true,
    chromeTheme: 'light',
    openExternalLinks: false,
    shortcuts: [],
    suggestionsEnabled: false,
    tabHoverEnabled: false,
    tabsEnabled: true,
    unloadTabs: false,
  })
  expect(ParentRpc.invoke).toHaveBeenCalledTimes(1)
  expect(ParentRpc.invoke).toHaveBeenCalledWith('Preferences.getMany', [
    'simpleBrowser.chromeTheme',
    'simpleBrowser.shortcuts',
    'simpleBrowser.audioIndicator.enabled',
    'simpleBrowser.suggestions',
    'simpleBrowser.tabs.enabled',
    'simpleBrowser.tabHover.enabled',
    'simpleBrowser.unloadTabs',
    'simpleBrowser.openExternalLinks',
  ])
})

test('reads configured simple browser preferences', async () => {
  const values: Readonly<Record<string, unknown>> = {
    'simpleBrowser.audioIndicator.enabled': false,
    'simpleBrowser.chromeTheme': 'inherit',
    'simpleBrowser.openExternalLinks': 'externalBrowser',
    'simpleBrowser.shortcuts': [{ prefix: 'g', url: 'https://google.com' }, { prefix: 'broken' }, 'invalid'],
    'simpleBrowser.suggestions': true,
    'simpleBrowser.tabHover.enabled': true,
    'simpleBrowser.tabs.enabled': false,
    'simpleBrowser.unloadTabs': true,
  }
  jest.mocked(ParentRpc.invoke).mockImplementation(async (_method: string, keys: unknown) => (keys as readonly string[]).map((key) => values[key]))

  await expect(BrowserPreferences.load()).resolves.toStrictEqual({
    audioIndicatorEnabled: false,
    chromeTheme: 'inherit',
    openExternalLinks: true,
    shortcuts: [{ prefix: 'g', url: 'https://google.com' }],
    suggestionsEnabled: true,
    tabHoverEnabled: true,
    tabsEnabled: false,
    unloadTabs: true,
  })
})
