import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import type { SimpleBrowserState } from '../SimpleBrowserState/SimpleBrowserState.ts'
import * as GetRenderer from '../GetRenderer/GetRenderer.ts'

export const applyRender = (
  oldState: SimpleBrowserState,
  newState: SimpleBrowserState,
  diffResult: readonly number[],
): readonly (RenderCommand | readonly [])[] => {
  const commands: (RenderCommand | readonly [])[] = []
  for (const item of diffResult) {
    const fn = GetRenderer.getRenderer(item)
    commands.push(fn(oldState, newState))
  }
  return commands
}
