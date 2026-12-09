import type { KeyBinding } from '../GetFallThroughKeyBindings/GetFallThroughKeyBindings.ts'
import * as ParentRpc from '../ParentRpc/ParentRpc.ts'

export const getKeyBindings = async (): Promise<readonly KeyBinding[]> => {
  const keyBindings = await ParentRpc.invoke('KeyBindingsInitial.getKeyBindings')
  return Array.isArray(keyBindings) ? keyBindings : []
}
