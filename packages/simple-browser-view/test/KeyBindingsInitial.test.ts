import { beforeEach, expect, jest, test } from '@jest/globals'

jest.unstable_mockModule('../src/parts/ParentRpc/ParentRpc.ts', () => ({
  invoke: jest.fn(),
}))

const ParentRpc = await import('../src/parts/ParentRpc/ParentRpc.ts')
const KeyBindingsInitial = await import('../src/parts/KeyBindingsInitial/KeyBindingsInitial.ts')

beforeEach(() => {
  jest.resetAllMocks()
})

test('loads the initial key bindings from the renderer worker', async () => {
  const keyBindings = [{ command: 'Main.save', key: 2048 }]
  jest.mocked(ParentRpc.invoke).mockResolvedValue(keyBindings)

  await expect(KeyBindingsInitial.getKeyBindings()).resolves.toBe(keyBindings)
  expect(ParentRpc.invoke).toHaveBeenCalledWith('KeyBindingsInitial.getKeyBindings')
})

test('treats a malformed response as no key bindings', async () => {
  jest.mocked(ParentRpc.invoke).mockResolvedValue(undefined)

  await expect(KeyBindingsInitial.getKeyBindings()).resolves.toStrictEqual([])
})
