import * as ParentRpc from '../ParentRpc/ParentRpc.ts'

export const get = async <Value = unknown>(key: string): Promise<Value> => {
  return ParentRpc.invoke('Preferences.get', key) as Promise<Value>
}

// One request for several keys. The values are in the same order as the keys.
export const getMany = async (keys: readonly string[]): Promise<readonly unknown[]> => {
  return ParentRpc.invoke('Preferences.getMany', keys) as Promise<readonly unknown[]>
}
