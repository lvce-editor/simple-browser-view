import * as EmbedsWorker from '../EmbedsWorker/EmbedsWorker.ts'

const state = {
  refs: 0,
}

export const createWebContentsView = async (restoreId: number, fallThroughKeyBindings: readonly (number | string)[]): Promise<number> => {
  state.refs++
  return EmbedsWorker.invoke<number>('ElectronWebContentsView.createWebContentsView', restoreId, fallThroughKeyBindings)
}

export const disposeWebContentsView = async (id: number): Promise<void> => {
  await EmbedsWorker.invoke('ElectronWebContentsView.disposeWebContentsView', id)
  state.refs--
  if (state.refs === 0) {
    // @ts-expect-error -- The local EmbedsWorker stub omits the native disposal hook.
    await EmbedsWorker.dispose()
  }
}
