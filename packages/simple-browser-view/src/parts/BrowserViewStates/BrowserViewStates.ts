import * as ViewletRegistry from '@lvce-editor/viewlet-registry'
import type { BrowserViewState } from '../BrowserViewState/BrowserViewState.ts'

export const { dispose, get, getCommandIds, getKeys, registerCommands, set, wrapCommand, wrapGetter, wrapLoadContent } =
  ViewletRegistry.create<BrowserViewState>()
