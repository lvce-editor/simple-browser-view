import * as ParentRpc from '../ParentRpc/ParentRpc.ts'

export const get = async <Value = unknown>(key: string): Promise<Value> => {
  return ParentRpc.invoke('Preferences.get', key) as Promise<Value>
}
