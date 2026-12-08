import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'
import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import * as BrowserRenderers from '../BrowserRenderers/BrowserRenderers.ts'

export const renderBrowser = (oldState: BrowserViewState, newState: BrowserViewState): readonly RenderCommand[] => {
  const commands: RenderCommand[] = []
  for (const renderer of BrowserRenderers.renderers) {
    if (!renderer.isEqual(oldState, newState)) {
      commands.push(...renderer.apply(oldState, newState))
    }
  }
  return commands
}
