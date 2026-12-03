import type { RenderCommand } from '../RenderCommand/RenderCommand.ts'
import type { SimpleBrowserState } from '../SimpleBrowserState/SimpleBrowserState.ts'

export interface Renderer {
  (oldState: SimpleBrowserState, newState: SimpleBrowserState): RenderCommand | readonly []
}
