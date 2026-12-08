import * as ParentRpc from '../ParentRpc/ParentRpc.ts'
import * as SimpleBrowserHostCommand from '../SimpleBrowserHostCommand/SimpleBrowserHostCommand.ts'

// The renderer worker reference-counts native views across all browser instances and disposes the embeds worker.
export const createWebContentsView = async (restoreId: number, fallThroughKeyBindings: readonly (number | string)[] = []): Promise<number> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.CreateWebContentsView, restoreId, fallThroughKeyBindings) as Promise<number>
}

export const disposeWebContentsView = async (id: number): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.DisposeWebContentsView, id)
}

export const releaseWebContentsView = async (): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.ReleaseWebContentsView)
}
