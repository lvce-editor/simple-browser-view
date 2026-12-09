import * as ParentRpc from '../ParentRpc/ParentRpc.ts'
import * as SimpleBrowserHostCommand from '../SimpleBrowserHostCommand/SimpleBrowserHostCommand.ts'

export const getLocalJson = async (key: string): Promise<unknown> => {
  return ParentRpc.invoke('LocalStorage.getJson', key)
}

export const setLocalJson = async (key: string, value: unknown): Promise<void> => {
  await ParentRpc.invoke('LocalStorage.setJson', key, value)
}

// The renderer worker owns the shared `lvce-keyvalue` IndexedDB connection.
export const getKeyValue = async (key: string): Promise<unknown> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.GetKeyValue, key)
}

export const setKeyValue = async (key: string, value: unknown): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.SetKeyValue, key, value)
}
