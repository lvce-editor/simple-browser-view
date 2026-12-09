import * as ParentRpc from '../ParentRpc/ParentRpc.ts'
import * as SimpleBrowserHostCommand from '../SimpleBrowserHostCommand/SimpleBrowserHostCommand.ts'

// The renderer worker reference-counts native views across all browser instances and disposes the embeds worker.
export const createWebContentsView = async (restoreId: number, fallThroughKeyBindings: readonly (number | string)[] = []): Promise<number> => {
  return ParentRpc.invoke(SimpleBrowserHostCommand.CreateWebContentsView, restoreId, fallThroughKeyBindings) as Promise<number>
}

export const disposeWebContentsView = async (id: number): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.DisposeWebContentsView, id)
}

// A view created by a page (window.open) is counted once it belongs to a tab.
export const adoptWebContentsView = async (): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.AdoptWebContentsView)
}

export const releaseWebContentsView = async (): Promise<void> => {
  await ParentRpc.invoke(SimpleBrowserHostCommand.ReleaseWebContentsView)
}
