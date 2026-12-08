import * as ParentRpc from '../ParentRpc/ParentRpc.ts'
import * as SimpleBrowserHostCommand from '../SimpleBrowserHostCommand/SimpleBrowserHostCommand.ts'

// The renderer worker owns the embeds worker and its native view lifetime, so calls are proxied through it.
export const invoke = async <Result = void>(method: string, ...params: readonly unknown[]): Promise<Result> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.InvokeEmbedsWorker, method, ...params) as Promise<Result>
}
