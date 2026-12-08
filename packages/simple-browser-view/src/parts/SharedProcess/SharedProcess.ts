import * as ParentRpc from '../ParentRpc/ParentRpc.ts'
import * as SimpleBrowserHostCommand from '../SimpleBrowserHostCommand/SimpleBrowserHostCommand.ts'

export const invoke = async <Result = number>(method: string, ...params: readonly unknown[]): Promise<Result> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.InvokeSharedProcess, method, ...params) as Promise<Result>
}
