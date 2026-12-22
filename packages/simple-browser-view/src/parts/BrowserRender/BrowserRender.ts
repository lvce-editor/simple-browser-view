import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import * as BrowserLifecycle from '../BrowserLifecycle/BrowserLifecycle.ts'
import * as BrowserRenderers from '../BrowserRenderers/BrowserRenderers.ts'
import * as BrowserViewStates from '../BrowserViewStates/BrowserViewStates.ts'
import { getItemAtIndex } from '../GetItemAtIndex/GetItemAtIndex.ts'

interface RenderedStates {
  readonly newState: BrowserViewState
  readonly oldState: BrowserViewState
}

// States of the latest render per viewlet, consumed by `afterRender` once the renderer applied the commands.
const pendingAfterRender = new Map<number, RenderedStates>()

export const diff2 = (uid: number): readonly number[] => {
  const { newState, oldState } = BrowserViewStates.get(uid)
  const diffResult: number[] = []
  for (const [index, renderer] of BrowserRenderers.renderers.entries()) {
    if (!renderer.isEqual(oldState, newState)) {
      diffResult.push(index)
    }
  }
  return diffResult
}

export const render2 = (uid: number, diffResult: readonly number[]): readonly RenderCommand[] => {
  const pendingDiffs = [...new Set([...diffResult, ...diff2(uid)])]
  const { newState, oldState } = BrowserViewStates.get(uid)
  BrowserViewStates.set(uid, newState, newState)
  const pending = pendingAfterRender.get(uid)
  pendingAfterRender.set(uid, { newState, oldState: pending?.oldState ?? oldState })
  const commands: RenderCommand[] = []
  for (const index of pendingDiffs) {
    const renderer = getItemAtIndex(BrowserRenderers.renderers, index)
    if (renderer) {
      commands.push(...renderer.apply(oldState, newState))
    }
  }
  return commands
}

export const afterRender = async (uid: number): Promise<void> => {
  const rendered = pendingAfterRender.get(uid)
  if (!rendered) {
    return
  }
  pendingAfterRender.delete(uid)
  await BrowserLifecycle.afterRender(rendered.oldState, rendered.newState)
}

export const forget = (uid: number): void => {
  pendingAfterRender.delete(uid)
}

export const getTitle = (uid: number): string => {
  const { newState } = BrowserViewStates.get(uid)
  return BrowserRenderers.renderTitle.apply(newState, newState)
}
