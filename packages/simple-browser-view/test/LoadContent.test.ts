import { beforeEach, expect, jest, test } from '@jest/globals'
import { create } from '../src/parts/Create/Create.ts'

const createWebContentsView = jest.fn<(restoreId: number, fallThroughKeyBindings: readonly unknown[]) => Promise<number>>().mockResolvedValue(42)
const setFallthroughKeyBindings = jest.fn<(id: number, fallThroughKeyBindings: readonly unknown[]) => Promise<void>>().mockResolvedValue(undefined)
const resizeWebContentsView = jest.fn<() => Promise<void>>().mockResolvedValue(undefined)
const setIframeSrc = jest.fn<(id: number, iframeSrc: string) => Promise<void>>().mockResolvedValue(undefined)
const getStats = jest.fn<() => Promise<{ canGoBack: boolean; canGoForward: boolean; title: string }>>().mockResolvedValue({
  canGoBack: false,
  canGoForward: false,
  title: 'Example',
})

const { promise: keyBindingsPromise, resolve: resolveKeyBindings } = Promise.withResolvers<readonly unknown[]>()

jest.unstable_mockModule('../src/parts/ElectronWebContentsView/ElectronWebContentsView.ts', () => ({
  createWebContentsView,
}))

jest.unstable_mockModule('../src/parts/ElectronWebContentsViewFunctions/ElectronWebContentsViewFunctions.ts', () => ({
  getStats,
  resizeWebContentsView,
  setFallthroughKeyBindings,
  setIframeSrc,
}))

jest.unstable_mockModule('../src/parts/GetFallThroughKeyBindings/GetFallThroughKeyBindings.ts', () => ({
  getFallThroughKeyBindings: jest.fn(() => ['Ctrl+K']),
}))

jest.unstable_mockModule('../src/parts/KeyBindingsInitial/KeyBindingsInitial.ts', () => ({
  getKeyBindings: jest.fn(() => keyBindingsPromise),
}))

jest.unstable_mockModule('../src/parts/Preferences/Preferences.ts', () => ({
  get: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
}))

jest.unstable_mockModule('../src/parts/SimpleBrowserPreferences/SimpleBrowserPreferences.ts', () => ({
  getDefaultUrl: jest.fn(() => 'https://example.com'),
  getShortCuts: jest.fn<() => Promise<readonly unknown[]>>().mockResolvedValue([]),
}))

const LoadContent = await import('../src/parts/LoadContent/LoadContent.ts')

beforeEach(() => {
  jest.clearAllMocks()
})

test('starts native view creation while worker preferences are loading', async () => {
  const viewCreated = Promise.withResolvers<void>()
  createWebContentsView.mockImplementationOnce(async () => {
    viewCreated.resolve()
    return 42
  })
  const loading = LoadContent.loadContent(
    {
      ...create(7, 10, 20, 800, 600),
      headerHeight: 40,
      uri: 'simple-browser://',
    },
    undefined,
  )

  await viewCreated.promise

  expect(createWebContentsView).toHaveBeenCalledWith(0, [])
  expect(setIframeSrc).not.toHaveBeenCalled()
  expect(setFallthroughKeyBindings).not.toHaveBeenCalled()

  resolveKeyBindings([{ key: 'Ctrl+K' }])

  await expect(loading).resolves.toMatchObject({
    browserViewId: 42,
    iframeSrc: 'https://example.com',
    title: 'Example',
    uri: 'simple-browser://42',
  })
  expect(setFallthroughKeyBindings).toHaveBeenCalledWith(42, ['Ctrl+K'])
  expect(setIframeSrc).toHaveBeenCalledWith(42, 'https://example.com')
})

test('restores a native view with its keybindings set on the returned view ID', async () => {
  createWebContentsView.mockResolvedValueOnce(7)

  await LoadContent.loadContent(
    {
      ...create(7, 10, 20, 800, 600),
      headerHeight: 40,
      uri: 'simple-browser://7',
    },
    { iframeSrc: 'https://restored.example' },
  )

  expect(createWebContentsView).toHaveBeenCalledWith(7, [])
  expect(setFallthroughKeyBindings).toHaveBeenCalledWith(7, ['Ctrl+K'])
  expect(setIframeSrc).not.toHaveBeenCalled()
})
