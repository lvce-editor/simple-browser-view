import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import * as ApplyRender from '../ApplyRender/ApplyRender.ts'
import * as SearchViewStates from '../SimpleBrowserStates/SimpleBrowserStates.ts'

export const render2 = (uid: number, diffResult: readonly number[]): readonly (RenderCommand | readonly [])[] => {
  const { newState, oldState } = SearchViewStates.get(uid)
  SearchViewStates.set(uid, newState, newState)
  const commands = ApplyRender.applyRender(oldState, newState, diffResult)
  return commands
}
