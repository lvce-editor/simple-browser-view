import * as ParentRpc from '../ParentRpc/ParentRpc.ts'

// TODO cache window id

// Only the renderer worker knows the web contents it runs in, so it has to resolve the window.
export const getWindowId = async (): Promise<number> => {
  return ParentRpc.invoke('GetWindowId.getWindowId') as Promise<number>
}
